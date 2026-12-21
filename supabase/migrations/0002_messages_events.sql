-- IjawConnect: direct messages, group chats and events.

---------------------------------------------------------------------------
-- Messaging
---------------------------------------------------------------------------

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  is_group boolean not null default false,
  name text check (char_length(name) <= 60),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index conversation_members_user_idx on public.conversation_members (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index messages_conversation_idx on public.messages (conversation_id, created_at desc);

-- Membership check used by policies. Security definer so policies on
-- conversation_members can call it without recursing into themselves.
create or replace function public.is_conversation_member(conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = conv and user_id = auth.uid()
  );
$$;

-- Keep conversations sorted by latest activity.
create or replace function public.bump_conversation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end $$;

create trigger messages_bump after insert on public.messages
  for each row execute function public.bump_conversation();

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

create policy "members read their conversations" on public.conversations
  for select to authenticated using (public.is_conversation_member(id));

create policy "admins rename group chats" on public.conversations
  for update to authenticated using (
    is_group and exists (select 1 from public.conversation_members m
      where m.conversation_id = id and m.user_id = auth.uid() and m.role = 'admin')
  );

create policy "members see who is in their conversations" on public.conversation_members
  for select to authenticated using (public.is_conversation_member(conversation_id));

create policy "members can leave" on public.conversation_members
  for delete to authenticated using (user_id = auth.uid());

create policy "members read messages" on public.messages
  for select to authenticated using (public.is_conversation_member(conversation_id));

create policy "members send messages as themselves" on public.messages
  for insert to authenticated
  with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));

-- Conversations and memberships are created through these functions only,
-- so nobody can add themselves to someone else's chat.

-- Returns the existing one-to-one chat with another member, or starts one.
create or replace function public.get_or_create_dm(other_user uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  conv uuid;
begin
  if auth.uid() is null or other_user = auth.uid() then
    raise exception 'invalid recipient';
  end if;

  select c.id into conv
  from public.conversations c
  join public.conversation_members a on a.conversation_id = c.id and a.user_id = auth.uid()
  join public.conversation_members b on b.conversation_id = c.id and b.user_id = other_user
  where not c.is_group
  limit 1;

  if conv is null then
    insert into public.conversations (is_group, created_by) values (false, auth.uid()) returning id into conv;
    insert into public.conversation_members (conversation_id, user_id, role)
      values (conv, auth.uid(), 'admin'), (conv, other_user, 'member');
  end if;

  return conv;
end $$;

-- Starts a group chat with the caller as admin.
create or replace function public.create_group_chat(group_name text, member_ids uuid[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  conv uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if coalesce(trim(group_name), '') = '' then raise exception 'group name required'; end if;
  if coalesce(array_length(member_ids, 1), 0) < 1 then raise exception 'add at least one member'; end if;

  insert into public.conversations (is_group, name, created_by)
    values (true, trim(group_name), auth.uid()) returning id into conv;
  insert into public.conversation_members (conversation_id, user_id, role) values (conv, auth.uid(), 'admin');
  insert into public.conversation_members (conversation_id, user_id)
    select conv, m from unnest(member_ids) as m where m <> auth.uid()
    on conflict do nothing;

  return conv;
end $$;

-- Group admins add people to a group chat.
create or replace function public.add_group_members(conv uuid, member_ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.conversations c
    join public.conversation_members m on m.conversation_id = c.id
    where c.id = conv and c.is_group and m.user_id = auth.uid() and m.role = 'admin'
  ) then
    raise exception 'only group admins can add members';
  end if;

  insert into public.conversation_members (conversation_id, user_id)
    select conv, m from unnest(member_ids) as m
    on conflict do nothing;
end $$;

revoke all on function public.get_or_create_dm(uuid) from public, anon;
revoke all on function public.create_group_chat(text, uuid[]) from public, anon;
revoke all on function public.add_group_members(uuid, uuid[]) from public, anon;
grant execute on function public.get_or_create_dm(uuid) to authenticated;
grant execute on function public.create_group_chat(text, uuid[]) to authenticated;
grant execute on function public.add_group_members(uuid, uuid[]) to authenticated;

-- Live delivery of new messages to open chats.
alter publication supabase_realtime add table public.messages;

---------------------------------------------------------------------------
-- Events
---------------------------------------------------------------------------

create table public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles (id) on delete cascade,
  metro_id text not null references public.metros (id),
  title text not null check (char_length(title) between 3 and 100),
  description text check (char_length(description) <= 2000),
  venue text not null check (char_length(venue) between 2 and 200),
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index events_upcoming_idx on public.events (starts_at);
create index events_metro_idx on public.events (metro_id, starts_at);

create table public.event_rsvps (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('going', 'interested')),
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

alter table public.events enable row level security;
alter table public.event_rsvps enable row level security;

create policy "signed-in members see events" on public.events
  for select to authenticated using (true);

create policy "members create events as themselves" on public.events
  for insert to authenticated with check (organizer_id = auth.uid());

create policy "organizers edit their events" on public.events
  for update to authenticated using (organizer_id = auth.uid()) with check (organizer_id = auth.uid());

create policy "organizers delete their events" on public.events
  for delete to authenticated using (organizer_id = auth.uid());

create policy "signed-in members see RSVPs" on public.event_rsvps
  for select to authenticated using (true);

create policy "members manage their own RSVP" on public.event_rsvps
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

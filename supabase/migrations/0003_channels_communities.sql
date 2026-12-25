-- IjawConnect: open city channels and member-created communities.
-- Both are conversations, so they reuse messages, realtime and the chat screen.

alter table public.conversations
  add column kind text not null default 'group' check (kind in ('dm', 'group', 'channel', 'community')),
  add column is_public boolean not null default false,
  add column description text check (char_length(description) <= 300),
  add column metro_id text references public.metros (id);

update public.conversations set kind = case when is_group then 'group' else 'dm' end;

-- City channels have no creator.
alter table public.conversations alter column created_by drop not null;

-- One official channel per city.
create unique index conversations_city_channel_idx on public.conversations (metro_id) where kind = 'channel';

insert into public.conversations (kind, is_group, is_public, name, description, metro_id)
select 'channel', true, true, m.name, 'The open channel for Ijaw people in ' || m.name || '.', m.id
from public.metros m
where m.id <> 'other'
on conflict do nothing;

create or replace function public.is_public_conversation(conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversations where id = conv and is_public);
$$;

-- Public channels and communities can be browsed and previewed before joining.
drop policy "members read their conversations" on public.conversations;
create policy "members read their conversations; anyone reads public ones" on public.conversations
  for select to authenticated using (is_public or public.is_conversation_member(id));

drop policy "members see who is in their conversations" on public.conversation_members;
create policy "members see who is in their conversations and public ones" on public.conversation_members
  for select to authenticated
  using (public.is_conversation_member(conversation_id) or public.is_public_conversation(conversation_id));

drop policy "members read messages" on public.messages;
create policy "members read messages; anyone previews public ones" on public.messages
  for select to authenticated
  using (public.is_conversation_member(conversation_id) or public.is_public_conversation(conversation_id));

-- Admins can rename and edit communities as well as group chats.
drop policy "admins rename group chats" on public.conversations;
create policy "admins edit group chats and communities" on public.conversations
  for update to authenticated using (
    kind in ('group', 'community') and exists (select 1 from public.conversation_members m
      where m.conversation_id = id and m.user_id = auth.uid() and m.role = 'admin')
  );

-- Join a public channel or community.
create or replace function public.join_conversation(conv uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.is_public_conversation(conv) then
    raise exception 'this community is invite-only';
  end if;
  insert into public.conversation_members (conversation_id, user_id) values (conv, auth.uid())
    on conflict do nothing;
end $$;

-- Start a community with the caller as admin.
create or replace function public.create_community(
  community_name text,
  community_description text,
  public_community boolean,
  community_metro text,
  member_ids uuid[]
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  conv uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if char_length(coalesce(trim(community_name), '')) < 3 then raise exception 'name needs at least 3 characters'; end if;

  insert into public.conversations (kind, is_group, is_public, name, description, metro_id, created_by)
    values ('community', true, coalesce(public_community, true), trim(community_name),
            nullif(trim(community_description), ''), community_metro, auth.uid())
    returning id into conv;
  insert into public.conversation_members (conversation_id, user_id, role) values (conv, auth.uid(), 'admin');
  insert into public.conversation_members (conversation_id, user_id)
    select conv, m from unnest(coalesce(member_ids, '{}')) as m where m <> auth.uid()
    on conflict do nothing;
  return conv;
end $$;

-- Group chats now record their kind.
create or replace function public.create_group_chat(group_name text, member_ids uuid[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  conv uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if coalesce(trim(group_name), '') = '' then raise exception 'group name required'; end if;
  if coalesce(array_length(member_ids, 1), 0) < 1 then raise exception 'add at least one member'; end if;

  insert into public.conversations (kind, is_group, name, created_by)
    values ('group', true, trim(group_name), auth.uid()) returning id into conv;
  insert into public.conversation_members (conversation_id, user_id, role) values (conv, auth.uid(), 'admin');
  insert into public.conversation_members (conversation_id, user_id)
    select conv, m from unnest(member_ids) as m where m <> auth.uid()
    on conflict do nothing;
  return conv;
end $$;

-- Admins of group chats and communities can add people.
create or replace function public.add_group_members(conv uuid, member_ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.conversations c
    join public.conversation_members m on m.conversation_id = c.id
    where c.id = conv and c.kind in ('group', 'community') and m.user_id = auth.uid() and m.role = 'admin'
  ) then
    raise exception 'only admins can add members';
  end if;
  insert into public.conversation_members (conversation_id, user_id)
    select conv, m from unnest(member_ids) as m
    on conflict do nothing;
end $$;

-- New members land in their city's channel, and join the new one when they move.
create or replace function public.join_city_channel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.metro_id is not null and (tg_op = 'INSERT' or new.metro_id is distinct from old.metro_id) then
    insert into public.conversation_members (conversation_id, user_id)
      select c.id, new.id from public.conversations c
      where c.kind = 'channel' and c.metro_id = new.metro_id
      on conflict do nothing;
  end if;
  return new;
end $$;

create trigger profiles_join_city_channel after insert or update of metro_id on public.profiles
  for each row execute function public.join_city_channel();

-- Existing members join their city's channel now.
insert into public.conversation_members (conversation_id, user_id)
select c.id, p.id from public.profiles p
join public.conversations c on c.kind = 'channel' and c.metro_id = p.metro_id
on conflict do nothing;

revoke all on function public.join_conversation(uuid) from public, anon;
revoke all on function public.create_community(text, text, boolean, text, uuid[]) from public, anon;
grant execute on function public.join_conversation(uuid) to authenticated;
grant execute on function public.create_community(text, text, boolean, text, uuid[]) to authenticated;

-- Event creation: end time, cover photo, ticket link, editing and cancelling your own events,
-- and posting a new event into the city's channel.

alter table public.events
  add column if not exists ends_at timestamptz,
  add column if not exists cover_url text check (char_length(cover_url) <= 500),
  -- Tickets or an outside RSVP page. Links must be http(s).
  add column if not exists link_url text check (link_url ~ '^https?://' and char_length(link_url) <= 500);

alter table public.events
  add constraint events_ends_after_start check (ends_at is null or ends_at > starts_at);

create policy "organizers edit their events" on public.events
  for update to authenticated
  using (organizer_id = auth.uid())
  with check (organizer_id = auth.uid());

create policy "organizers delete their events" on public.events
  for delete to authenticated
  using (organizer_id = auth.uid());

-- Organizers count as going to their own event.
create or replace function public.organizer_goes_to_own_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.event_rsvps (event_id, user_id, status)
  values (new.id, new.organizer_id, 'going')
  on conflict (event_id, user_id) do nothing;
  return new;
end;
$$;

create trigger events_organizer_rsvp
  after insert on public.events
  for each row execute function public.organizer_goes_to_own_event();

-- Cover photos, one folder per member, like avatars.
insert into storage.buckets (id, name, public) values ('event-covers', 'event-covers', true)
  on conflict (id) do nothing;

create policy "event covers are publicly readable" on storage.objects
  for select using (bucket_id = 'event-covers');

create policy "members upload their own event covers" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'event-covers' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "members replace their own event covers" on storage.objects
  for update to authenticated
  using (bucket_id = 'event-covers' and (storage.foldername(name))[1] = auth.uid()::text);

-- A message can point at an event, so the chat can show it as a tappable card.
alter table public.messages
  add column if not exists event_id uuid references public.events (id) on delete set null;

-- Post an event into its city's open channel. Only the organizer can, and the event's
-- city may not be the organizer's own, so this runs as definer instead of relying on membership.
create or replace function public.share_event_to_city(target_event uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  ev public.events;
  channel_id uuid;
  message_id uuid;
begin
  select * into ev from public.events where id = target_event;
  if ev.id is null or ev.organizer_id <> auth.uid() then
    raise exception 'Only the organizer can share this event';
  end if;

  select id into channel_id from public.conversations
    where kind = 'channel' and metro_id = ev.metro_id;
  if channel_id is null then
    return null; -- cities like "Other" have no channel
  end if;

  insert into public.messages (conversation_id, sender_id, body, event_id)
    values (channel_id, auth.uid(), 'New event: ' || ev.title, ev.id)
    returning id into message_id;

  return message_id;
end;
$$;

grant execute on function public.share_event_to_city(uuid) to authenticated;

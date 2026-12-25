-- Comments on events. Anyone signed in can read and post; authors delete their own,
-- and the event's host can remove any comment on their event.

create table public.event_comments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index event_comments_event_idx on public.event_comments (event_id, created_at);

alter table public.event_comments enable row level security;

create policy "signed-in members read event comments" on public.event_comments
  for select to authenticated using (true);

create policy "members comment as themselves" on public.event_comments
  for insert to authenticated with check (author_id = auth.uid());

create policy "authors and hosts delete comments" on public.event_comments
  for delete to authenticated using (
    author_id = auth.uid()
    or exists (select 1 from public.events e where e.id = event_id and e.organizer_id = auth.uid())
  );

-- New comments appear live for people looking at the event.
alter publication supabase_realtime add table public.event_comments;

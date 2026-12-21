-- IjawConnect: first slice. Profiles, metros (cities) and social links.

-- Metro areas members can pick as their home base. Exact location is never stored.
create table public.metros (
  id text primary key,
  name text not null,
  country text not null default 'US',
  sort_order int not null default 100
);

insert into public.metros (id, name, country, sort_order) values
  ('houston', 'Houston', 'US', 1),
  ('dmv-baltimore', 'DMV & Baltimore', 'US', 2),
  ('nyc-newark', 'New York & Newark', 'US', 3),
  ('dallas', 'Dallas', 'US', 4),
  ('atlanta', 'Atlanta', 'US', 5),
  ('london', 'London', 'UK', 6),
  ('other', 'Somewhere else', 'US', 99);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- Public @handle: lowercase letters, numbers, dots and underscores
  username text not null unique check (username ~ '^[a-z0-9._]{3,30}$'),
  display_name text not null check (char_length(display_name) between 1 and 60),
  bio text check (char_length(bio) <= 300),
  avatar_url text,
  metro_id text references public.metros (id),
  -- Where in Nigeria the member's family is from
  family_state text,
  family_town text,
  clan text,
  interests text[] not null default '{}',
  -- Who can see the profile: everyone signed in, or friends only (friends come later)
  visibility text not null default 'members' check (visibility in ('members', 'friends')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_metro_idx on public.profiles (metro_id);

create table public.social_links (
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('instagram', 'tiktok', 'x', 'snapchat', 'linkedin')),
  handle text not null check (char_length(handle) between 1 and 100),
  primary key (user_id, platform)
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Row level security
alter table public.metros enable row level security;
alter table public.profiles enable row level security;
alter table public.social_links enable row level security;

create policy "metros are readable by anyone" on public.metros
  for select using (true);

create policy "signed-in members can read member profiles" on public.profiles
  for select to authenticated using (visibility = 'members' or id = auth.uid());

create policy "members insert their own profile" on public.profiles
  for insert to authenticated with check (id = auth.uid());

create policy "members update their own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "signed-in members can read social links" on public.social_links
  for select to authenticated using (
    exists (select 1 from public.profiles p
            where p.id = user_id and (p.visibility = 'members' or p.id = auth.uid()))
  );

create policy "members manage their own social links" on public.social_links
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Profile photos: public bucket, each member writes only inside their own folder (<user id>/...)
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
  on conflict (id) do nothing;

create policy "avatar images are publicly readable" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "members upload their own avatar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "members replace their own avatar" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

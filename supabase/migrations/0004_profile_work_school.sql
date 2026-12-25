-- University and occupation on profiles. Both optional, shown on the profile page.
alter table public.profiles
  add column if not exists university text check (char_length(university) <= 100),
  add column if not exists occupation text check (char_length(occupation) <= 100);

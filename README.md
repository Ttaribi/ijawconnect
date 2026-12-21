# IjawConnect

An app that connects Ijaw youth in the diaspora and helps them speak their languages, starting with Okrika (Kirike).

This is the first slice of the first version: sign-in, profile setup and browsing Ijaw members in your city.

## What's in this slice

- Email and password sign-in and sign-up (Supabase Auth)
- Profile setup: username, photo, name, bio, home city, where in Nigeria your family is from (state, town, clan), interests and links to Instagram, TikTok, X, Snapchat and LinkedIn
- Instagram-style layout: Home and Profile tabs, a "New in your city" row, and profile pages with stats, bio, social icons and action buttons
- Edit profile

Coming next, per the product plan: friends, direct messages and group chats, communities and city channels, events with area notifications, the phrase picker, quiz duels, word of the day, streaks and the culture feed.

## Stack

- [Expo](https://docs.expo.dev) (SDK 58) with Expo Router and TypeScript
- [Supabase](https://supabase.com) for auth, Postgres and photo storage

## Set up

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase dashboard, open **SQL Editor**, paste the contents of `supabase/migrations/0001_profiles.sql` and run it. This creates the tables, the city list, security rules and the `avatars` photo bucket.
3. Copy `.env.example` to `.env` and fill in your project URL and publishable key from **Project Settings > API**.
4. Install and run:

   ```bash
   npm install
   npx expo start
   ```

   Scan the QR code with Expo Go on your phone, or press `i` / `a` for a simulator.

While testing, you may want to turn off **Confirm email** under **Authentication > Providers > Email** in Supabase so new accounts can sign in right away.

## Project layout

```
src/app/                 screens (Expo Router)
  _layout.tsx            auth gate: sign-in → profile setup → app
  (auth)/sign-in.tsx
  onboarding.tsx         first-time profile setup
  (app)/(tabs)/index.tsx home: new members row + members in your city
  (app)/(tabs)/me.tsx    your profile
  (app)/profile/[id].tsx a member's profile
  (app)/edit-profile.tsx
src/components/          shared UI and the profile form
src/lib/                 Supabase client, queries, types, option lists
supabase/migrations/     database schema
```

## Checks

```bash
npm run typecheck
```

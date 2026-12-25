# IjawConnect

An app that connects Ijaw youth in the diaspora and helps them speak their languages, starting with Okrika (Kirike).

This is the first slice of the first version: sign-in, profile setup and browsing Ijaw members in your city.

## What's in this slice

- Email and password sign-in and sign-up (Supabase Auth)
- Profile setup: username, photo, name, bio, home city, where in Nigeria your family is from (state, town, clan), interests and links to Instagram, TikTok, X, Snapchat and LinkedIn
- Instagram-style layout: Home and Profile tabs, a "New in your city" row, and profile pages with stats, bio, social icons and action buttons
- Edit profile

Also included:

- **Messages:** direct messages and group chats with live delivery, a new-message screen to pick people, and a Message button on every profile
- **Channels:** an open channel for every city (members join their city's automatically), plus communities anyone can create, public or invite-only
- **Events:** your city's upcoming events first, then every other region below; event pages with Going / Interested, and a form to create events

Coming next, per the product plan: friends, push notifications for events, the phrase picker, quiz duels, word of the day, streaks and the culture feed.

## Stack

- [Expo](https://docs.expo.dev) (SDK 58) with Expo Router and TypeScript
- [Supabase](https://supabase.com) for auth, Postgres and photo storage

## Set up

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase dashboard, open **SQL Editor** and run each file in `supabase/migrations/` in order (`0001_profiles.sql`, `0002_messages_events.sql`, `0003_channels_communities.sql`, `0004_profile_work_school.sql`, `0005_event_creation.sql`, then `0006_event_comments.sql`). This creates the tables, the city list, security rules, the `avatars` photo bucket, chat functions and live message delivery.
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

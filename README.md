# Top of the Capital

Helena Pool League Management App - A competitive King-of-the-Hill ladder ranking system for pool/billiards matches.

## Features

- **Ladder Rankings**: Pure positional system where match wins determine rank, not win/loss records
- **Challenge System**: Players can challenge opponents within ±5 ladder positions
- **Match Scheduling**: Schedule matches at local venues with date/time selection
- **Real-time Notifications**: Push notifications via OneSignal + in-app notification center
- **Match History**: Track completed matches and personal stats

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth
- **Styling**: Tailwind CSS 4
- **Push Notifications**: OneSignal

## Getting Started

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env.local` and fill in your Supabase and OneSignal credentials
4. Run the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000)

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_ONESIGNAL_APP_ID=
ONESIGNAL_API_KEY=
```

## Database Setup

Run the SQL in `supabase/schema_final.sql` to set up tables, triggers, and RLS policies.

## How the Ladder Works

This is a King-of-the-Hill system:
- Lower rank number = better position (Rank #1 is the top)
- When a lower-ranked player beats a higher-ranked player, the winner takes the loser's position
- All players between them shift down one spot
- Win/loss stats are tracked for display but don't affect ladder position

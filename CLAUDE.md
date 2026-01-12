# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Helena Pool League Management Application ("Top of the Capital") - a competitive ladder-ranking system for pool/billiards matches. Features include user authentication, challenge/match workflows, King-of-the-Hill ladder ranking, match scheduling with venues, and real-time notifications.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript (strict mode)
- **Database**: Supabase (PostgreSQL with Row-Level Security)
- **Auth**: Supabase Auth with session cookies
- **Styling**: Tailwind CSS 4 with custom pool-themed colors
- **Push Notifications**: OneSignal

## Commands

```bash
npm run dev      # Start development server
npm run build    # Production build
npm start        # Production server
npm run lint     # ESLint with Next.js rules
```

## Architecture

### Server-Client Pattern
- **Server Actions** (`app/actions/`): All mutations (auth, matches, notifications) use `'use server'` directive
- **Client Components**: UI components in `components/` are client-side with `'use client'`
- **Supabase Clients**: Use `utils/supabase/server.ts` for server-side, `utils/supabase/client.ts` for browser

### Database-Driven Logic
Critical business logic lives in PostgreSQL triggers, not application code:
- **Ladder ranking**: Automatically updates on match completion via trigger in `supabase/schema_final.sql`
- **League standings**: Computed view with wins/losses/win_percentage
- **Profile creation**: Auto-created on auth.users insert

### Match Workflow States
`challenged` → `scheduled` → `pending_verification` → `completed`

Challenge rules: Players can only challenge within ±5 ladder positions.

### Ladder Algorithm (King-of-the-Hill)
- **Pure positional system**: Only match outcomes affect rankings, not win/loss records
- Lower rank number = better (rank #1 is best)
- Winner takes the better position between the two players, loser takes the worse position
- Players between shift down one spot when someone moves up
- Win/loss stats exist in the `league_standings` view but are display-only (profile/standings pages) - they do not influence ladder position
- Implemented in: DB trigger + `utils/league/ladder-logic.ts`

### Notification System
Dual-track: database storage (`notifications` table) + OneSignal push. Server actions in `app/actions/notifications.ts` handle both.

### Protected Routes
Dashboard, profile, history pages redirect to `/` if no authenticated user. Auth check uses `supabase.auth.getUser()` in server components.

## Key Files

| Purpose | Location |
|---------|----------|
| Database schema, triggers, RLS | `supabase/schema_final.sql` |
| Match lifecycle actions | `app/actions/matches.ts` |
| Ladder calculation helper | `utils/league/ladder-logic.ts` |
| Auth actions | `app/actions/auth.ts` |
| Supabase server client | `utils/supabase/server.ts` |
| Main dashboard UI | `components/DashboardClient.tsx` |
| TypeScript DB types | `types/database.ts` |

## Environment Variables

Required for Supabase:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Required for notifications:
- `NEXT_PUBLIC_ONESIGNAL_APP_ID`
- `ONESIGNAL_API_KEY`

## Custom Tailwind Colors

- `pool.felt`: #064e3b (emerald green)
- `pool.slate`: #0f172a (dark slate)
- `pool.gold`: #fbbf24 (accent gold)

App uses dark theme with `bg-[#06080f]` as primary background.

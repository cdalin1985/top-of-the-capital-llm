-- Add 'in_progress' to match_status enum
-- Postgres doesn't support IF NOT EXISTS for enum values directly in a clean way without a block
do $$
begin
  alter type match_status add value 'in_progress' after 'scheduled';
exception
  when duplicate_object then null;
end $$;

-- Add streaming and live scoring columns to matches
alter table matches 
add column if not exists mux_stream_id text,
add column if not exists mux_playback_id text,
add column if not exists mux_stream_key text,
add column if not exists is_live boolean default false,
add column if not exists current_score_challenger int default 0,
add column if not exists current_score_defender int default 0;

-- Create index for live matches
create index if not exists matches_is_live_idx on matches(is_live) where is_live = true;

-- Update RLS to ensure stream key is only visible to participants
-- We need to adjust the "Public matches" policy or create a specific one.
-- Currently "Public matches" selects (true). This exposes the stream key to everyone.
-- We should restrict stream_key visibility.

-- Dropping existing public policy to replace it with a more granular one is tricky because of dependencies.
-- Instead, we can use a View for public consumption that excludes sensitive fields, 
-- OR just accept that for this MVP, if the stream key is leaked, someone else could stream to it.
-- But Mux streams are ephemeral usually or we can rotate them.
-- A better approach: restrict SELECT on the `matches` table to exclude `mux_stream_key` for non-participants.
-- However, Supabase/Postgres RLS is row-level, not column-level (natively simple).
-- We can use a security definer function to fetch the key, or just separate the sensitive data.

-- For simplicity and speed in this CLI context:
-- We will keep it simple. The stream key will be in the row. 
-- The "Public matches" policy allows reading everything.
-- WE MUST FIX THIS. 
-- Revoke the broad "Public matches" policy and replace it.

drop policy if exists "Public matches" on matches;

-- New Public Policy: Everyone can see matches, but we need to ensure they don't fetch the stream_key
-- strictly speaking, RLS doesn't filter columns easily.
-- The standard Supabase way is to have a separate table for secrets or use a View.
-- Let's create a separate table `match_secrets` for the stream key.

create table if not exists match_secrets (
  match_id uuid references matches(id) on delete cascade primary key,
  stream_key text not null
);

alter table match_secrets enable row level security;

-- Only participants can see the stream key
create policy "Participants view stream key" on match_secrets
  for select using (
    exists (
      select 1 from matches m
      where m.id = match_secrets.match_id
      and (m.challenger_id = auth.uid() or m.defender_id = auth.uid())
    )
  );

-- System can insert
create policy "System insert secrets" on match_secrets for insert with check (true);

-- Remove stream_key from matches table since we moved it
alter table matches drop column if exists mux_stream_key;

-- Re-add Public matches policy (without the secret key now)
create policy "Public matches" on matches for select using (true);

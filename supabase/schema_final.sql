
-- EXTENSIONS
create extension if not exists "uuid-ossp";

-- ENUMS
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type user_role as enum ('player', 'admin');
  end if;
  if not exists (select 1 from pg_type where typname = 'match_status') then
    create type match_status as enum ('challenged', 'scheduled', 'pending_verification', 'completed', 'disputed', 'cancelled');
  end if;
  if not exists (select 1 from pg_type where typname = 'discipline_type') then
    create type discipline_type as enum ('8ball', '9ball', '10ball');
  end if;
end $$;

-- TABLES
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text not null,
  avatar_url text,
  fargo_rating int default 400,
  fargo_robustness int default 0,
  ladder_rank int,
  role user_role default 'player',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists venues (
  id uuid default uuid_generate_v4() primary key,
  name text not null unique,
  address text,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table if not exists matches (
  id uuid default uuid_generate_v4() primary key,
  challenger_id uuid references profiles(id) not null,
  defender_id uuid references profiles(id) not null,
  venue_id uuid references venues(id),
  discipline discipline_type not null,
  race_to int not null check (race_to >= 5),
  scheduled_time timestamptz,
  status match_status default 'challenged',
  winner_id uuid references profiles(id),
  score_challenger int,
  score_defender int,
  expires_at timestamptz,
  challenger_result jsonb,
  defender_result jsonb,
  is_forfeit boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint different_players check (challenger_id != defender_id)
);

-- League Settings (configurable rules)
create table if not exists league_settings (
  id uuid default uuid_generate_v4() primary key,
  challenge_range int default 5,
  challenge_expiry_days int default 14,
  updated_at timestamptz default now()
);

-- Insert default settings
insert into league_settings (challenge_range, challenge_expiry_days)
values (5, 14)
on conflict do nothing;

-- RLS for league_settings
alter table league_settings enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'Public read settings' and tablename = 'league_settings') then
    create policy "Public read settings" on league_settings for select using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Admin update settings' and tablename = 'league_settings') then
    create policy "Admin update settings" on league_settings for update using (is_admin());
  end if;
end $$;

-- RLS
alter table profiles enable row level security;
alter table venues enable row level security;
alter table matches enable row level security;

create or replace function public.is_admin() returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$ language sql security definer;

do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'Public profiles' and tablename = 'profiles') then
    create policy "Public profiles" on profiles for select using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Self insert profiles' and tablename = 'profiles') then
    create policy "Self insert profiles" on profiles for insert with check (auth.uid() = id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Self update profiles' and tablename = 'profiles') then
    create policy "Self update profiles" on profiles for update using (auth.uid() = id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Admin update profiles' and tablename = 'profiles') then
    create policy "Admin update profiles" on profiles for update using (is_admin());
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'Public venues' and tablename = 'venues') then
    create policy "Public venues" on venues for select using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Admin venues' and tablename = 'venues') then
    create policy "Admin venues" on venues for all using (is_admin());
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'Public matches' and tablename = 'matches') then
    create policy "Public matches" on matches for select using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Participant insert matches' and tablename = 'matches') then
    create policy "Participant insert matches" on matches for insert with check (auth.uid() = challenger_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Participant update matches' and tablename = 'matches') then
    create policy "Participant update matches" on matches for update using (auth.uid() = challenger_id or auth.uid() = defender_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Admin all matches' and tablename = 'matches') then
    create policy "Admin all matches" on matches for all using (is_admin());
  end if;
end $$;

-- TRIGGERS (Auto-Profile)
create or replace function public.handle_new_user() returns trigger as $$
begin
  insert into public.profiles (id, email, full_name) values (new.id, new.email, 'New Player');
  return new;
end;
$$ language plpgsql security definer;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'on_auth_user_created') then
    create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
  end if;
end $$;

-- TRIGGERS (Ladder Logic - King of the Hill)
create or replace function public.handle_match_completion() returns trigger as $$
declare
  winner_rank int;
  loser_rank int;
  winner_id uuid;
  loser_id uuid;
begin
  if new.status = 'completed' and old.status != 'completed' then
    winner_id := new.winner_id;
    if new.challenger_id = winner_id then loser_id := new.defender_id; else loser_id := new.challenger_id; end if;

    select ladder_rank into winner_rank from profiles where id = winner_id;
    select ladder_rank into loser_rank from profiles where id = loser_id;

    -- If winner is worse ranked (higher number) than loser
    if winner_rank > loser_rank then
      -- Shift everyone down between loser and winner
      update profiles set ladder_rank = ladder_rank + 1 where ladder_rank >= loser_rank and ladder_rank < winner_rank;
      -- Move winner to loser's spot
      update profiles set ladder_rank = loser_rank where id = winner_id;
    end if;
  end if;
  return new;
end;
$$ language plpgsql security definer;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'on_match_completed') then
    create trigger on_match_completed after update on matches for each row execute procedure public.handle_match_completion();
  end if;
end $$;

-- VIEWS
create or replace view league_standings as
with outcomes as (
  select challenger_id as player_id, case when winner_id = challenger_id then 1 else 0 end as win
  from matches where status = 'completed'
  union all
  select defender_id as player_id, case when winner_id = defender_id then 1 else 0 end as win
  from matches where status = 'completed'
)
select 
  p.id, p.full_name, p.avatar_url, p.fargo_rating, p.ladder_rank,
  count(o.player_id) as games_played,
  sum(o.win) as wins,
  (count(o.player_id) - sum(o.win)) as losses,
  case when count(o.player_id) > 0 then round((sum(o.win)::numeric / count(o.player_id)::numeric) * 100, 1) else 0 end as win_percentage
from profiles p
left join outcomes o on p.id = o.player_id
group by p.id
order by p.ladder_rank asc nulls last;

grant select on league_standings to anon, authenticated;

-- NOTIFICATIONS
do $$
begin
  if not exists (select 1 from pg_type where typname = 'notification_type') then
    create type notification_type as enum ('challenge_received', 'challenge_accepted', 'match_scheduled', 'match_completed', 'rank_changed', 'dispute_created', 'challenge_expired');
  end if;
end $$;

create table if not exists notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  type notification_type not null,
  title text not null,
  body text not null,
  data jsonb default '{}',
  read boolean default false,
  created_at timestamptz default now()
);

create index if not exists notifications_user_id_idx on notifications(user_id);
create index if not exists notifications_created_at_idx on notifications(created_at desc);

alter table notifications enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'Users view own notifications' and tablename = 'notifications') then
    create policy "Users view own notifications" on notifications for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Users update own notifications' and tablename = 'notifications') then
    create policy "Users update own notifications" on notifications for update using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'System insert notifications' and tablename = 'notifications') then
    create policy "System insert notifications" on notifications for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'Users delete own notifications' and tablename = 'notifications') then
    create policy "Users delete own notifications" on notifications for delete using (auth.uid() = user_id);
  end if;
end $$;

-- ATOMIC RANK ADJUSTMENT FUNCTION
-- Uses row-level locking to prevent race conditions during rank changes
create or replace function public.adjust_player_rank(
  target_player_id uuid,
  new_rank int
) returns void as $$
declare
  old_rank int;
  rec record;
begin
  -- Lock and get the target player's current rank
  select ladder_rank into old_rank
  from profiles
  where id = target_player_id
  for update;

  if old_rank is null then
    -- Player not on ladder, insert at new position
    -- Shift everyone at or below new_rank down
    for rec in
      select id, ladder_rank from profiles
      where ladder_rank >= new_rank
      order by ladder_rank desc
      for update
    loop
      update profiles set ladder_rank = rec.ladder_rank + 1 where id = rec.id;
    end loop;
  elsif new_rank < old_rank then
    -- Moving up: shift players in [new_rank, old_rank) down by 1
    for rec in
      select id, ladder_rank from profiles
      where ladder_rank >= new_rank and ladder_rank < old_rank and id != target_player_id
      order by ladder_rank desc
      for update
    loop
      update profiles set ladder_rank = rec.ladder_rank + 1 where id = rec.id;
    end loop;
  elsif new_rank > old_rank then
    -- Moving down: shift players in (old_rank, new_rank] up by 1
    for rec in
      select id, ladder_rank from profiles
      where ladder_rank > old_rank and ladder_rank <= new_rank and id != target_player_id
      order by ladder_rank asc
      for update
    loop
      update profiles set ladder_rank = rec.ladder_rank - 1 where id = rec.id;
    end loop;
  end if;

  -- Set the target player's new rank
  update profiles set ladder_rank = new_rank where id = target_player_id;
end;
$$ language plpgsql security definer;

-- ATOMIC PLAYER REMOVAL FUNCTION
-- Removes player from ladder and shifts others up
create or replace function public.remove_player_from_ladder(
  target_player_id uuid
) returns void as $$
declare
  old_rank int;
  rec record;
begin
  -- Lock and get the player's current rank
  select ladder_rank into old_rank
  from profiles
  where id = target_player_id
  for update;

  if old_rank is null then
    return; -- Already not on ladder
  end if;

  -- Remove from ladder
  update profiles set ladder_rank = null where id = target_player_id;

  -- Shift everyone below them up
  for rec in
    select id, ladder_rank from profiles
    where ladder_rank > old_rank
    order by ladder_rank asc
    for update
  loop
    update profiles set ladder_rank = rec.ladder_rank - 1 where id = rec.id;
  end loop;
end;
$$ language plpgsql security definer;

-- RANK HISTORY TABLE (for tracking progression over time)
create table if not exists rank_history (
  id uuid default uuid_generate_v4() primary key,
  player_id uuid references profiles(id) on delete cascade not null,
  ladder_rank int not null,
  recorded_at timestamptz default now()
);

create index if not exists rank_history_player_idx on rank_history(player_id);
create index if not exists rank_history_recorded_idx on rank_history(recorded_at desc);

alter table rank_history enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'Public read rank_history' and tablename = 'rank_history') then
    create policy "Public read rank_history" on rank_history for select using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'System insert rank_history' and tablename = 'rank_history') then
    create policy "System insert rank_history" on rank_history for insert with check (true);
  end if;
end $$;

-- Trigger to record rank changes
create or replace function public.record_rank_change() returns trigger as $$
begin
  -- Only record if ladder_rank changed and is not null
  if new.ladder_rank is distinct from old.ladder_rank and new.ladder_rank is not null then
    insert into rank_history (player_id, ladder_rank) values (new.id, new.ladder_rank);
  end if;
  return new;
end;
$$ language plpgsql security definer;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'on_rank_change') then
    create trigger on_rank_change after update on profiles for each row execute procedure public.record_rank_change();
  end if;
end $$;

-- SEED VENUES
insert into venues (name, address) values ('Valley Hub', 'Helena, MT'), ('Eagles 4040', 'Helena, MT') on conflict (name) do nothing;

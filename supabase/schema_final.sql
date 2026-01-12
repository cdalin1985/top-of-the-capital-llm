
-- EXTENSIONS
create extension if not exists "uuid-ossp";

-- ENUMS
create type user_role as enum ('player', 'admin');
create type match_status as enum ('challenged', 'scheduled', 'pending_verification', 'completed', 'disputed', 'cancelled');
create type discipline_type as enum ('8ball', '9ball', '10ball');

-- TABLES
create table profiles (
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

create table venues (
  id uuid default uuid_generate_v4() primary key,
  name text not null unique,
  address text,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table matches (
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
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint different_players check (challenger_id != defender_id)
);

-- RLS
alter table profiles enable row level security;
alter table venues enable row level security;
alter table matches enable row level security;

create or replace function public.is_admin() returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$ language sql security definer;

create policy "Public profiles" on profiles for select using (true);
create policy "Self update profiles" on profiles for update using (auth.uid() = id);
create policy "Admin update profiles" on profiles for update using (is_admin());

create policy "Public venues" on venues for select using (true);
create policy "Admin venues" on venues for all using (is_admin());

create policy "Public matches" on matches for select using (true);
create policy "Participant insert matches" on matches for insert with check (auth.uid() = challenger_id);
create policy "Participant update matches" on matches for update using (auth.uid() = challenger_id or auth.uid() = defender_id);
create policy "Admin all matches" on matches for all using (is_admin());

-- TRIGGERS (Auto-Profile)
create or replace function public.handle_new_user() returns trigger as $$
begin
  insert into public.profiles (id, email, full_name) values (new.id, new.email, 'New Player');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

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

create trigger on_match_completed after update on matches for each row execute procedure public.handle_match_completion();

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
create type notification_type as enum ('challenge_received', 'challenge_accepted', 'match_scheduled', 'match_completed', 'rank_changed');

create table notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  type notification_type not null,
  title text not null,
  body text not null,
  data jsonb default '{}',
  read boolean default false,
  created_at timestamptz default now()
);

create index notifications_user_id_idx on notifications(user_id);
create index notifications_created_at_idx on notifications(created_at desc);

alter table notifications enable row level security;

create policy "Users view own notifications" on notifications for select using (auth.uid() = user_id);
create policy "Users update own notifications" on notifications for update using (auth.uid() = user_id);
create policy "System insert notifications" on notifications for insert with check (true);
create policy "Users delete own notifications" on notifications for delete using (auth.uid() = user_id);

-- SEED VENUES
insert into venues (name, address) values ('Valley Hub', 'Helena, MT'), ('Eagles 4040', 'Helena, MT') on conflict (name) do nothing;

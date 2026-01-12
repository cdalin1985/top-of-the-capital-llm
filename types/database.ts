export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type NotificationType = 'challenge_received' | 'challenge_accepted' | 'match_scheduled' | 'match_completed' | 'rank_changed' | 'dispute_created' | 'challenge_expired';

export type MatchStatus = 'challenged' | 'scheduled' | 'in_progress' | 'pending_verification' | 'completed' | 'disputed' | 'cancelled';

export type DisciplineType = '8ball' | '9ball' | '10ball';

export type UserRole = 'player' | 'admin';

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Json;
  read: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  fargo_rating: number;
  fargo_robustness?: number;
  ladder_rank: number | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface MatchResult {
  winner_id: string;
  score_challenger: number;
  score_defender: number;
}

export interface Match {
  id: string;
  challenger_id: string;
  defender_id: string;
  venue_id?: string;
  discipline: DisciplineType;
  race_to: number;
  scheduled_time?: string;
  status: MatchStatus;
  winner_id?: string;
  score_challenger?: number;
  score_defender?: number;
  expires_at?: string;
  challenger_result?: MatchResult;
  defender_result?: MatchResult;
  is_forfeit: boolean;
  
  // Streaming & Live Scoring
  mux_stream_id?: string | null;
  mux_playback_id?: string | null;
  is_live: boolean;
  current_score_challenger: number;
  current_score_defender: number;

  created_at: string;
  updated_at: string;
}

export interface Venue {
  id: string;
  name: string;
  address?: string;
  is_active: boolean;
  created_at: string;
}

export interface LeagueSettings {
  id: string;
  challenge_range: number;
  challenge_expiry_days: number;
  updated_at: string;
}

export interface LeagueStanding {
  id: string;
  full_name: string;
  avatar_url?: string;
  fargo_rating: number;
  ladder_rank: number | null;
  games_played: number;
  wins: number;
  losses: number;
  win_percentage: number;
}

export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile };
      matches: { Row: Match };
      notifications: { Row: Notification };
      venues: { Row: Venue };
      league_settings: { Row: LeagueSettings };
    };
    Views: {
      league_standings: { Row: LeagueStanding };
    };
  }
}

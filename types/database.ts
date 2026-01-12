export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type NotificationType = 'challenge_received' | 'challenge_accepted' | 'match_scheduled' | 'match_completed' | 'rank_changed';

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

export interface Database {
  public: {
    Tables: {
      profiles: { Row: { id: string; email: string; full_name: string; fargo_rating: number; ladder_rank: number | null; role: 'player'|'admin'; } };
      matches: { Row: { id: string; challenger_id: string; defender_id: string; status: string; winner_id: string | null; } };
      notifications: { Row: Notification };
    };
    Views: {
      league_standings: { Row: { id: string; full_name: string; ladder_rank: number; wins: number; losses: number; win_percentage: number; } };
    };
  }
}
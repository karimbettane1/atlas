export type Language = 'en' | 'fr' | 'ar';
export type Theme = 'dark' | 'light';
export type MatchStatus = 'scheduled' | 'in_progress' | 'completed' | 'postponed' | 'cancelled';
export type TournamentStatus = 'draft' | 'upcoming' | 'in_progress' | 'completed';
export type AnnouncementPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface Tournament {
  id: number;
  name: string;
  logo: string;
  season: string;
  format: 'single_round_robin' | 'double_round_robin';
  max_teams: number;
  start_date: string | null;
  end_date: string | null;
  points_win: number;
  points_draw: number;
  points_loss: number;
  tie_break_head_to_head: number;
  rules: Record<string, string>;
  status: TournamentStatus;
  default_language: Language;
  timezone: string;
  social_links: Record<string, string>;
  current_matchday?: Matchday | null;
  next_match?: Match | null;
}

export interface TeamStanding {
  position: number;
  team_id: number;
  name: string;
  short_name: string;
  logo: string;
  gamer_name: string;
  gaming_username: string | null;
  status: 'active' | 'inactive';
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  adjustment_points: number;
  points: number;
  win_percentage: number;
  form: Array<'W' | 'D' | 'L'>;
  history: Array<{
    matchday: number;
    points: number;
    cumulative_points: number;
    goal_difference: number;
  }>;
}

export interface Matchday {
  id: number;
  tournament_id: number;
  number: number;
  start_date: string | null;
  end_date: string | null;
  status: 'upcoming' | 'in_progress' | 'completed';
  is_current: number;
  total_matches?: number;
  completed_matches?: number;
}

export interface Match {
  id: number;
  tournament_id: number;
  matchday_id: number;
  matchday_number: number;
  home_team_id: number;
  away_team_id: number;
  home_team_name: string;
  home_short_name: string;
  home_logo: string;
  away_team_name: string;
  away_short_name: string;
  away_logo: string;
  home_score: number | null;
  away_score: number | null;
  match_datetime: string | null;
  status: MatchStatus;
  notes: string | null;
}

export interface Announcement {
  id: number;
  tournament_id: number;
  title: string;
  content: string;
  priority: AnnouncementPriority;
  status: 'draft' | 'published';
  published_at: string;
}

export interface PointAdjustment {
  id: number;
  tournament_id: number;
  team_id: number;
  team_name?: string;
  team_short_name?: string;
  points: number;
  reason: string;
  created_at: string;
}

export interface TournamentStatistics {
  total_teams: number;
  total_matches: number;
  completed_matches: number;
  remaining_matches: number;
  postponed_matches: number;
  cancelled_matches: number;
  completion_percentage: number;
  total_goals: number;
  avg_goals_per_match: number;
  total_victories: number;
  total_draws: number;
  most_attacking_team: TeamStanding | null;
  best_defensive_team: TeamStanding | null;
  most_victories_team: TeamStanding | null;
  most_defeats_team: TeamStanding | null;
  highest_scoring_match: (Match & { total_goals: number }) | null;
  biggest_victory: (Match & { margin: number }) | null;
  longest_winning_streak: { team_id: number; name: string; short_name: string; logo: string; streak: number } | null;
  goals_by_matchday: Array<{ matchday: number; goals: number; matches: number }>;
  team_comparison: Array<{
    team_id: number;
    name: string;
    full_name: string;
    points: number;
    goals_for: number;
    goals_against: number;
    goal_difference: number;
    wins: number;
    draws: number;
    losses: number;
  }>;
  outcome_distribution: Array<{ name: string; value: number }>;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

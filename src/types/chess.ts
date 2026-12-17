export type ThemeMode = 'dark' | 'light';

export type NavRouteId =
  | 'dashboard'
  | 'game-review'
  | 'game-history'
  | 'performance'
  | 'openings'
  | 'ai-coach'
  | 'progress-reports'
  | 'rankings'
  | 'settings';

export type GameFormatKey = 'chess_rapid' | 'chess_blitz' | 'chess_bullet' | 'chess_daily';

export interface ChessComProfile {
  player_id?: number;
  username: string;
  name?: string;
  title?: string;
  avatar?: string;
  country?: string;
  location?: string;
  joined?: number;
  last_online?: number;
  url?: string;
  status?: string;
  followers?: number;
  league?: string;
  is_streamer?: boolean;
}

export interface ChessComFormatStat {
  last?: {
    rating: number;
    date: number;
    rd?: number;
  };
  best?: {
    rating: number;
    date: number;
    game?: string;
  };
  record?: {
    win: number;
    loss: number;
    draw: number;
    time_per_move?: number;
    timeout_percent?: number;
  };
}

export interface ChessComStats {
  chess_rapid?: ChessComFormatStat;
  chess_blitz?: ChessComFormatStat;
  chess_bullet?: ChessComFormatStat;
  chess_daily?: ChessComFormatStat;
  fide?: number;
  tactics?: {
    highest?: { rating: number; date: number };
    lowest?: { rating: number; date: number };
  };
  puzzle_rush?: {
    best?: { total_attempts: number; score: number };
  };
}

export interface CountryInfo {
  code: string | null;
  name: string | null;
}

export interface ChessAccountPayload {
  profile: ChessComProfile;
  stats: ChessComStats;
  archives: string[];
  country: CountryInfo;
  fetchedAt: number;
}

export interface FormatSummary {
  key: GameFormatKey;
  label: string;
  currentRating: number | null;
  highestRating: number | null;
  wins: number;
  losses: number;
  draws: number;
  totalGames: number;
  winRate: number | null;
  lossRate: number | null;
  drawRate: number | null;
  hasData: boolean;
}

export interface PerformanceOverviewData {
  totalGames: number;
  totalWins: number;
  totalLosses: number;
  totalDraws: number;
  overallWinRate: number | null;
  overallLossRate: number | null;
  overallDrawRate: number | null;
  highestCurrentFormat: { label: string; rating: number } | null;
  mostPlayedFormat: { label: string; games: number } | null;
  formats: FormatSummary[];
  distributionChart: Array<{
    name: 'Wins' | 'Draws' | 'Losses';
    value: number;
    percentage: number;
    color: string;
  }>;
  ratingComparisonChart: Array<{
    format: string;
    current: number | null;
    highest: number | null;
  }>;
}

export interface CachedAccountEntry {
  username: string;
  data: ChessAccountPayload;
  cachedAt: number;
}

export type ChessApiErrorCode =
  | 'INVALID_USERNAME'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'UPSTREAM_ERROR';

export interface ChessApiError {
  code: ChessApiErrorCode;
  message: string;
}

// Future-phase extension contracts (Phase 2+)
export interface FutureStockfishConfig {
  depth: number;
  threads: number;
  multiPv: number;
}

export interface FutureImportedArchive {
  archiveUrl: string;
  yearMonth: string;
  importedAt: number;
  gameCount: number;
}

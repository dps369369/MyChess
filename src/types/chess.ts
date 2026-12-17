export const APP_VERSION = 'V1.1';
export const DEFAULT_SUGGESTED_USERNAME = 'LegendaryDPS';
export const DEFAULT_COUNTRY = 'Bangladesh';
export const DEFAULT_SYNC_INTERVAL_MINUTES = 15;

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

export type GameTimeClass = 'rapid' | 'blitz' | 'bullet' | 'daily' | 'other';

export type FirebaseConnectionStatus = 'connecting' | 'connected' | 'offline' | 'error';

export interface AuthUserSummary {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  emailVerified: boolean;
}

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

// V1.1 Game & PGN Models
export interface ChessComRawPlayerSide {
  rating?: number;
  result?: string;
  username?: string;
  uuid?: string;
}

export interface ChessComRawGame {
  url?: string;
  pgn?: string;
  time_control?: string;
  end_time?: number;
  rated?: boolean;
  uuid?: string;
  time_class?: string;
  rules?: string;
  eco?: string;
  white?: ChessComRawPlayerSide;
  black?: ChessComRawPlayerSide;
}

export interface StoredChessGame {
  uid: string;
  gameId: string;
  chessUsername: string;
  archiveMonth: string;
  url: string;
  timeClass: GameTimeClass;
  timeControl?: string;
  rules?: string;
  rated: boolean;
  endTime: number;
  playerColor: 'white' | 'black';
  playerRating: number;
  opponentUsername: string;
  opponentRating: number;
  playerResult: 'win' | 'loss' | 'draw';
  rawResult?: string;
  eco?: string;
  pgn: string;
}

export interface RatingSnapshot {
  uid: string;
  snapshotId: string;
  chessUsername: string;
  dateKey: string;
  rapid?: number;
  blitz?: number;
  bullet?: number;
  daily?: number;
  capturedAt: number;
}

export interface RankingSnapshot {
  uid: string;
  snapshotId: string;
  chessUsername: string;
  mode: 'rapid' | 'blitz' | 'bullet' | 'daily';
  scope: 'global' | 'country';
  countryCode?: string;
  rank: number;
  totalPlayers?: number;
  percentile?: number;
  rating: number;
  capturedAt: number;
}

export interface SyncStatusState {
  uid: string;
  chessUsername: string;
  status: 'idle' | 'syncing' | 'paused' | 'completed' | 'error';
  totalArchives: number;
  completedArchivesCount: number;
  completedArchiveKeys: string[];
  importedGamesCount: number;
  lastSyncedAt?: number;
  lastImportedEndTime?: number;
  lastError?: string;
  currentArchiveLabel?: string;
}

export interface UserPreferences {
  uid: string;
  theme: ThemeMode;
  defaultCountry: string;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
}

// Modular Ranking Service Types
export interface LeaderboardEntry {
  username: string;
  score: number;
  rank: number;
  countryCode?: string;
}

export interface LeaderboardPageResponse {
  page: number;
  totalPages: number;
  totalPlayers?: number;
  entries: LeaderboardEntry[];
}

export interface RankingLookupResult {
  status: 'verified' | 'unavailable';
  mode: 'rapid' | 'blitz' | 'bullet' | 'daily';
  scope: 'global' | 'country';
  countryCode?: string;
  rank: number | null;
  totalPlayers: number | null;
  percentile: number | null;
  rating: number | null;
  deltaFromPrevious: number | null;
  displayLabel: string;
  reason?: string;
  capturedAt: number | null;
}

export interface RatingHistoryChartPoint {
  label: string;
  timestamp: number;
  rapid?: number;
  blitz?: number;
  bullet?: number;
  daily?: number;
}

// Future-phase extension contracts (V1.2+)
export interface FutureStockfishConfig {
  depth: number;
  threads: number;
  multiPv: number;
}

import type {
  LeaderboardPageResponse,
  RankingLookupResult,
  RankingSnapshot,
} from '../types/chess';
import { findPlayerInLeaderboardPages } from '../utils/rankingSearch';

/**
 * Observed Chess.com Bangladesh Rapid leaderboard endpoint:
 *   https://www.chess.com/callback/leaderboard/live/rapid
 * Observed query parameters:
 *   country=BD&gameType=live&page=<n>&totalPage=<discovered_dynamically>
 *
 * Automated retrieval remains disabled until authorized usage and
 * server-side accessibility are explicitly confirmed.
 */
export const BANGLADESH_RAPID_LEADERBOARD_ENDPOINT =
  'https://www.chess.com/callback/leaderboard/live/rapid';

export const AUTOMATED_LEADERBOARD_RETRIEVAL_ENABLED = false;

export type LeaderboardMode = 'rapid' | 'blitz' | 'bullet' | 'daily';

export function buildUnavailableRanking(
  mode: LeaderboardMode,
  scope: 'global' | 'country',
  countryCode?: string,
  reason = 'Automated leaderboard retrieval is disabled until authorized endpoint access is confirmed.',
): RankingLookupResult {
  return {
    status: 'unavailable',
    mode,
    scope,
    ...(countryCode ? { countryCode } : {}),
    rank: null,
    totalPlayers: null,
    percentile: null,
    rating: null,
    deltaFromPrevious: null,
    displayLabel: 'Ranking Unavailable',
    reason,
    capturedAt: null,
  };
}

export function resolveRankingFromSnapshots(
  snapshots: RankingSnapshot[],
  chessUsername: string,
  mode: LeaderboardMode,
  scope: 'global' | 'country',
  countryCode?: string,
): RankingLookupResult {
  const normalized = chessUsername.trim().toLowerCase();
  const matching = snapshots
    .filter(
      (s) =>
        s.chessUsername.toLowerCase() === normalized &&
        s.mode === mode &&
        s.scope === scope &&
        (scope === 'global' || !countryCode || s.countryCode === countryCode),
    )
    .sort((a, b) => b.capturedAt - a.capturedAt);

  if (matching.length === 0) {
    return buildUnavailableRanking(mode, scope, countryCode);
  }

  const latest = matching[0];
  const previous = matching[1];
  // Positive delta = improved rank (lower rank number, e.g. 500 -> 420 = +80)
  const deltaFromPrevious = previous ? previous.rank - latest.rank : null;

  return {
    status: 'verified',
    mode,
    scope,
    ...(latest.countryCode ? { countryCode: latest.countryCode } : {}),
    rank: latest.rank,
    totalPlayers: latest.totalPlayers ?? null,
    percentile: latest.percentile ?? null,
    rating: latest.rating,
    deltaFromPrevious,
    displayLabel: `#${new Intl.NumberFormat('en-US').format(latest.rank)}`,
    capturedAt: latest.capturedAt,
  };
}

export async function lookupPlayerLeaderboardRank(options: {
  username: string;
  rating: number | null;
  mode: LeaderboardMode;
  scope: 'global' | 'country';
  countryCode?: string;
  fetchPage?: (page: number) => Promise<LeaderboardPageResponse>;
}): Promise<RankingLookupResult> {
  if (!AUTOMATED_LEADERBOARD_RETRIEVAL_ENABLED || !options.fetchPage || options.rating === null) {
    return buildUnavailableRanking(options.mode, options.scope, options.countryCode);
  }

  const searchResult = await findPlayerInLeaderboardPages(
    options.username,
    options.rating,
    options.fetchPage,
  );

  if (!searchResult.found || !searchResult.entry) {
    return buildUnavailableRanking(
      options.mode,
      options.scope,
      options.countryCode,
      'Username not found in verified leaderboard pages.',
    );
  }

  return {
    status: 'verified',
    mode: options.mode,
    scope: options.scope,
    ...(options.countryCode ? { countryCode: options.countryCode } : {}),
    rank: searchResult.entry.rank,
    totalPlayers: searchResult.totalPlayers,
    percentile: searchResult.percentile,
    rating: searchResult.entry.score,
    deltaFromPrevious: null,
    displayLabel: `#${new Intl.NumberFormat('en-US').format(searchResult.entry.rank)}`,
    capturedAt: Date.now(),
  };
}

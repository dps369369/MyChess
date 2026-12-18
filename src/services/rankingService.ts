import type {
  LeaderboardPageResponse,
  RankingLookupResult,
  RankingSnapshot,
  RankingSource,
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

export interface RankingProgressionPoint {
  label: string;
  timestamp: number;
  globalRank?: number;
  countryRank?: number;
  rating?: number;
}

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
    bestRecordedRank: null,
    source: null,
    verificationStatus: 'unverified',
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
        s.verificationStatus !== 'unverified' &&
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
  const bestRecordedRank = matching.reduce(
    (best, item) => (item.rank < best ? item.rank : best),
    latest.rank,
  );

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
    bestRecordedRank,
    source: latest.source ?? 'unknown',
    verificationStatus: latest.verificationStatus ?? 'verified',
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
    bestRecordedRank: searchResult.entry.rank,
    source: 'chesscom_api',
    verificationStatus: 'verified',
    displayLabel: `#${new Intl.NumberFormat('en-US').format(searchResult.entry.rank)}`,
    capturedAt: Date.now(),
  };
}

export function buildRankingProgressionSeries(
  snapshots: RankingSnapshot[],
  chessUsername: string,
  mode: LeaderboardMode = 'rapid',
): RankingProgressionPoint[] {
  const normalized = chessUsername.trim().toLowerCase();
  const matching = snapshots
    .filter(
      (s) =>
        s.chessUsername.toLowerCase() === normalized &&
        s.mode === mode &&
        s.verificationStatus !== 'unverified',
    )
    .sort((a, b) => a.capturedAt - b.capturedAt);

  const byDay = new Map<string, RankingProgressionPoint>();
  for (const snap of matching) {
    const d = new Date(snap.capturedAt);
    const key = d.toISOString().slice(0, 10);
    const label = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
    const pt = byDay.get(key) ?? { label, timestamp: snap.capturedAt };
    if (snap.scope === 'global') {
      pt.globalRank = snap.rank;
    } else {
      pt.countryRank = snap.rank;
    }
    pt.rating = snap.rating;
    pt.timestamp = snap.capturedAt;
    byDay.set(key, pt);
  }
  return Array.from(byDay.values()).sort((a, b) => a.timestamp - b.timestamp);
}

/**
 * Validates and converts an Automa workflow JSON payload (or array of entries)
 * into verified RankingSnapshot records ready for Firestore storage.
 */
export function parseAutomaRankingPayload(
  rawJson: string,
  expectedUsername: string,
  uid: string,
): { snapshots: RankingSnapshot[]; error?: string } {
  if (!rawJson.trim()) {
    return { snapshots: [], error: 'Paste a JSON payload from your Automa workflow first.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { snapshots: [], error: 'Invalid JSON syntax.' };
  }

  const rawItems: unknown[] = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' &&
        parsed !== null &&
        Array.isArray((parsed as { snapshots?: unknown[] }).snapshots)
      ? (parsed as { snapshots: unknown[] }).snapshots
      : [parsed];

  const cleanUser = expectedUsername.trim().toLowerCase();
  const validSources: RankingSource[] = ['automa', 'chesscom_api', 'manual_verified', 'unknown'];
  const snapshots: RankingSnapshot[] = [];

  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i];
    if (!item || typeof item !== 'object') {
      return { snapshots: [], error: `Entry #${i + 1} is not an object.` };
    }
    const obj = item as Record<string, unknown>;
    const mode = obj.mode;
    const scope = obj.scope;
    const rank = Number(obj.rank);
    const rating = Number(obj.rating);
    const countryCode =
      typeof obj.countryCode === 'string' && obj.countryCode.trim()
        ? obj.countryCode.trim().toUpperCase().slice(0, 16)
        : undefined;
    const totalPlayers =
      obj.totalPlayers !== undefined && Number.isFinite(Number(obj.totalPlayers))
        ? Math.max(1, Math.round(Number(obj.totalPlayers)))
        : undefined;
    const percentile =
      obj.percentile !== undefined &&
      Number.isFinite(Number(obj.percentile)) &&
      Number(obj.percentile) >= 0 &&
      Number(obj.percentile) <= 100
        ? Number(obj.percentile)
        : totalPlayers && rank <= totalPlayers
          ? Number((((totalPlayers - rank) / totalPlayers) * 100).toFixed(2))
          : undefined;
    const capturedAt =
      typeof obj.capturedAt === 'number' && obj.capturedAt > 0 ? obj.capturedAt : Date.now();
    const rawSource = typeof obj.source === 'string' ? (obj.source as RankingSource) : 'automa';
    const source: RankingSource = validSources.includes(rawSource) ? rawSource : 'automa';

    if (mode !== 'rapid' && mode !== 'blitz' && mode !== 'bullet' && mode !== 'daily') {
      return { snapshots: [], error: `Entry #${i + 1} has invalid mode (expected rapid/blitz/bullet/daily).` };
    }
    if (scope !== 'global' && scope !== 'country') {
      return { snapshots: [], error: `Entry #${i + 1} has invalid scope (expected global/country).` };
    }
    if (!Number.isFinite(rank) || rank < 1) {
      return { snapshots: [], error: `Entry #${i + 1} must specify rank >= 1.` };
    }
    if (!Number.isFinite(rating) || rating < 0 || rating > 5000) {
      return { snapshots: [], error: `Entry #${i + 1} must specify rating between 0 and 5000.` };
    }

    const entryUser =
      typeof obj.chessUsername === 'string' && obj.chessUsername.trim()
        ? obj.chessUsername.trim().toLowerCase()
        : cleanUser;
    const snapshotId = `${entryUser}_${mode}_${scope}_${countryCode || 'global'}_${capturedAt}_${i}`
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 128);

    snapshots.push({
      uid,
      snapshotId,
      chessUsername: entryUser,
      mode,
      scope,
      ...(scope === 'country' && countryCode ? { countryCode } : {}),
      rank: Math.round(rank),
      ...(totalPlayers ? { totalPlayers } : {}),
      ...(percentile !== undefined ? { percentile } : {}),
      rating: Math.round(rating),
      source,
      verificationStatus: 'verified',
      capturedAt,
    });
  }

  return { snapshots };
}

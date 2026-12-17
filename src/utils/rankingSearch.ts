import type { LeaderboardEntry, LeaderboardPageResponse } from '../types/chess';

export interface BinaryLeaderboardSearchResult {
  found: boolean;
  entry: LeaderboardEntry | null;
  totalPages: number;
  totalPlayers: number | null;
  percentile: number | null;
  pagesInspected: number;
}

export type PageFetcher = (page: number) => Promise<LeaderboardPageResponse>;

export function computePercentileFromRank(rank: number, totalPlayers?: number | null): number | null {
  if (!totalPlayers || totalPlayers <= 0 || rank < 1 || rank > totalPlayers) {
    return null;
  }
  return Number((((totalPlayers - rank) / totalPlayers) * 100).toFixed(2));
}

/**
 * Binary search across descending-score paginated leaderboard pages,
 * including adjacent page scanning when boundary pages share identical ratings.
 */
export async function findPlayerInLeaderboardPages(
  username: string,
  targetRating: number,
  fetchPage: PageFetcher,
  maxAdjacentScanPages = 10,
): Promise<BinaryLeaderboardSearchResult> {
  const normalizedTarget = username.trim().toLowerCase();
  const pageCache = new Map<number, LeaderboardPageResponse>();

  const getPage = async (pageNum: number): Promise<LeaderboardPageResponse> => {
    if (pageCache.has(pageNum)) {
      return pageCache.get(pageNum)!;
    }
    const res = await fetchPage(pageNum);
    pageCache.set(pageNum, res);
    return res;
  };

  const firstPage = await getPage(1);
  const totalPages = Math.max(1, firstPage.totalPages || 1);
  const totalPlayers = typeof firstPage.totalPlayers === 'number' ? firstPage.totalPlayers : null;

  const findInEntries = (entries: LeaderboardEntry[]) =>
    entries.find((e) => e.username.trim().toLowerCase() === normalizedTarget) ?? null;

  const directFirst = findInEntries(firstPage.entries);
  if (directFirst) {
    return {
      found: true,
      entry: directFirst,
      totalPages,
      totalPlayers,
      percentile: computePercentileFromRank(directFirst.rank, totalPlayers),
      pagesInspected: pageCache.size,
    };
  }

  let low = 1;
  let high = totalPages;
  let candidatePage = 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const pageData = await getPage(mid);
    candidatePage = mid;

    const match = findInEntries(pageData.entries);
    if (match) {
      return {
        found: true,
        entry: match,
        totalPages,
        totalPlayers,
        percentile: computePercentileFromRank(match.rank, totalPlayers),
        pagesInspected: pageCache.size,
      };
    }

    if (pageData.entries.length === 0) {
      high = mid - 1;
      continue;
    }

    // Leaderboard is sorted descending by score (highest rating on page 1)
    const maxScore = pageData.entries[0].score;
    const minScore = pageData.entries[pageData.entries.length - 1].score;

    if (targetRating > maxScore) {
      high = mid - 1;
    } else if (targetRating < minScore) {
      low = mid + 1;
    } else {
      // Target rating falls inside [minScore, maxScore] — check adjacent tied-rating pages
      break;
    }
  }

  // Scan adjacent pages leftward and rightward when boundary ratings tie targetRating
  for (let offset = 1; offset <= maxAdjacentScanPages; offset += 1) {
    let scannedAny = false;

    const leftPageNum = candidatePage - offset;
    if (leftPageNum >= 1) {
      const leftData = await getPage(leftPageNum);
      const match = findInEntries(leftData.entries);
      if (match) {
        return {
          found: true,
          entry: match,
          totalPages,
          totalPlayers,
          percentile: computePercentileFromRank(match.rank, totalPlayers),
          pagesInspected: pageCache.size,
        };
      }
      const leftMin = leftData.entries[leftData.entries.length - 1]?.score;
      if (typeof leftMin === 'number' && leftMin <= targetRating) {
        scannedAny = true;
      }
    }

    const rightPageNum = candidatePage + offset;
    if (rightPageNum <= totalPages) {
      const rightData = await getPage(rightPageNum);
      const match = findInEntries(rightData.entries);
      if (match) {
        return {
          found: true,
          entry: match,
          totalPages,
          totalPlayers,
          percentile: computePercentileFromRank(match.rank, totalPlayers),
          pagesInspected: pageCache.size,
        };
      }
      const rightMax = rightData.entries[0]?.score;
      if (typeof rightMax === 'number' && rightMax >= targetRating) {
        scannedAny = true;
      }
    }

    if (!scannedAny) {
      break;
    }
  }

  return {
    found: false,
    entry: null,
    totalPages,
    totalPlayers,
    percentile: null,
    pagesInspected: pageCache.size,
  };
}

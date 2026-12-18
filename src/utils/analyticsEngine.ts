import type {
  AnalyticsColorFilter,
  AnalyticsDateRangePreset,
  AnalyticsModeFilter,
  CachedAnalyticsSummary,
  GameTimeClass,
  StoredChessGame,
} from '../types/chess';
import { computePercentage } from './chessStats';
import { extractOpeningNameFromEcoUrl } from './gameNormalizer';

export interface AnalyticsFilterState {
  mode: AnalyticsModeFilter;
  color: AnalyticsColorFilter;
  dateRange: AnalyticsDateRangePreset;
  customStartDate?: string;
  customEndDate?: string;
  opponentThreshold: number;
}

export interface StreakSummary {
  currentType: 'win' | 'loss' | 'draw' | 'none';
  currentCount: number;
  currentWinStreak: number;
  currentLossStreak: number;
  longestWinStreak: number;
  longestLossStreak: number;
}

export interface ModeAnalyticsSummary {
  mode: 'rapid' | 'blitz' | 'bullet' | 'daily';
  label: string;
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number | null;
  lossRate: number | null;
  drawRate: number | null;
  currentRating: number | null;
  startingRating: number | null;
  highestRating: number | null;
  lowestRating: number | null;
  netRatingChange: number | null;
  averageOpponentRating: number | null;
  streaks: StreakSummary;
}

export interface ColorPerformanceSummary {
  color: 'white' | 'black';
  label: string;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number | null;
  averageOpponentRating: number | null;
}

export interface OpponentTierStats {
  key: 'stronger' | 'similar' | 'weaker';
  label: string;
  description: string;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number | null;
}

export interface RatingDiffBucket {
  label: string;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number | null;
}

export interface OpponentRatingBucket {
  bracket: string;
  games: number;
  wins: number;
  winRate: number;
}

export interface OpponentAnalysisResult {
  threshold: number;
  ratedGamesCount: number;
  averageOpponentRating: number | null;
  tiers: OpponentTierStats[];
  highestRatedDefeated: {
    opponentUsername: string;
    opponentRating: number;
    timeClass: GameTimeClass;
    endTime: number;
    url: string;
  } | null;
  ratingDiffDistribution: RatingDiffBucket[];
  opponentRatingDistribution: OpponentRatingBucket[];
}

export interface MonthlyPerformanceRow {
  monthKey: string;
  monthLabel: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number | null;
  primaryRatingMode: 'rapid' | 'blitz' | 'bullet' | 'daily' | null;
  primaryRatingModeLabel: string | null;
  startingRating: number | null;
  endingRating: number | null;
  netRatingChange: number | null;
  highestRating: number | null;
  mostActiveDay: { dateKey: string; label: string; games: number } | null;
  vsPreviousMonth: {
    gamesDelta: number | null;
    winRateDelta: number | null;
  };
}

export interface HeatmapDayCell {
  dateKey: string;
  label: string;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface GamesOverTimePoint {
  label: string;
  key: string;
  games: number;
  wins: number;
  losses: number;
  draws: number;
}

export interface RatingProgressionPoint {
  label: string;
  timestamp: number;
  rapid?: number;
  blitz?: number;
  bullet?: number;
  daily?: number;
}

export interface TopOpeningStat {
  name: string;
  games: number;
  wins: number;
  winRate: number | null;
}

export interface ComputedAnalyticsResult {
  filteredGames: StoredChessGame[];
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number | null;
  lossRate: number | null;
  drawRate: number | null;
  averageOpponentRating: number | null;
  streaks: StreakSummary;
  frequency: {
    spanDays: number;
    avgPerDay: number;
    avgPerWeek: number;
    avgPerMonth: number;
  };
  distributionChart: Array<{
    name: 'Wins' | 'Draws' | 'Losses';
    value: number;
    percentage: number;
    color: string;
  }>;
  byMode: ModeAnalyticsSummary[];
  whiteVsBlack: ColorPerformanceSummary[];
  opponentAnalysis: OpponentAnalysisResult;
  monthlyReports: MonthlyPerformanceRow[];
  heatmapDays: HeatmapDayCell[];
  gamesOverTime: GamesOverTimePoint[];
  ratingProgression: RatingProgressionPoint[];
  topOpenings: TopOpeningStat[];
}

const MODE_LABELS: Record<'rapid' | 'blitz' | 'bullet' | 'daily', string> = {
  rapid: 'Rapid',
  blitz: 'Blitz',
  bullet: 'Bullet',
  daily: 'Daily',
};

function startOfLocalDayMs(tsMs: number): number {
  const d = new Date(tsMs);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
}

function parseDateInputBounds(dateStr?: string, isEnd = false): number | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  const dt = isEnd
    ? new Date(y, m - 1, d, 23, 59, 59, 999)
    : new Date(y, m - 1, d, 0, 0, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt.getTime();
}

export function resolveDateRangeBounds(
  dateRange: AnalyticsDateRangePreset,
  customStartDate?: string,
  customEndDate?: string,
  nowMs: number = Date.now(),
): { startMs: number | null; endMs: number | null } {
  const todayStart = startOfLocalDayMs(nowMs);
  const nowDate = new Date(nowMs);

  switch (dateRange) {
    case 'today':
      return { startMs: todayStart, endMs: nowMs };
    case '7d':
      return { startMs: todayStart - 6 * 86400000, endMs: nowMs };
    case '30d':
      return { startMs: todayStart - 29 * 86400000, endMs: nowMs };
    case '90d':
      return { startMs: todayStart - 89 * 86400000, endMs: nowMs };
    case 'this_month': {
      const monthStart = new Date(nowDate.getFullYear(), nowDate.getMonth(), 1, 0, 0, 0, 0).getTime();
      return { startMs: monthStart, endMs: nowMs };
    }
    case 'this_year': {
      const yearStart = new Date(nowDate.getFullYear(), 0, 1, 0, 0, 0, 0).getTime();
      return { startMs: yearStart, endMs: nowMs };
    }
    case 'custom': {
      return {
        startMs: parseDateInputBounds(customStartDate, false),
        endMs: parseDateInputBounds(customEndDate, true),
      };
    }
    case 'all_time':
    default:
      return { startMs: null, endMs: null };
  }
}

export function filterGames(
  games: StoredChessGame[],
  filters: AnalyticsFilterState,
  nowMs: number = Date.now(),
): StoredChessGame[] {
  const { startMs, endMs } = resolveDateRangeBounds(
    filters.dateRange,
    filters.customStartDate,
    filters.customEndDate,
    nowMs,
  );

  return games
    .filter((game) => {
      if (typeof game.endTime !== 'number' || !Number.isFinite(game.endTime) || game.endTime <= 0) {
        return false;
      }
      if (filters.mode !== 'all' && game.timeClass !== filters.mode) {
        return false;
      }
      if (filters.color !== 'both' && game.playerColor !== filters.color) {
        return false;
      }
      const endMsGame = game.endTime * 1000;
      if (startMs !== null && endMsGame < startMs) return false;
      if (endMs !== null && endMsGame > endMs) return false;
      return true;
    })
    .sort((a, b) => a.endTime - b.endTime);
}

export function computeStreaks(chronologicalGames: StoredChessGame[]): StreakSummary {
  if (chronologicalGames.length === 0) {
    return {
      currentType: 'none',
      currentCount: 0,
      currentWinStreak: 0,
      currentLossStreak: 0,
      longestWinStreak: 0,
      longestLossStreak: 0,
    };
  }

  let longestWinStreak = 0;
  let longestLossStreak = 0;
  let runningWin = 0;
  let runningLoss = 0;

  for (const g of chronologicalGames) {
    if (g.playerResult === 'win') {
      runningWin += 1;
      runningLoss = 0;
      if (runningWin > longestWinStreak) longestWinStreak = runningWin;
    } else if (g.playerResult === 'loss') {
      runningLoss += 1;
      runningWin = 0;
      if (runningLoss > longestLossStreak) longestLossStreak = runningLoss;
    } else {
      runningWin = 0;
      runningLoss = 0;
    }
  }

  const lastResult = chronologicalGames[chronologicalGames.length - 1].playerResult;
  let currentCount = 0;
  for (let i = chronologicalGames.length - 1; i >= 0; i--) {
    if (chronologicalGames[i].playerResult === lastResult) {
      currentCount += 1;
    } else {
      break;
    }
  }

  return {
    currentType: lastResult,
    currentCount,
    currentWinStreak: lastResult === 'win' ? currentCount : 0,
    currentLossStreak: lastResult === 'loss' ? currentCount : 0,
    longestWinStreak,
    longestLossStreak,
  };
}

function computeAverageOpponentRating(games: StoredChessGame[]): number | null {
  let sum = 0;
  let count = 0;
  for (const g of games) {
    if (typeof g.opponentRating === 'number' && g.opponentRating > 0) {
      sum += g.opponentRating;
      count += 1;
    }
  }
  return count > 0 ? Math.round(sum / count) : null;
}

function computeModeSummaries(chronologicalGames: StoredChessGame[]): ModeAnalyticsSummary[] {
  const modes: Array<'rapid' | 'blitz' | 'bullet' | 'daily'> = ['rapid', 'blitz', 'bullet', 'daily'];

  return modes.map((mode) => {
    const modeGames = chronologicalGames.filter((g) => g.timeClass === mode);
    let wins = 0;
    let losses = 0;
    let draws = 0;
    let startingRating: number | null = null;
    let currentRating: number | null = null;
    let highestRating: number | null = null;
    let lowestRating: number | null = null;

    for (const g of modeGames) {
      if (g.playerResult === 'win') wins += 1;
      else if (g.playerResult === 'loss') losses += 1;
      else draws += 1;

      if (typeof g.playerRating === 'number' && g.playerRating > 0) {
        if (startingRating === null) startingRating = g.playerRating;
        currentRating = g.playerRating;
        if (highestRating === null || g.playerRating > highestRating) highestRating = g.playerRating;
        if (lowestRating === null || g.playerRating < lowestRating) lowestRating = g.playerRating;
      }
    }

    const totalGames = modeGames.length;
    const netRatingChange =
      startingRating !== null && currentRating !== null && modeGames.length >= 2
        ? currentRating - startingRating
        : null;

    return {
      mode,
      label: MODE_LABELS[mode],
      totalGames,
      wins,
      losses,
      draws,
      winRate: computePercentage(wins, totalGames),
      lossRate: computePercentage(losses, totalGames),
      drawRate: computePercentage(draws, totalGames),
      currentRating,
      startingRating,
      highestRating,
      lowestRating,
      netRatingChange,
      averageOpponentRating: computeAverageOpponentRating(modeGames),
      streaks: computeStreaks(modeGames),
    };
  });
}

function computeWhiteVsBlack(games: StoredChessGame[]): ColorPerformanceSummary[] {
  return (['white', 'black'] as const).map((color) => {
    const subset = games.filter((g) => g.playerColor === color);
    let wins = 0;
    let losses = 0;
    let draws = 0;
    for (const g of subset) {
      if (g.playerResult === 'win') wins += 1;
      else if (g.playerResult === 'loss') losses += 1;
      else draws += 1;
    }
    return {
      color,
      label: color === 'white' ? 'White' : 'Black',
      games: subset.length,
      wins,
      losses,
      draws,
      winRate: computePercentage(wins, subset.length),
      averageOpponentRating: computeAverageOpponentRating(subset),
    };
  });
}

function computeOpponentAnalysis(
  games: StoredChessGame[],
  rawThreshold: number,
): OpponentAnalysisResult {
  const threshold = Number.isFinite(rawThreshold) && rawThreshold >= 10 ? Math.round(rawThreshold) : 100;

  const stronger = { games: 0, wins: 0, losses: 0, draws: 0 };
  const similar = { games: 0, wins: 0, losses: 0, draws: 0 };
  const weaker = { games: 0, wins: 0, losses: 0, draws: 0 };

  let highestRatedDefeated: OpponentAnalysisResult['highestRatedDefeated'] = null;

  const diffBuckets: Array<{
    label: string;
    min: number;
    max: number;
    games: number;
    wins: number;
    losses: number;
    draws: number;
  }> = [
    { label: `<= -${threshold * 2}`, min: -Infinity, max: -threshold * 2, games: 0, wins: 0, losses: 0, draws: 0 },
    { label: `-${threshold * 2 - 1} to -${threshold}`, min: -threshold * 2 + 1, max: -threshold, games: 0, wins: 0, losses: 0, draws: 0 },
    { label: `-${threshold - 1} to -1`, min: -threshold + 1, max: -1, games: 0, wins: 0, losses: 0, draws: 0 },
    { label: `0 to +${threshold - 1}`, min: 0, max: threshold - 1, games: 0, wins: 0, losses: 0, draws: 0 },
    { label: `+${threshold} to +${threshold * 2 - 1}`, min: threshold, max: threshold * 2 - 1, games: 0, wins: 0, losses: 0, draws: 0 },
    { label: `>= +${threshold * 2}`, min: threshold * 2, max: Infinity, games: 0, wins: 0, losses: 0, draws: 0 },
  ];

  const ratingBrackets = new Map<string, { order: number; games: number; wins: number }>();
  let ratedGamesCount = 0;

  for (const g of games) {
    if (g.playerResult === 'win' && g.opponentRating > 0) {
      if (!highestRatedDefeated || g.opponentRating > highestRatedDefeated.opponentRating) {
        highestRatedDefeated = {
          opponentUsername: g.opponentUsername,
          opponentRating: g.opponentRating,
          timeClass: g.timeClass,
          endTime: g.endTime,
          url: g.url,
        };
      }
    }

    if (g.opponentRating > 0) {
      const floor = Math.floor(g.opponentRating / 200) * 200;
      const bracketLabel =
        floor < 600 ? '<600' : floor >= 2400 ? '2400+' : `${floor}-${floor + 199}`;
      const existing = ratingBrackets.get(bracketLabel) ?? { order: floor, games: 0, wins: 0 };
      existing.games += 1;
      if (g.playerResult === 'win') existing.wins += 1;
      ratingBrackets.set(bracketLabel, existing);
    }

    if (g.playerRating <= 0 || g.opponentRating <= 0) continue;
    ratedGamesCount += 1;

    // diff > 0 means opponent was higher rated than player
    const diff = g.opponentRating - g.playerRating;
    const targetTier = diff >= threshold ? stronger : diff <= -threshold ? weaker : similar;
    targetTier.games += 1;
    if (g.playerResult === 'win') targetTier.wins += 1;
    else if (g.playerResult === 'loss') targetTier.losses += 1;
    else targetTier.draws += 1;

    for (const bucket of diffBuckets) {
      if (diff >= bucket.min && diff <= bucket.max) {
        bucket.games += 1;
        if (g.playerResult === 'win') bucket.wins += 1;
        else if (g.playerResult === 'loss') bucket.losses += 1;
        else bucket.draws += 1;
        break;
      }
    }
  }

  const opponentRatingDistribution: OpponentRatingBucket[] = Array.from(ratingBrackets.entries())
    .sort((a, b) => a[1].order - b[1].order)
    .map(([bracket, stats]) => ({
      bracket,
      games: stats.games,
      wins: stats.wins,
      winRate: computePercentage(stats.wins, stats.games) ?? 0,
    }));

  return {
    threshold,
    ratedGamesCount,
    averageOpponentRating: computeAverageOpponentRating(games),
    tiers: [
      {
        key: 'stronger',
        label: 'Stronger Opponents',
        description: `Opponent rated ${threshold}+ points higher`,
        ...stronger,
        winRate: computePercentage(stronger.wins, stronger.games),
      },
      {
        key: 'similar',
        label: 'Similarly Rated',
        description: `Within ±${threshold - 1} rating points`,
        ...similar,
        winRate: computePercentage(similar.wins, similar.games),
      },
      {
        key: 'weaker',
        label: 'Weaker Opponents',
        description: `Opponent rated ${threshold}+ points lower`,
        ...weaker,
        winRate: computePercentage(weaker.wins, weaker.games),
      },
    ],
    highestRatedDefeated,
    ratingDiffDistribution: diffBuckets.map((b) => ({
      label: b.label,
      games: b.games,
      wins: b.wins,
      losses: b.losses,
      draws: b.draws,
      winRate: computePercentage(b.wins, b.games),
    })),
    opponentRatingDistribution,
  };
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}

function toLocalDateKey(tsSec: number): string {
  const d = new Date(tsSec * 1000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function computeMonthlyReports(
  chronologicalGames: StoredChessGame[],
  activeModeFilter: AnalyticsModeFilter,
): MonthlyPerformanceRow[] {
  const byMonth = new Map<string, StoredChessGame[]>();
  for (const g of chronologicalGames) {
    const d = new Date(g.endTime * 1000);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const list = byMonth.get(key) ?? [];
    list.push(g);
    byMonth.set(key, list);
  }

  const ascKeys = Array.from(byMonth.keys()).sort();
  const ascRows: MonthlyPerformanceRow[] = ascKeys.map((monthKey) => {
    const list = byMonth.get(monthKey)!;
    let wins = 0;
    let losses = 0;
    let draws = 0;
    const modeCounts = new Map<'rapid' | 'blitz' | 'bullet' | 'daily', number>();
    const dayCounts = new Map<string, number>();

    for (const g of list) {
      if (g.playerResult === 'win') wins += 1;
      else if (g.playerResult === 'loss') losses += 1;
      else draws += 1;

      if (
        g.timeClass === 'rapid' ||
        g.timeClass === 'blitz' ||
        g.timeClass === 'bullet' ||
        g.timeClass === 'daily'
      ) {
        modeCounts.set(g.timeClass, (modeCounts.get(g.timeClass) ?? 0) + 1);
      }

      const dayKey = toLocalDateKey(g.endTime);
      dayCounts.set(dayKey, (dayCounts.get(dayKey) ?? 0) + 1);
    }

    let primaryMode: 'rapid' | 'blitz' | 'bullet' | 'daily' | null = null;
    if (activeModeFilter !== 'all') {
      primaryMode = activeModeFilter;
    } else {
      let maxCount = 0;
      for (const [m, count] of modeCounts.entries()) {
        if (count > maxCount) {
          maxCount = count;
          primaryMode = m;
        }
      }
    }

    let startingRating: number | null = null;
    let endingRating: number | null = null;
    let highestRating: number | null = null;
    let ratedCount = 0;

    if (primaryMode) {
      for (const g of list) {
        if (g.timeClass === primaryMode && g.playerRating > 0) {
          ratedCount += 1;
          if (startingRating === null) startingRating = g.playerRating;
          endingRating = g.playerRating;
          if (highestRating === null || g.playerRating > highestRating) {
            highestRating = g.playerRating;
          }
        }
      }
    }

    let mostActiveDay: MonthlyPerformanceRow['mostActiveDay'] = null;
    for (const [dateKey, games] of dayCounts.entries()) {
      if (!mostActiveDay || games > mostActiveDay.games) {
        const [y, m, d] = dateKey.split('-').map(Number);
        const label = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
          new Date(y, m - 1, d),
        );
        mostActiveDay = { dateKey, label, games };
      }
    }

    return {
      monthKey,
      monthLabel: formatMonthLabel(monthKey),
      gamesPlayed: list.length,
      wins,
      losses,
      draws,
      winRate: computePercentage(wins, list.length),
      primaryRatingMode: primaryMode,
      primaryRatingModeLabel: primaryMode ? MODE_LABELS[primaryMode] : null,
      startingRating,
      endingRating,
      netRatingChange:
        startingRating !== null && endingRating !== null && ratedCount >= 2
          ? endingRating - startingRating
          : null,
      highestRating,
      mostActiveDay,
      vsPreviousMonth: {
        gamesDelta: null,
        winRateDelta: null,
      },
    };
  });

  for (let i = 1; i < ascRows.length; i++) {
    const prev = ascRows[i - 1];
    const curr = ascRows[i];
    curr.vsPreviousMonth = {
      gamesDelta: curr.gamesPlayed - prev.gamesPlayed,
      winRateDelta:
        curr.winRate !== null && prev.winRate !== null
          ? Number((curr.winRate - prev.winRate).toFixed(1))
          : null,
    };
  }

  return ascRows.reverse();
}

function computeDailyHeatmap(
  games: StoredChessGame[],
  nowMs: number,
  daysCount = 140,
): HeatmapDayCell[] {
  const byDay = new Map<string, { games: number; wins: number; losses: number; draws: number }>();
  for (const g of games) {
    const key = toLocalDateKey(g.endTime);
    const entry = byDay.get(key) ?? { games: 0, wins: 0, losses: 0, draws: 0 };
    entry.games += 1;
    if (g.playerResult === 'win') entry.wins += 1;
    else if (g.playerResult === 'loss') entry.losses += 1;
    else entry.draws += 1;
    byDay.set(key, entry);
  }

  const todayStart = startOfLocalDayMs(nowMs);
  let maxGames = 0;
  const cells: HeatmapDayCell[] = [];

  for (let offset = daysCount - 1; offset >= 0; offset--) {
    const dt = new Date(todayStart - offset * 86400000);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${day}`;
    const stats = byDay.get(dateKey) ?? { games: 0, wins: 0, losses: 0, draws: 0 };
    if (stats.games > maxGames) maxGames = stats.games;
    cells.push({
      dateKey,
      label: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(dt),
      games: stats.games,
      wins: stats.wins,
      losses: stats.losses,
      draws: stats.draws,
      level: 0,
    });
  }

  for (const cell of cells) {
    if (cell.games === 0 || maxGames === 0) {
      cell.level = 0;
    } else {
      const ratio = cell.games / maxGames;
      if (ratio <= 0.25) cell.level = 1;
      else if (ratio <= 0.5) cell.level = 2;
      else if (ratio <= 0.75) cell.level = 3;
      else cell.level = 4;
    }
  }

  return cells;
}

function computeGamesOverTime(chronologicalGames: StoredChessGame[]): GamesOverTimePoint[] {
  if (chronologicalGames.length === 0) return [];
  const firstMs = chronologicalGames[0].endTime * 1000;
  const lastMs = chronologicalGames[chronologicalGames.length - 1].endTime * 1000;
  const spanDays = (lastMs - firstMs) / 86400000;
  const groupByDay = spanDays <= 45;

  const map = new Map<string, GamesOverTimePoint>();
  for (const g of chronologicalGames) {
    const d = new Date(g.endTime * 1000);
    const key = groupByDay
      ? toLocalDateKey(g.endTime)
      : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = groupByDay
      ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d)
      : formatMonthLabel(key);
    const pt = map.get(key) ?? { key, label, games: 0, wins: 0, losses: 0, draws: 0 };
    pt.games += 1;
    if (g.playerResult === 'win') pt.wins += 1;
    else if (g.playerResult === 'loss') pt.losses += 1;
    else pt.draws += 1;
    map.set(key, pt);
  }
  return Array.from(map.values());
}

function computeRatingProgression(chronologicalGames: StoredChessGame[]): RatingProgressionPoint[] {
  const byDate = new Map<string, RatingProgressionPoint>();
  for (const g of chronologicalGames) {
    if (g.timeClass === 'other' || g.playerRating <= 0) continue;
    const d = new Date(g.endTime * 1000);
    const dateKey = toLocalDateKey(g.endTime);
    const label = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
    const pt = byDate.get(dateKey) ?? { label, timestamp: g.endTime * 1000 };
    pt[g.timeClass] = g.playerRating;
    pt.timestamp = g.endTime * 1000;
    byDate.set(dateKey, pt);
  }
  return Array.from(byDate.values()).sort((a, b) => a.timestamp - b.timestamp);
}

function computeTopOpenings(games: StoredChessGame[]): TopOpeningStat[] {
  const map = new Map<string, { games: number; wins: number }>();
  for (const g of games) {
    if (!g.eco) continue;
    const name = extractOpeningNameFromEcoUrl(g.eco);
    if (!name || name === 'Not available') continue;
    const entry = map.get(name) ?? { games: 0, wins: 0 };
    entry.games += 1;
    if (g.playerResult === 'win') entry.wins += 1;
    map.set(name, entry);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1].games - a[1].games)
    .slice(0, 6)
    .map(([name, s]) => ({
      name,
      games: s.games,
      wins: s.wins,
      winRate: computePercentage(s.wins, s.games),
    }));
}

export function computeFilteredAnalytics(
  allGames: StoredChessGame[],
  filters: AnalyticsFilterState,
  nowMs: number = Date.now(),
): ComputedAnalyticsResult {
  const filteredGames = filterGames(allGames, filters, nowMs);
  let wins = 0;
  let losses = 0;
  let draws = 0;

  for (const g of filteredGames) {
    if (g.playerResult === 'win') wins += 1;
    else if (g.playerResult === 'loss') losses += 1;
    else draws += 1;
  }

  const totalGames = filteredGames.length;
  const winRate = computePercentage(wins, totalGames);
  const lossRate = computePercentage(losses, totalGames);
  const drawRate = computePercentage(draws, totalGames);
  const streaks = computeStreaks(filteredGames);

  let spanDays = 0;
  let avgPerDay = 0;
  let avgPerWeek = 0;
  let avgPerMonth = 0;
  if (totalGames > 0) {
    const firstDayStart = startOfLocalDayMs(filteredGames[0].endTime * 1000);
    const lastDayStart = startOfLocalDayMs(filteredGames[filteredGames.length - 1].endTime * 1000);
    spanDays = Math.max(1, Math.round((lastDayStart - firstDayStart) / 86400000) + 1);
    avgPerDay = Number((totalGames / spanDays).toFixed(1));
    avgPerWeek = Number((totalGames / Math.max(1, spanDays / 7)).toFixed(1));
    avgPerMonth = Number((totalGames / Math.max(1, spanDays / 30.4375)).toFixed(1));
  }

  const distributionChart =
    totalGames > 0
      ? [
          { name: 'Wins' as const, value: wins, percentage: winRate ?? 0, color: '#10B981' },
          { name: 'Draws' as const, value: draws, percentage: drawRate ?? 0, color: '#64748B' },
          { name: 'Losses' as const, value: losses, percentage: lossRate ?? 0, color: '#EF4444' },
        ]
      : [];

  return {
    filteredGames,
    totalGames,
    wins,
    losses,
    draws,
    winRate,
    lossRate,
    drawRate,
    averageOpponentRating: computeAverageOpponentRating(filteredGames),
    streaks,
    frequency: { spanDays, avgPerDay, avgPerWeek, avgPerMonth },
    distributionChart,
    byMode: computeModeSummaries(filteredGames),
    whiteVsBlack: computeWhiteVsBlack(filteredGames),
    opponentAnalysis: computeOpponentAnalysis(filteredGames, filters.opponentThreshold),
    monthlyReports: computeMonthlyReports(filteredGames, filters.mode),
    heatmapDays: computeDailyHeatmap(filteredGames, nowMs),
    gamesOverTime: computeGamesOverTime(filteredGames),
    ratingProgression: computeRatingProgression(filteredGames),
    topOpenings: computeTopOpenings(filteredGames),
  };
}

export function buildCachedAnalyticsSummary(
  uid: string,
  chessUsername: string,
  allGames: StoredChessGame[],
  nowMs: number = Date.now(),
): CachedAnalyticsSummary {
  const sorted = [...allGames].sort((a, b) => a.endTime - b.endTime);
  const streaks = computeStreaks(sorted);
  const byMode = computeModeSummaries(sorted);
  const findMode = (m: 'rapid' | 'blitz' | 'bullet' | 'daily') => byMode.find((x) => x.mode === m)!;

  return {
    uid,
    chessUsername: chessUsername.toLowerCase(),
    totalImportedGames: sorted.length,
    ...(sorted.length > 0 ? { lastGameEndTime: sorted[sorted.length - 1].endTime } : {}),
    rapidGames: findMode('rapid').totalGames,
    rapidWins: findMode('rapid').wins,
    blitzGames: findMode('blitz').totalGames,
    blitzWins: findMode('blitz').wins,
    bulletGames: findMode('bullet').totalGames,
    bulletWins: findMode('bullet').wins,
    dailyGames: findMode('daily').totalGames,
    dailyWins: findMode('daily').wins,
    currentStreakType: streaks.currentType,
    currentStreakCount: streaks.currentCount,
    longestWinStreak: streaks.longestWinStreak,
    longestLossStreak: streaks.longestLossStreak,
    computedAt: nowMs,
  };
}

import type {
  ChessComFormatStat,
  ChessComStats,
  CountryInfo,
  FormatSummary,
  GameFormatKey,
  PerformanceOverviewData,
} from '../types/chess';

export const SUPPORTED_FORMATS: Array<{ key: GameFormatKey; label: string }> = [
  { key: 'chess_rapid', label: 'Rapid' },
  { key: 'chess_blitz', label: 'Blitz' },
  { key: 'chess_bullet', label: 'Bullet' },
  { key: 'chess_daily', label: 'Daily' },
];

export interface UsernameValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export function validateChessUsername(raw: string): UsernameValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      error: 'Please enter a Chess.com username.',
    };
  }
  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed.toLowerCase(),
      error: 'Chess.com usernames cannot contain spaces.',
    };
  }
  if (trimmed.length < 2 || trimmed.length > 30) {
    return {
      valid: false,
      normalized: trimmed.toLowerCase(),
      error: 'Username must be between 2 and 30 characters.',
    };
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed.toLowerCase(),
      error: 'Only letters, numbers, underscores (_), and hyphens (-) are allowed.',
    };
  }
  return {
    valid: true,
    normalized: trimmed.toLowerCase(),
  };
}

export function computePercentage(part: number, total: number): number | null {
  if (total <= 0 || part < 0) {
    return null;
  }
  return Number(((part / total) * 100).toFixed(1));
}

export function extractFormatSummary(
  key: GameFormatKey,
  label: string,
  stat?: ChessComFormatStat,
): FormatSummary {
  const currentRating =
    typeof stat?.last?.rating === 'number' && Number.isFinite(stat.last.rating)
      ? stat.last.rating
      : null;

  const highestRating =
    typeof stat?.best?.rating === 'number' && Number.isFinite(stat.best.rating)
      ? stat.best.rating
      : null;

  const wins = typeof stat?.record?.win === 'number' && stat.record.win >= 0 ? stat.record.win : 0;
  const losses =
    typeof stat?.record?.loss === 'number' && stat.record.loss >= 0 ? stat.record.loss : 0;
  const draws =
    typeof stat?.record?.draw === 'number' && stat.record.draw >= 0 ? stat.record.draw : 0;

  const totalGames = wins + losses + draws;
  const hasData = currentRating !== null || highestRating !== null || totalGames > 0;

  return {
    key,
    label,
    currentRating,
    highestRating,
    wins,
    losses,
    draws,
    totalGames,
    winRate: computePercentage(wins, totalGames),
    lossRate: computePercentage(losses, totalGames),
    drawRate: computePercentage(draws, totalGames),
    hasData,
  };
}

export function computePerformanceOverview(stats: ChessComStats | undefined): PerformanceOverviewData {
  const safeStats = stats ?? {};
  const formats = SUPPORTED_FORMATS.map(({ key, label }) =>
    extractFormatSummary(key, label, safeStats[key]),
  );

  let totalWins = 0;
  let totalLosses = 0;
  let totalDraws = 0;
  let highestCurrentFormat: { label: string; rating: number } | null = null;
  let mostPlayedFormat: { label: string; games: number } | null = null;

  for (const fmt of formats) {
    totalWins += fmt.wins;
    totalLosses += fmt.losses;
    totalDraws += fmt.draws;

    if (
      fmt.currentRating !== null &&
      (highestCurrentFormat === null || fmt.currentRating > highestCurrentFormat.rating)
    ) {
      highestCurrentFormat = { label: fmt.label, rating: fmt.currentRating };
    }

    if (
      fmt.totalGames > 0 &&
      (mostPlayedFormat === null || fmt.totalGames > mostPlayedFormat.games)
    ) {
      mostPlayedFormat = { label: fmt.label, games: fmt.totalGames };
    }
  }

  const totalGames = totalWins + totalLosses + totalDraws;
  const overallWinRate = computePercentage(totalWins, totalGames);
  const overallLossRate = computePercentage(totalLosses, totalGames);
  const overallDrawRate = computePercentage(totalDraws, totalGames);

  const distributionChart =
    totalGames > 0
      ? [
          {
            name: 'Wins' as const,
            value: totalWins,
            percentage: overallWinRate ?? 0,
            color: '#10B981',
          },
          {
            name: 'Draws' as const,
            value: totalDraws,
            percentage: overallDrawRate ?? 0,
            color: '#64748B',
          },
          {
            name: 'Losses' as const,
            value: totalLosses,
            percentage: overallLossRate ?? 0,
            color: '#EF4444',
          },
        ]
      : [];

  const ratingComparisonChart = formats.map((fmt) => ({
    format: fmt.label,
    current: fmt.currentRating,
    highest: fmt.highestRating,
  }));

  return {
    totalGames,
    totalWins,
    totalLosses,
    totalDraws,
    overallWinRate,
    overallLossRate,
    overallDrawRate,
    highestCurrentFormat,
    mostPlayedFormat,
    formats,
    distributionChart,
    ratingComparisonChart,
  };
}

export function formatUnixDate(unixSeconds?: number): string {
  if (typeof unixSeconds !== 'number' || !Number.isFinite(unixSeconds) || unixSeconds <= 0) {
    return 'Not available';
  }
  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(unixSeconds * 1000));
  } catch {
    return 'Not available';
  }
}

export function formatLastOnline(unixSeconds?: number, nowMs: number = Date.now()): string {
  if (typeof unixSeconds !== 'number' || !Number.isFinite(unixSeconds) || unixSeconds <= 0) {
    return 'Not available';
  }
  const diffSeconds = Math.max(0, Math.floor(nowMs / 1000 - unixSeconds));
  if (diffSeconds < 60) {
    return 'Just now';
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays}d ago`;
  }
  return formatUnixDate(unixSeconds);
}

export function formatCountryDisplay(country?: CountryInfo | null, countryUrl?: string): string {
  if (country?.name && country.code) {
    return `${country.name} (${country.code})`;
  }
  if (country?.name) {
    return country.name;
  }
  if (country?.code) {
    return country.code;
  }
  if (countryUrl) {
    const match = countryUrl.match(/\/country\/([A-Za-z0-9-]+)$/i);
    if (match) {
      return match[1].toUpperCase();
    }
  }
  return 'Not available';
}

export function formatArchiveMonthLabel(archiveUrl?: string): string {
  if (!archiveUrl) {
    return 'Not available';
  }
  const match = archiveUrl.match(/\/games\/(\d{4})\/(\d{2})$/);
  if (!match) {
    return 'Not available';
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) {
    return 'Not available';
  }
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
  }).format(new Date(Date.UTC(year, monthIndex, 1)));
}

export function formatNumber(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 'Not available';
  }
  return new Intl.NumberFormat('en-US').format(value);
}

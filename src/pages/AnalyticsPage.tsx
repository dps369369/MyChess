import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Calendar,
  ExternalLink,
  Filter,
  Flame,
  Info,
  Loader2,
  RefreshCw,
  Swords,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppContext } from '../context/AppContext';
import { buildRankingProgressionSeries, type LeaderboardMode } from '../services/rankingService';
import {
  DEFAULT_OPPONENT_RATING_THRESHOLD,
  type AnalyticsColorFilter,
  type AnalyticsDateRangePreset,
  type AnalyticsModeFilter,
} from '../types/chess';
import { computeFilteredAnalytics } from '../utils/analyticsEngine';
import { formatNumber, formatUnixDate } from '../utils/chessStats';

const DATE_PRESETS: Array<{ value: AnalyticsDateRangePreset; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
  { value: 'this_month', label: 'This Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'all_time', label: 'All Time' },
  { value: 'custom', label: 'Custom Range' },
];

const HEATMAP_LEVEL_CLASSES = [
  'bg-slate-100 dark:bg-[#1B212B]',
  'bg-emerald-200 dark:bg-emerald-950/80',
  'bg-emerald-400 dark:bg-emerald-700',
  'bg-emerald-500 dark:bg-emerald-500',
  'bg-emerald-600 dark:bg-emerald-400',
] as const;

export function AnalyticsPage() {
  const {
    theme,
    connectedUsername,
    accountData,
    performance,
    preferences,
    allGames,
    loadingAllGames,
    totalImportedGames,
    loadFullGamesForAnalytics,
    rankingSnapshots,
    startGameSync,
    syncStatus,
    setActiveRoute,
  } = useAppContext();

  const [modeFilter, setModeFilter] = useState<AnalyticsModeFilter>(
    preferences?.defaultAnalyticsMode ?? 'all',
  );
  const [colorFilter, setColorFilter] = useState<AnalyticsColorFilter>('both');
  const [dateRange, setDateRange] = useState<AnalyticsDateRangePreset>(
    preferences?.defaultDateRange ?? 'all_time',
  );
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [opponentThreshold, setOpponentThreshold] = useState<number>(
    preferences?.opponentRatingThreshold ?? DEFAULT_OPPONENT_RATING_THRESHOLD,
  );
  const [rankingChartMode, setRankingChartMode] = useState<LeaderboardMode>('rapid');

  useEffect(() => {
    if (connectedUsername) {
      void loadFullGamesForAnalytics();
    }
  }, [connectedUsername, loadFullGamesForAnalytics]);

  const analytics = useMemo(
    () =>
      computeFilteredAnalytics(allGames, {
        mode: modeFilter,
        color: colorFilter,
        dateRange,
        customStartDate,
        customEndDate,
        opponentThreshold,
      }),
    [allGames, colorFilter, customEndDate, customStartDate, dateRange, modeFilter, opponentThreshold],
  );

  const rankingSeries = useMemo(
    () =>
      connectedUsername
        ? buildRankingProgressionSeries(rankingSnapshots, connectedUsername, rankingChartMode)
        : [],
    [connectedUsername, rankingChartMode, rankingSnapshots],
  );

  const monthlyChartData = useMemo(
    () => [...analytics.monthlyReports].slice(0, 12).reverse(),
    [analytics.monthlyReports],
  );

  // Organize 140-day heatmap into 20 columns x 7 rows
  const heatmapWeeks = useMemo(() => {
    const weeks: Array<typeof analytics.heatmapDays> = [];
    for (let i = 0; i < analytics.heatmapDays.length; i += 7) {
      weeks.push(analytics.heatmapDays.slice(i, i + 7));
    }
    return weeks;
  }, [analytics.heatmapDays]);

  const chartColors = {
    grid: theme === 'dark' ? '#1E242E' : '#E2E8F0',
    text: theme === 'dark' ? '#8B949E' : '#64748B',
    tooltipBg: theme === 'dark' ? '#13171D' : '#FFFFFF',
    tooltipBorder: theme === 'dark' ? '#2A313D' : '#E2E8F0',
  };

  if (!connectedUsername) {
    return (
      <div className="max-w-xl rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F3F5F7]">
          Connect a Chess.com Account First
        </h2>
        <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
          Connect your Chess.com username and synchronize your archive games to unlock deep
          statistics, rating progression charts, opponent breakdowns, and monthly reports.
        </p>
        <button
          type="button"
          onClick={() => setActiveRoute('dashboard')}
          className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  const lifetimeTotal = performance?.totalGames ?? 0;

  return (
    <div className="space-y-6">
      {/* Header + Lifetime vs Imported Clarity Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-[#F3F5F7]">
            Advanced Statistics & Analytics
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-[#8B949E]">
            Computed strictly from{' '}
            <span className="font-mono-tabular font-semibold text-slate-900 dark:text-[#F3F5F7]">
              {formatNumber(allGames.length)}
            </span>{' '}
            imported Firestore games for {connectedUsername}
            {lifetimeTotal > 0 && (
              <>
                {' '}
                (Chess.com lifetime profile total:{' '}
                <span className="font-mono-tabular">{formatNumber(lifetimeTotal)}</span>)
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadFullGamesForAnalytics(true)}
            disabled={loadingAllGames}
            className="h-10 px-3.5 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-white dark:bg-[#13171D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingAllGames ? 'animate-spin text-emerald-500' : ''}`}
              aria-hidden="true"
            />
            <span>{loadingAllGames ? 'Loading Archive...' : 'Reload Firestore Stats'}</span>
          </button>

          <button
            type="button"
            onClick={() => void startGameSync()}
            disabled={syncStatus?.status === 'syncing'}
            className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{syncStatus?.status === 'syncing' ? 'Syncing Chess.com...' : 'Sync New Games'}</span>
          </button>
        </div>
      </div>

      {totalImportedGames > 0 && lifetimeTotal > totalImportedGames && (
        <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-[#9CA3AF]">
          <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Detailed filters, streaks, opponent analysis, and monthly reports analyze your{' '}
            <strong className="text-slate-900 dark:text-[#F3F5F7]">
              {formatNumber(totalImportedGames)} imported Firestore games
            </strong>
            . Your Chess.com profile shows{' '}
            <strong className="text-slate-900 dark:text-[#F3F5F7]">
              {formatNumber(lifetimeTotal)} lifetime games
            </strong>
            ; run Sync New Games on Dashboard to finish importing older monthly archives if needed.
          </span>
        </div>
      )}

      {/* Global Analytics Filter Bar */}
      <section
        aria-label="Global analytics filters"
        className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#8B949E]">
            <Filter className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
            <span>Global Filters</span>
          </div>
          <span className="text-xs font-mono-tabular text-slate-500 dark:text-[#8B949E]">
            Matching games: {formatNumber(analytics.totalGames)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Game Mode */}
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-1.5">
              Game Mode
            </p>
            <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-50 dark:bg-[#0B0E11] border border-slate-200 dark:border-[#252B36]">
              {(['all', 'rapid', 'blitz', 'bullet', 'daily'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                    modeFilter === m
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                  }`}
                >
                  {m === 'all' ? 'All Modes' : m}
                </button>
              ))}
            </div>
          </div>

          {/* Piece Color */}
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-1.5">
              Piece Color
            </p>
            <div className="inline-flex w-full gap-1 p-1 rounded-lg bg-slate-50 dark:bg-[#0B0E11] border border-slate-200 dark:border-[#252B36]">
              {(['both', 'white', 'black'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColorFilter(c)}
                  className={`flex-1 px-2.5 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                    colorFilter === c
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div>
            <label
              htmlFor="analytics-date-range"
              className="block text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-1.5"
            >
              Date Range
            </label>
            <select
              id="analytics-date-range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as AnalyticsDateRangePreset)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-sm text-slate-900 dark:text-[#F3F5F7] cursor-pointer"
            >
              {DATE_PRESETS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Opponent Rating Gap Threshold */}
          <div>
            <label
              htmlFor="analytics-threshold"
              className="block text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-1.5"
            >
              Opponent Tier Threshold (± Elo)
            </label>
            <select
              id="analytics-threshold"
              value={opponentThreshold}
              onChange={(e) => setOpponentThreshold(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-sm text-slate-900 dark:text-[#F3F5F7] cursor-pointer"
            >
              <option value={50}>±50 rating points</option>
              <option value={100}>±100 rating points (Standard)</option>
              <option value={150}>±150 rating points</option>
              <option value={200}>±200 rating points</option>
            </select>
          </div>
        </div>

        {dateRange === 'custom' && (
          <div className="pt-3 border-t border-slate-100 dark:border-[#1E242E] flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="custom-start-date"
                className="text-xs text-slate-500 dark:text-[#8B949E]"
              >
                From
              </label>
              <input
                id="custom-start-date"
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-xs text-slate-900 dark:text-[#F3F5F7]"
              />
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor="custom-end-date"
                className="text-xs text-slate-500 dark:text-[#8B949E]"
              >
                To
              </label>
              <input
                id="custom-end-date"
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-xs text-slate-900 dark:text-[#F3F5F7]"
              />
            </div>
          </div>
        )}
      </section>

      {loadingAllGames && allGames.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-12 flex items-center justify-center gap-2.5 text-sm text-slate-500 dark:text-[#8B949E]">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-500" aria-hidden="true" />
          <span>Loading your imported Firestore archive for analytics...</span>
        </div>
      ) : allGames.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900 dark:text-[#F3F5F7]">
            No imported games found in Firestore yet
          </p>
          <p className="text-xs text-slate-500 dark:text-[#8B949E] max-w-md mx-auto">
            Click Sync New Games above (or on your Dashboard) to download your Chess.com archives
            before running multi-mode filters and opponent analytics.
          </p>
        </div>
      ) : (
        <>
          {/* Summary KPI Grid */}
          <section aria-label="Filtered summary metrics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
              <p className="text-xs text-slate-500 dark:text-[#8B949E]">Total Games</p>
              <p className="mt-1.5 text-2xl font-semibold font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
                {formatNumber(analytics.totalGames)}
              </p>
              <p className="mt-1 text-[11px] font-mono-tabular text-slate-500 dark:text-[#8B949E]">
                Avg {analytics.frequency.avgPerDay}/day
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
              <p className="text-xs text-slate-500 dark:text-[#8B949E]">Wins</p>
              <p className="mt-1.5 text-2xl font-semibold font-mono-tabular text-emerald-600 dark:text-emerald-400">
                {formatNumber(analytics.wins)}
              </p>
              <p className="mt-1 text-[11px] font-mono-tabular text-slate-500 dark:text-[#8B949E]">
                {analytics.winRate !== null ? `${analytics.winRate}% win rate` : '—'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
              <p className="text-xs text-slate-500 dark:text-[#8B949E]">Losses</p>
              <p className="mt-1.5 text-2xl font-semibold font-mono-tabular text-rose-600 dark:text-rose-400">
                {formatNumber(analytics.losses)}
              </p>
              <p className="mt-1 text-[11px] font-mono-tabular text-slate-500 dark:text-[#8B949E]">
                {analytics.lossRate !== null ? `${analytics.lossRate}% loss rate` : '—'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
              <p className="text-xs text-slate-500 dark:text-[#8B949E]">Draws</p>
              <p className="mt-1.5 text-2xl font-semibold font-mono-tabular text-slate-700 dark:text-[#D1D5DB]">
                {formatNumber(analytics.draws)}
              </p>
              <p className="mt-1 text-[11px] font-mono-tabular text-slate-500 dark:text-[#8B949E]">
                {analytics.drawRate !== null ? `${analytics.drawRate}% draw rate` : '—'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
              <p className="text-xs text-slate-500 dark:text-[#8B949E]">Avg Opponent</p>
              <p className="mt-1.5 text-2xl font-semibold font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
                {analytics.averageOpponentRating !== null
                  ? formatNumber(analytics.averageOpponentRating)
                  : '—'}
              </p>
              <p className="mt-1 text-[11px] font-mono-tabular text-slate-500 dark:text-[#8B949E]">
                {analytics.frequency.avgPerWeek}/wk · {analytics.frequency.avgPerMonth}/mo
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
              <p className="text-xs text-slate-500 dark:text-[#8B949E]">Streaks</p>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <Flame
                  className={`w-4 h-4 shrink-0 ${
                    analytics.streaks.currentType === 'win'
                      ? 'text-emerald-500'
                      : analytics.streaks.currentType === 'loss'
                        ? 'text-rose-500'
                        : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-xl font-semibold font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
                  {analytics.streaks.currentType === 'none'
                    ? '0'
                    : `${analytics.streaks.currentCount}${analytics.streaks.currentType[0].toUpperCase()}`}
                </span>
              </div>
              <p className="mt-1 text-[11px] font-mono-tabular text-slate-500 dark:text-[#8B949E]">
                Best {analytics.streaks.longestWinStreak}W · Worst {analytics.streaks.longestLossStreak}L
              </p>
            </div>
          </section>

          {/* Per-Mode Statistics Cards (never combining ratings across modes) */}
          <section aria-labelledby="per-mode-analytics-heading" className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3
                id="per-mode-analytics-heading"
                className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7]"
              >
                Per-Mode Statistics (Filtered Imported Window)
              </h3>
              <span className="text-xs text-slate-500 dark:text-[#8B949E]">
                Ratings are tracked independently per format
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {analytics.byMode.map((m) => {
                const liveKey = `chess_${m.mode}` as const;
                const liveCurrent = accountData?.stats[liveKey]?.last?.rating ?? null;
                return (
                  <article
                    key={m.mode}
                    className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                        {m.label}
                      </h4>
                      {m.netRatingChange !== null && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-mono-tabular font-semibold ${
                            m.netRatingChange > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : m.netRatingChange < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-500'
                          }`}
                        >
                          {m.netRatingChange > 0 ? (
                            <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : m.netRatingChange < 0 ? (
                            <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : null}
                          {m.netRatingChange > 0 ? `+${m.netRatingChange}` : m.netRatingChange}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-slate-500 dark:text-[#8B949E]">Latest / Peak</p>
                        <p className="mt-0.5 font-mono-tabular font-semibold text-slate-900 dark:text-[#F3F5F7]">
                          {m.currentRating ?? liveCurrent ?? '—'} / {m.highestRating ?? '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-[#8B949E]">Low / Avg Opp</p>
                        <p className="mt-0.5 font-mono-tabular font-semibold text-slate-900 dark:text-[#F3F5F7]">
                          {m.lowestRating ?? '—'} / {m.averageOpponentRating ?? '—'}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 dark:border-[#1E242E] flex items-center justify-between text-xs">
                      <span className="font-mono-tabular text-slate-700 dark:text-[#D1D5DB]">
                        {formatNumber(m.totalGames)} games ({m.wins}W-{m.losses}L-{m.draws}D)
                      </span>
                      <span className="font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
                        {m.winRate !== null ? `${m.winRate}%` : '—'}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Charts Grid Row 1: Rating Progression + W/L/D Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                  Rating Progression
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                  Daily closing rating per format across filtered games
                </p>
              </div>
              {analytics.ratingProgression.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analytics.ratingProgression}>
                      <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartColors.text }} />
                      <YAxis
                        domain={['auto', 'auto']}
                        tick={{ fontSize: 11, fill: chartColors.text }}
                        width={45}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: chartColors.tooltipBg,
                          borderColor: chartColors.tooltipBorder,
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line
                        type="monotone"
                        dataKey="rapid"
                        name="Rapid"
                        stroke="#10B981"
                        strokeWidth={2}
                        dot={false}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="blitz"
                        name="Blitz"
                        stroke="#F59E0B"
                        strokeWidth={2}
                        dot={false}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="bullet"
                        name="Bullet"
                        stroke="#38BDF8"
                        strokeWidth={2}
                        dot={false}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="daily"
                        name="Daily"
                        stroke="#A855F7"
                        strokeWidth={2}
                        dot={false}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-slate-500 dark:text-[#8B949E]">
                  No rated games available in the current filter window.
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                  Win / Loss / Draw Split
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                  Result distribution across {formatNumber(analytics.totalGames)} games
                </p>
              </div>
              {analytics.distributionChart.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.distributionChart}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {analytics.distributionChart.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name) => [
                          `${formatNumber(Number(val ?? 0))} games`,
                          String(name ?? ''),
                        ]}
                        contentStyle={{
                          backgroundColor: chartColors.tooltipBg,
                          borderColor: chartColors.tooltipBorder,
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-slate-500 dark:text-[#8B949E]">
                  No games match the active filters.
                </div>
              )}
            </section>
          </div>

          {/* Daily Activity Heatmap (140 days / 20 weeks) */}
          <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7] inline-flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                  <span>Daily Chess Activity Heatmap (Last 20 Weeks)</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                  Hover any square to inspect date volume and W-L-D record
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-[#8B949E]">
                <span>Less</span>
                {HEATMAP_LEVEL_CLASSES.map((cls, idx) => (
                  <span key={idx} className={`w-3 h-3 rounded-xs ${cls}`} />
                ))}
                <span>More</span>
              </div>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="inline-flex gap-1.5 min-w-max">
                {heatmapWeeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                    {week.map((cell) => (
                      <div
                        key={cell.dateKey}
                        title={`${cell.label}: ${cell.games} games (${cell.wins}W-${cell.losses}L-${cell.draws}D)`}
                        className={`w-3.5 h-3.5 rounded-xs transition-colors ${HEATMAP_LEVEL_CLASSES[cell.level]}`}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Charts Grid Row 2: Monthly Comparison + Games Over Time */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                  Monthly Performance Comparison
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                  Wins, draws, and losses across up to 12 most recent months
                </p>
              </div>
              {monthlyChartData.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyChartData}>
                      <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: chartColors.text }} />
                      <YAxis tick={{ fontSize: 11, fill: chartColors.text }} width={38} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: chartColors.tooltipBg,
                          borderColor: chartColors.tooltipBorder,
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="wins" name="Wins" stackId="a" fill="#10B981" />
                      <Bar dataKey="draws" name="Draws" stackId="a" fill="#64748B" />
                      <Bar dataKey="losses" name="Losses" stackId="a" fill="#EF4444" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-slate-500 dark:text-[#8B949E]">
                  Not enough monthly data yet.
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                  Games Played Over Time
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                  Total game volume per period in filtered window
                </p>
              </div>
              {analytics.gamesOverTime.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.gamesOverTime}>
                      <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartColors.text }} />
                      <YAxis tick={{ fontSize: 11, fill: chartColors.text }} width={38} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: chartColors.tooltipBg,
                          borderColor: chartColors.tooltipBorder,
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="games"
                        name="Games"
                        stroke="#10B981"
                        fill="#10B981"
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-slate-500 dark:text-[#8B949E]">
                  No timeline data available.
                </div>
              )}
            </section>
          </div>

          {/* Charts Grid Row 3: White vs Black + Opponent Rating Distribution + Verified Ranking History */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* White vs Black */}
            <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                  White vs Black Performance
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                  Win rate and volume split by piece color
                </p>
              </div>
              <div className="space-y-3">
                {analytics.whiteVsBlack.map((c) => (
                  <div
                    key={c.color}
                    className="rounded-lg border border-slate-200 dark:border-[#252B36] bg-slate-50 dark:bg-[#0B0E11] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-3.5 h-3.5 rounded-xs border ${
                            c.color === 'white'
                              ? 'bg-white border-slate-300'
                              : 'bg-slate-800 border-slate-600'
                          }`}
                        />
                        <span className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                          Playing {c.label}
                        </span>
                      </div>
                      <span className="text-sm font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
                        {c.winRate !== null ? `${c.winRate}%` : '—'}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs font-mono-tabular text-slate-500 dark:text-[#8B949E]">
                      <span>
                        {formatNumber(c.games)} games ({c.wins}W-{c.losses}L-{c.draws}D)
                      </span>
                      <span>Avg Opp: {c.averageOpponentRating ?? '—'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Opponent Rating Distribution */}
            <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                  Opponent Rating Distribution
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                  Games played grouped by 200-Elo opponent rating bracket
                </p>
              </div>
              {analytics.opponentAnalysis.opponentRatingDistribution.length > 0 ? (
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.opponentAnalysis.opponentRatingDistribution}>
                      <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="bracket" tick={{ fontSize: 10, fill: chartColors.text }} />
                      <YAxis tick={{ fontSize: 11, fill: chartColors.text }} width={34} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: chartColors.tooltipBg,
                          borderColor: chartColors.tooltipBorder,
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="games" name="Games" fill="#10B981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-52 flex items-center justify-center text-xs text-slate-500 dark:text-[#8B949E]">
                  No opponent rating data available.
                </div>
              )}
            </section>

            {/* Verified Ranking Progression */}
            <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                    Verified Ranking Trend
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                    Recorded verified leaderboard snapshots
                  </p>
                </div>
                <select
                  aria-label="Select ranking mode"
                  value={rankingChartMode}
                  onChange={(e) => setRankingChartMode(e.target.value as LeaderboardMode)}
                  className="h-8 px-2 rounded-md border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-xs text-slate-900 dark:text-[#F3F5F7]"
                >
                  <option value="rapid">Rapid</option>
                  <option value="blitz">Blitz</option>
                  <option value="bullet">Bullet</option>
                  <option value="daily">Daily</option>
                </select>
              </div>
              {rankingSeries.length > 0 ? (
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={rankingSeries}>
                      <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: chartColors.text }} />
                      <YAxis
                        reversed
                        tick={{ fontSize: 11, fill: chartColors.text }}
                        width={46}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: chartColors.tooltipBg,
                          borderColor: chartColors.tooltipBorder,
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="countryRank"
                        name="National Rank"
                        stroke="#10B981"
                        strokeWidth={2}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="globalRank"
                        name="Global Rank"
                        stroke="#38BDF8"
                        strokeWidth={2}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-52 flex flex-col items-center justify-center text-center px-3 gap-2">
                  <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                    No verified {rankingChartMode} ranking snapshots saved yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('rankings')}
                    className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Open Ranking Center
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* Opponent Analysis Section */}
          <section
            aria-labelledby="opponent-analysis-heading"
            className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3
                  id="opponent-analysis-heading"
                  className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7] inline-flex items-center gap-2"
                >
                  <Swords className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                  <span>Opponent Analysis (Threshold: ±{analytics.opponentAnalysis.threshold} Elo)</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                  Performance grouped by opponent rating relative to yours at game time
                </p>
              </div>

              {analytics.opponentAnalysis.highestRatedDefeated && (
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/8 px-3.5 py-2 flex items-center gap-2.5 text-xs">
                  <Award className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                  <div>
                    <span className="text-slate-500 dark:text-[#8B949E]">Best Win: </span>
                    <strong className="text-slate-900 dark:text-[#F3F5F7]">
                      {analytics.opponentAnalysis.highestRatedDefeated.opponentUsername}
                    </strong>{' '}
                    <span className="font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
                      ({analytics.opponentAnalysis.highestRatedDefeated.opponentRating})
                    </span>
                    <span className="text-slate-500 dark:text-[#8B949E] capitalize">
                      {' '}
                      · {analytics.opponentAnalysis.highestRatedDefeated.timeClass}
                    </span>
                  </div>
                  {analytics.opponentAnalysis.highestRatedDefeated.url.startsWith('http') && (
                    <a
                      href={analytics.opponentAnalysis.highestRatedDefeated.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open best victory on Chess.com"
                      className="text-emerald-600 dark:text-emerald-400 hover:opacity-80"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {analytics.opponentAnalysis.tiers.map((tier) => (
                <div
                  key={tier.key}
                  className="rounded-lg border border-slate-200 dark:border-[#252B36] bg-slate-50 dark:bg-[#0B0E11] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                      {tier.label}
                    </h4>
                    <span className="text-sm font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
                      {tier.winRate !== null ? `${tier.winRate}%` : '—'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-[#8B949E]">
                    {tier.description}
                  </p>
                  <p className="text-xs font-mono-tabular text-slate-700 dark:text-[#D1D5DB]">
                    {formatNumber(tier.games)} games · {tier.wins}W-{tier.losses}L-{tier.draws}D
                  </p>
                </div>
              ))}
            </div>

            {analytics.opponentAnalysis.ratingDiffDistribution.some((b) => b.games > 0) && (
              <div className="pt-2">
                <p className="text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-3">
                  Rating Difference Distribution (Opponent Rating − Your Rating)
                </p>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.opponentAnalysis.ratingDiffDistribution}>
                      <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartColors.text }} />
                      <YAxis tick={{ fontSize: 11, fill: chartColors.text }} width={36} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: chartColors.tooltipBg,
                          borderColor: chartColors.tooltipBorder,
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="wins" name="Wins" stackId="diff" fill="#10B981" />
                      <Bar dataKey="draws" name="Draws" stackId="diff" fill="#64748B" />
                      <Bar dataKey="losses" name="Losses" stackId="diff" fill="#EF4444" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </section>

          {/* Monthly Performance Reports Table */}
          <section
            aria-labelledby="monthly-reports-heading"
            className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#252B36] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3
                  id="monthly-reports-heading"
                  className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]"
                >
                  Monthly Performance Reports
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                  Start/end/highest ratings shown for each month&apos;s active primary mode (or
                  selected mode filter)
                </p>
              </div>
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-[#8B949E]">
                {analytics.monthlyReports.length} months
              </span>
            </div>

            {analytics.monthlyReports.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#252B36] text-xs font-medium text-slate-500 dark:text-[#8B949E]">
                      <th className="py-3 px-5">Month</th>
                      <th className="py-3 px-4 text-right">Games</th>
                      <th className="py-3 px-4">W-L-D</th>
                      <th className="py-3 px-4 text-right">Win %</th>
                      <th className="py-3 px-4">Primary Mode</th>
                      <th className="py-3 px-4 text-right">Start → End (Net)</th>
                      <th className="py-3 px-4 text-right">Peak</th>
                      <th className="py-3 px-4">Most Active Day</th>
                      <th className="py-3 px-5 text-right">vs Prev Month</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1E242E] text-sm">
                    {analytics.monthlyReports.map((row) => (
                      <tr
                        key={row.monthKey}
                        className="hover:bg-slate-50/80 dark:hover:bg-[#1A1F27]/60 transition-colors"
                      >
                        <td className="py-3 px-5 font-medium text-slate-900 dark:text-[#F3F5F7] whitespace-nowrap">
                          {row.monthLabel}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
                          {formatNumber(row.gamesPlayed)}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600 dark:text-[#9CA3AF] whitespace-nowrap">
                          {row.wins}W-{row.losses}L-{row.draws}D
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular font-medium text-emerald-600 dark:text-emerald-400">
                          {row.winRate !== null ? `${row.winRate}%` : '—'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-[#9CA3AF]">
                          {row.primaryRatingModeLabel ?? '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-xs whitespace-nowrap">
                          {row.startingRating !== null && row.endingRating !== null ? (
                            <span>
                              {row.startingRating} → {row.endingRating}{' '}
                              {row.netRatingChange !== null && (
                                <span
                                  className={
                                    row.netRatingChange > 0
                                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                      : row.netRatingChange < 0
                                        ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                        : 'text-slate-500'
                                  }
                                >
                                  ({row.netRatingChange > 0 ? `+${row.netRatingChange}` : row.netRatingChange})
                                </span>
                              )}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-slate-700 dark:text-[#D1D5DB]">
                          {row.highestRating ?? '—'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-[#9CA3AF] whitespace-nowrap">
                          {row.mostActiveDay
                            ? `${row.mostActiveDay.label} (${row.mostActiveDay.games})`
                            : '—'}
                        </td>
                        <td className="py-3 px-5 text-right font-mono-tabular text-xs whitespace-nowrap">
                          {row.vsPreviousMonth.gamesDelta !== null ? (
                            <span className="text-slate-600 dark:text-[#9CA3AF]">
                              {row.vsPreviousMonth.gamesDelta >= 0
                                ? `+${row.vsPreviousMonth.gamesDelta}`
                                : row.vsPreviousMonth.gamesDelta}{' '}
                              games
                              {row.vsPreviousMonth.winRateDelta !== null && (
                                <span
                                  className={`ml-1.5 ${
                                    row.vsPreviousMonth.winRateDelta >= 0
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  ({row.vsPreviousMonth.winRateDelta >= 0 ? '+' : ''}
                                  {row.vsPreviousMonth.winRateDelta}%)
                                </span>
                              )}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-[#8B949E]">
                No monthly rows available for the current filters.
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

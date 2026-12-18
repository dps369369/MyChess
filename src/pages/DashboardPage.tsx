import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart2,
  BarChart3,
  Flame,
  Play,
  ShieldCheck,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { ConnectAccountCard } from '../components/ConnectAccountCard';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { PerformanceOverview } from '../components/PerformanceOverview';
import { ProfileOverviewCard } from '../components/ProfileOverviewCard';
import { RatingCard } from '../components/RatingCard';
import { RatingHistoryChart } from '../components/RatingHistoryChart';
import { RecentGamesPanel } from '../components/RecentGamesPanel';
import { SyncStatusPanel } from '../components/SyncStatusPanel';
import { useAppContext } from '../context/AppContext';
import { useChessAccount } from '../hooks/useChessAccount';
import { computeStreaks } from '../utils/analyticsEngine';
import { formatLastOnline, formatNumber } from '../utils/chessStats';

export function DashboardPage() {
  const {
    connectedUsername,
    accountData,
    performance,
    isLoading,
    isRefreshing,
    isFromCache,
    lastSyncedAt,
    error,
    refreshAccount,
    disconnectAccount,
    clearError,
  } = useChessAccount();

  const {
    recentGames,
    totalImportedGames,
    analyticsSummaryCache,
    globalRapidRank,
    bangladeshRapidRank,
    setActiveRoute,
    openGameInReplay,
  } = useAppContext();

  const [showSwitcher, setShowSwitcher] = useState(false);

  const dashboardInsights = useMemo(() => {
    const ascRecent = [...recentGames].sort((a, b) => a.endTime - b.endTime);
    const recentStreak = computeStreaks(ascRecent);
    const streakType =
      analyticsSummaryCache?.currentStreakType && analyticsSummaryCache.currentStreakType !== 'none'
        ? analyticsSummaryCache.currentStreakType
        : recentStreak.currentType;
    const streakCount =
      analyticsSummaryCache?.currentStreakType && analyticsSummaryCache.currentStreakType !== 'none'
        ? analyticsSummaryCache.currentStreakCount ?? 0
        : recentStreak.currentCount;

    // This month's imported games count & W-L-D from recentGames
    const now = new Date();
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    let monthGames = 0;
    let monthWins = 0;
    for (const g of ascRecent) {
      const d = new Date(g.endTime * 1000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (key === monthPrefix) {
        monthGames += 1;
        if (g.playerResult === 'win') monthWins += 1;
      }
    }

    // Recent rating delta in most recently played format from recentGames
    const latestRated = recentGames.find((g) => g.timeClass !== 'other' && g.playerRating > 0);
    let recentDelta: { mode: string; delta: number } | null = null;
    if (latestRated) {
      const sameModeAsc = ascRecent.filter(
        (g) => g.timeClass === latestRated.timeClass && g.playerRating > 0,
      );
      if (sameModeAsc.length >= 2) {
        recentDelta = {
          mode: latestRated.timeClass,
          delta: sameModeAsc[sameModeAsc.length - 1].playerRating - sameModeAsc[0].playerRating,
        };
      }
    }

    return {
      streakType,
      streakCount,
      monthGames,
      monthWins,
      recentDelta,
    };
  }, [analyticsSummaryCache, recentGames]);

  if (isLoading && !accountData) {
    return <LoadingSkeleton />;
  }

  if (!connectedUsername || !accountData || !performance) {
    return (
      <div className="space-y-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-[#F3F5F7] text-balance">
            Personal chess analytics powered by your live Chess.com profile
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
            Connect your public Chess.com username to inspect accurate ratings across Rapid, Blitz,
            Bullet, and Daily formats alongside win/loss distributions and format breakdowns.
          </p>
        </div>

        <ConnectAccountCard mode="onboarding" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5">
            <User className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
              Official Public API
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
              Fetches verified player profile, format ratings, and archive metadata directly from
              Chess.com with no password required.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5">
            <BarChart2
              className="w-5 h-5 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
              Verified Statistics Only
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
              Every win percentage, rating peak, and game count is computed strictly from real
              Chess.com data without fabricated estimates.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5">
            <ShieldCheck
              className="w-5 h-5 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
              Cloud Firestore Sync
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
              Your connected Chess.com profile, imported game history, PGNs, and preferences sync
              automatically across desktop and mobile.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 flex items-start justify-between gap-3 text-sm text-rose-700 dark:text-rose-300"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error.message}</span>
          </div>
          <button
            type="button"
            onClick={clearError}
            aria-label="Dismiss error"
            className="p-1 rounded hover:bg-rose-500/20 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {showSwitcher && (
        <ConnectAccountCard
          mode="switch"
          onSuccess={() => setShowSwitcher(false)}
          onCancel={() => {
            clearError();
            setShowSwitcher(false);
          }}
        />
      )}

      <ProfileOverviewCard
        data={accountData}
        isRefreshing={isRefreshing}
        onRefresh={() => void refreshAccount()}
        onSwitchAccount={() => {
          clearError();
          setShowSwitcher((prev) => !prev);
        }}
        onDisconnect={() => {
          setShowSwitcher(false);
          disconnectAccount();
        }}
      />

      {lastSyncedAt && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#8B949E] px-1">
          <span>
            {isFromCache ? 'Served from local cache' : 'Synced live from Chess.com'} · Updated{' '}
            <span className="tabular-nums font-medium">
              {formatLastOnline(Math.floor(lastSyncedAt / 1000))}
            </span>
          </span>
          <span>Profile & games synced privately to Cloud Firestore</span>
        </div>
      )}

      <SyncStatusPanel />

      {/* V1.2/V1.3 Insights Summary Strip & Quick Navigation */}
      <section aria-labelledby="dashboard-insights-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="dashboard-insights-heading"
            className="text-lg font-semibold text-slate-900 dark:text-[#F3F5F7]"
          >
            Performance & Rankings Snapshot
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {recentGames.length > 0 && (
              <button
                type="button"
                onClick={() => openGameInReplay(recentGames[0])}
                className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Replay Latest</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveRoute('performance')}
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-white dark:bg-[#13171D] hover:border-emerald-500/40 text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              <span>Open Analytics</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setActiveRoute('rankings')}
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-white dark:bg-[#13171D] hover:border-emerald-500/40 text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              <span>Ranking Center</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
            <p className="text-xs text-slate-500 dark:text-[#8B949E]">Lifetime Win Rate</p>
            <p className="mt-1.5 text-xl font-semibold font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
              {performance.overallWinRate !== null ? `${performance.overallWinRate}%` : '—'}
            </p>
            <p className="mt-1 text-[11px] font-mono-tabular text-slate-500 dark:text-[#8B949E]">
              {formatNumber(performance.totalGames)} profile · {formatNumber(totalImportedGames)} imported
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
            <p className="text-xs text-slate-500 dark:text-[#8B949E]">Current Streak & Form</p>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <Flame
                className={`w-4 h-4 shrink-0 ${
                  dashboardInsights.streakType === 'win'
                    ? 'text-emerald-500'
                    : dashboardInsights.streakType === 'loss'
                      ? 'text-rose-500'
                      : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <span className="text-xl font-semibold font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
                {dashboardInsights.streakType === 'none' || dashboardInsights.streakCount === 0
                  ? 'No streak'
                  : `${dashboardInsights.streakCount} ${dashboardInsights.streakType}`}
              </span>
            </div>
            <p className="mt-1 text-[11px] font-mono-tabular text-slate-500 dark:text-[#8B949E]">
              {dashboardInsights.recentDelta
                ? `Recent ${dashboardInsights.recentDelta.mode}: ${dashboardInsights.recentDelta.delta >= 0 ? '+' : ''}${dashboardInsights.recentDelta.delta}`
                : 'Sync games to track recent form'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
            <p className="text-xs text-slate-500 dark:text-[#8B949E]">This Month (Imported)</p>
            <p className="mt-1.5 text-xl font-semibold font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
              {formatNumber(dashboardInsights.monthGames)} games
            </p>
            <p className="mt-1 text-[11px] font-mono-tabular text-slate-500 dark:text-[#8B949E]">
              {dashboardInsights.monthGames > 0
                ? `${dashboardInsights.monthWins} wins in recent feed`
                : 'Open Analytics for full history'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
            <p className="text-xs text-slate-500 dark:text-[#8B949E]">Verified Rapid Rankings</p>
            <p className="mt-1.5 text-sm font-semibold font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
              BD: {bangladeshRapidRank.displayLabel}
            </p>
            <p className="mt-1 text-[11px] font-mono-tabular text-slate-500 dark:text-[#8B949E]">
              Global: {globalRapidRank.displayLabel}
            </p>
          </div>
        </div>
      </section>

      {/* Rating Cards Grid */}
      <section aria-labelledby="ratings-section-heading">
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <h2
            id="ratings-section-heading"
            className="text-lg font-semibold text-slate-900 dark:text-[#F3F5F7]"
          >
            Ratings by Format
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {performance.formats.map((fmt) => (
            <RatingCard key={fmt.key} format={fmt} />
          ))}
        </div>
      </section>

      <RatingHistoryChart />

      <PerformanceOverview performance={performance} />

      <RecentGamesPanel />
    </div>
  );
}

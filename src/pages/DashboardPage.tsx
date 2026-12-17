import { useState } from 'react';
import { AlertCircle, BarChart2, ShieldCheck, User, X } from 'lucide-react';
import { ConnectAccountCard } from '../components/ConnectAccountCard';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { PerformanceOverview } from '../components/PerformanceOverview';
import { ProfileOverviewCard } from '../components/ProfileOverviewCard';
import { RatingCard } from '../components/RatingCard';
import { RatingHistoryChart } from '../components/RatingHistoryChart';
import { RecentGamesPanel } from '../components/RecentGamesPanel';
import { SyncStatusPanel } from '../components/SyncStatusPanel';
import { useChessAccount } from '../hooks/useChessAccount';
import { formatLastOnline } from '../utils/chessStats';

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

  const [showSwitcher, setShowSwitcher] = useState(false);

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

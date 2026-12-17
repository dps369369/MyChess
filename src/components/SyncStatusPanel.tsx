import {
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Trophy,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { formatLastOnline, formatNumber } from '../utils/chessStats';

export function SyncStatusPanel() {
  const {
    firebaseStatus,
    connectedUsername,
    syncStatus,
    totalImportedGames,
    globalRapidRank,
    bangladeshRapidRank,
    startGameSync,
    pauseGameSync,
    setActiveRoute,
  } = useAppContext();

  const isSyncing = syncStatus?.status === 'syncing';
  const totalArchives = syncStatus?.totalArchives ?? 0;
  const completedArchives = syncStatus?.completedArchivesCount ?? 0;
  const progressPct =
    totalArchives > 0 ? Math.min(100, Math.round((completedArchives / totalArchives) * 100)) : 0;

  return (
    <section
      aria-labelledby="sync-status-heading"
      className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2
            id="sync-status-heading"
            className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7]"
          >
            Cloud Sync & Rankings Status
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-[#9CA3AF]">
            <span className="inline-flex items-center gap-1.5">
              {firebaseStatus === 'connected' ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  <span>Firebase: Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
                  <span>Firebase: {firebaseStatus === 'offline' ? 'Offline' : 'Checking'}</span>
                </>
              )}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              <span>Chess.com: {connectedUsername}</span>
            </span>
            <span>
              Last sync:{' '}
              <strong className="font-medium text-slate-900 dark:text-[#F3F5F7]">
                {syncStatus?.lastSyncedAt
                  ? formatLastOnline(Math.floor(syncStatus.lastSyncedAt / 1000))
                  : 'Not synced yet'}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isSyncing ? (
            <button
              type="button"
              onClick={pauseGameSync}
              className="h-10 px-4 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pause Sync</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startGameSync()}
              className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {syncStatus?.status === 'paused' ? (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Resume Sync</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sync Now</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar during / after sync */}
      {(isSyncing || syncStatus?.status === 'paused' || syncStatus?.status === 'error') && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 text-slate-700 dark:text-[#D1D5DB]">
              {isSyncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              )}
              <span>
                {isSyncing
                  ? `Importing archive ${syncStatus?.currentArchiveLabel ?? ''} (${completedArchives}/${totalArchives} past months)...`
                  : syncStatus?.lastError || 'Sync paused. Click Resume Sync to continue.'}
              </span>
            </span>
            <span className="font-mono-tabular text-slate-500 dark:text-[#8B949E]">
              {progressPct}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full overflow-hidden bg-slate-100 dark:bg-[#1E242E]">
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full bg-emerald-500 transition-[width] duration-300"
            />
          </div>
        </div>
      )}

      {/* Key V1.1 Status Readouts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-[#1E242E]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-[#8B949E]">Total Imported Games</p>
            <p className="mt-1 text-xl font-mono-tabular font-semibold text-slate-900 dark:text-[#F3F5F7]">
              {formatNumber(totalImportedGames)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveRoute('game-history')}
            className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            View History
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-[#8B949E]">Global Rapid Ranking</p>
            <p
              className={`mt-1 font-semibold ${
                globalRapidRank.status === 'verified'
                  ? 'text-xl font-mono-tabular text-slate-900 dark:text-[#F3F5F7]'
                  : 'text-sm text-slate-500 dark:text-[#8B949E]'
              }`}
            >
              {globalRapidRank.displayLabel}
            </p>
          </div>
          <Trophy className="w-4 h-4 text-slate-400 dark:text-[#6B7280] shrink-0" aria-hidden="true" />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-[#8B949E]">Bangladesh Rapid Ranking</p>
            <p
              className={`mt-1 font-semibold ${
                bangladeshRapidRank.status === 'verified'
                  ? 'text-xl font-mono-tabular text-slate-900 dark:text-[#F3F5F7]'
                  : 'text-sm text-slate-500 dark:text-[#8B949E]'
              }`}
            >
              {bangladeshRapidRank.displayLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveRoute('rankings')}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Details</span>
          </button>
        </div>
      </div>
    </section>
  );
}

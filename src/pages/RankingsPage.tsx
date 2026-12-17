import { Globe, Info, MapPin, Trophy } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import {
  AUTOMATED_LEADERBOARD_RETRIEVAL_ENABLED,
  BANGLADESH_RAPID_LEADERBOARD_ENDPOINT,
  resolveRankingFromSnapshots,
  type LeaderboardMode,
} from '../services/rankingService';
import { formatNumber, formatUnixDate } from '../utils/chessStats';

const MODES: Array<{ key: LeaderboardMode; label: string }> = [
  { key: 'rapid', label: 'Rapid' },
  { key: 'blitz', label: 'Blitz' },
  { key: 'bullet', label: 'Bullet' },
  { key: 'daily', label: 'Daily' },
];

export function RankingsPage() {
  const { connectedUsername, rankingSnapshots, setActiveRoute } = useAppContext();

  if (!connectedUsername) {
    return (
      <div className="max-w-xl rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F3F5F7]">
          Connect a Chess.com Account First
        </h2>
        <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
          Connect your Chess.com username on the Dashboard to inspect verified Global and
          Bangladesh rankings.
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

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 sm:p-6 flex items-start gap-3">
        <Info className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1.5 text-sm">
          <h2 className="font-semibold text-slate-900 dark:text-[#F3F5F7]">
            Verified Ranking Policy
          </h2>
          <p className="text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
            My Chess never estimates or invents rankings. Automated leaderboard retrieval is
            currently{' '}
            <strong className="text-slate-900 dark:text-[#F3F5F7]">
              {AUTOMATED_LEADERBOARD_RETRIEVAL_ENABLED ? 'enabled' : 'disabled'}
            </strong>{' '}
            until authorized endpoint access for{' '}
            <code className="text-xs font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#0B0E11]">
              {BANGLADESH_RAPID_LEADERBOARD_ENDPOINT}
            </code>{' '}
            is confirmed. Until verified snapshots exist in Firestore, modes accurately report{' '}
            <strong className="text-slate-900 dark:text-[#F3F5F7]">Ranking Unavailable</strong>.
          </p>
        </div>
      </div>

      {/* Mode Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MODES.map((m) => {
          const globalRes = resolveRankingFromSnapshots(
            rankingSnapshots,
            connectedUsername,
            m.key,
            'global',
          );
          const bdRes = resolveRankingFromSnapshots(
            rankingSnapshots,
            connectedUsername,
            m.key,
            'country',
            'BD',
          );

          return (
            <article
              key={m.key}
              className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7]">
                    {m.label} Rankings
                  </h3>
                </div>
                <span className="text-xs font-mono-tabular text-slate-500 dark:text-[#8B949E]">
                  {connectedUsername}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-[#1E242E]">
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-[#8B949E]">
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Global Rank</span>
                  </p>
                  <p
                    className={`font-semibold ${
                      globalRes.status === 'verified'
                        ? 'text-xl font-mono-tabular text-slate-900 dark:text-[#F3F5F7]'
                        : 'text-sm text-slate-500 dark:text-[#8B949E]'
                    }`}
                  >
                    {globalRes.displayLabel}
                  </p>
                  {globalRes.percentile !== null && (
                    <p className="text-xs font-mono-tabular text-emerald-600 dark:text-emerald-400">
                      Top {(100 - globalRes.percentile).toFixed(2)}%
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-[#8B949E]">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Bangladesh (BD) Rank</span>
                  </p>
                  <p
                    className={`font-semibold ${
                      bdRes.status === 'verified'
                        ? 'text-xl font-mono-tabular text-slate-900 dark:text-[#F3F5F7]'
                        : 'text-sm text-slate-500 dark:text-[#8B949E]'
                    }`}
                  >
                    {bdRes.displayLabel}
                  </p>
                  {bdRes.percentile !== null && (
                    <p className="text-xs font-mono-tabular text-emerald-600 dark:text-emerald-400">
                      Top {(100 - bdRes.percentile).toFixed(2)}%
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Verified Snapshot History */}
      <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#252B36]">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
            Verified Ranking History
          </h3>
        </div>
        {rankingSnapshots.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#252B36] text-xs font-medium text-slate-500 dark:text-[#8B949E]">
                  <th className="py-3 px-5">Mode</th>
                  <th className="py-3 px-4">Scope</th>
                  <th className="py-3 px-4 text-right">Rank</th>
                  <th className="py-3 px-4 text-right">Rating</th>
                  <th className="py-3 px-4 text-right">Percentile</th>
                  <th className="py-3 px-5 text-right">Captured</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E242E] text-sm">
                {rankingSnapshots.map((snap) => (
                  <tr key={snap.snapshotId}>
                    <td className="py-3 px-5 capitalize font-medium">{snap.mode}</td>
                    <td className="py-3 px-4">
                      {snap.scope === 'country' ? snap.countryCode || 'Country' : 'Global'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-semibold">
                      #{formatNumber(snap.rank)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular">
                      {formatNumber(snap.rating)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular">
                      {typeof snap.percentile === 'number' ? `${snap.percentile}%` : 'Not available'}
                    </td>
                    <td className="py-3 px-5 text-right font-mono-tabular text-xs text-slate-500">
                      {formatUnixDate(Math.floor(snap.capturedAt / 1000))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-[#8B949E]">
            No verified ranking snapshots recorded in Firestore yet.
          </div>
        )}
      </section>
    </div>
  );
}

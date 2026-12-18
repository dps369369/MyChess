import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Globe,
  Info,
  MapPin,
  ShieldCheck,
  TrendingUp,
  Trophy,
  Upload,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppContext } from '../context/AppContext';
import {
  AUTOMATED_LEADERBOARD_RETRIEVAL_ENABLED,
  BANGLADESH_RAPID_LEADERBOARD_ENDPOINT,
  buildRankingProgressionSeries,
  parseAutomaRankingPayload,
  resolveRankingFromSnapshots,
  type LeaderboardMode,
} from '../services/rankingService';
import { DEFAULT_COUNTRY, type GameFormatKey } from '../types/chess';
import { formatNumber, formatUnixDate } from '../utils/chessStats';

const MODES: Array<{ key: LeaderboardMode; statKey: GameFormatKey; label: string }> = [
  { key: 'rapid', statKey: 'chess_rapid', label: 'Rapid' },
  { key: 'blitz', statKey: 'chess_blitz', label: 'Blitz' },
  { key: 'bullet', statKey: 'chess_bullet', label: 'Bullet' },
  { key: 'daily', statKey: 'chess_daily', label: 'Daily' },
];

const AUTOMA_SAMPLE_SCHEMA = `[
  {
    "mode": "rapid",
    "scope": "country",
    "countryCode": "BD",
    "rank": 1245,
    "totalPlayers": 48500,
    "rating": 1450,
    "source": "automa"
  }
]`;

export function RankingsPage() {
  const {
    theme,
    connectedUsername,
    accountData,
    preferences,
    rankingSnapshots,
    saveAutomaRankingSnapshots,
    authUser,
    setActiveRoute,
  } = useAppContext();

  const [chartMode, setChartMode] = useState<LeaderboardMode>('rapid');
  const [showAutomaPanel, setShowAutomaPanel] = useState(false);
  const [automaJson, setAutomaJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const countryCode = accountData?.country.code || 'BD';
  const countryLabel =
    accountData?.country.name || preferences?.defaultCountry || DEFAULT_COUNTRY;

  const progressionSeries = useMemo(
    () =>
      connectedUsername
        ? buildRankingProgressionSeries(rankingSnapshots, connectedUsername, chartMode)
        : [],
    [chartMode, connectedUsername, rankingSnapshots],
  );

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
          Connect your Chess.com username on the Dashboard to inspect verified Global and{' '}
          {countryLabel} rankings.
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

  const handleImportAutoma = async () => {
    if (!authUser || !connectedUsername) return;
    setImportError(null);
    setImportSuccess(null);

    const parsed = parseAutomaRankingPayload(automaJson, connectedUsername, authUser.uid);
    if (parsed.error) {
      setImportError(parsed.error);
      return;
    }

    setImporting(true);
    try {
      const savedCount = await saveAutomaRankingSnapshots(parsed.snapshots);
      setImportSuccess(
        `Saved ${savedCount} verified ranking snapshot${savedCount === 1 ? '' : 's'} to Firestore.`,
      );
      setAutomaJson('');
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Unable to save ranking snapshot to Firestore.',
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Verified Policy Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1.5 text-sm">
            <h2 className="font-semibold text-slate-900 dark:text-[#F3F5F7]">
              Ranking Center · Verified Data Policy
            </h2>
            <p className="text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
              My Chess never estimates or invents rankings. Automated leaderboard retrieval is{' '}
              <strong className="text-slate-900 dark:text-[#F3F5F7]">
                {AUTOMATED_LEADERBOARD_RETRIEVAL_ENABLED ? 'enabled' : 'disabled'}
              </strong>{' '}
              for{' '}
              <code className="text-xs font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#0B0E11]">
                {BANGLADESH_RAPID_LEADERBOARD_ENDPOINT}
              </code>
              . Modes without verified snapshots accurately report{' '}
              <strong className="text-slate-900 dark:text-[#F3F5F7]">Ranking Unavailable</strong>.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAutomaPanel((prev) => !prev)}
          className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-[#2A313D] hover:border-emerald-500/40 text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Code2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
          <span>{showAutomaPanel ? 'Hide Automa Import' : 'Automa Snapshot Input'}</span>
        </button>
      </div>

      {/* Modular Automa Verified Snapshot Panel */}
      {showAutomaPanel && (
        <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                Import Verified Automa / Leaderboard Snapshot
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#8B949E]">
                Paste verified JSON output produced by an Automa workflow or verified export. Only
                explicitly validated records are written to Firestore{' '}
                <code className="font-mono">rankingHistory</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAutomaJson(AUTOMA_SAMPLE_SCHEMA)}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Load Schema Example
            </button>
          </div>

          <textarea
            value={automaJson}
            onChange={(e) => setAutomaJson(e.target.value)}
            rows={5}
            placeholder={AUTOMA_SAMPLE_SCHEMA}
            aria-label="Automa ranking JSON payload"
            className="w-full p-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] font-mono text-xs text-slate-900 dark:text-[#F3F5F7]"
          />

          {importError && <p className="text-xs text-rose-600 dark:text-rose-400">{importError}</p>}
          {importSuccess && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{importSuccess}</span>
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handleImportAutoma()}
              disabled={importing}
              className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{importing ? 'Saving...' : 'Validate & Save Verified Snapshot'}</span>
            </button>
          </div>
        </section>
      )}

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
            countryCode,
          );
          const liveStat = accountData?.stats[m.statKey];
          const currentRating = liveStat?.last?.rating ?? null;
          const highestRating = liveStat?.best?.rating ?? null;
          const latestTimestamp =
            Math.max(globalRes.capturedAt ?? 0, bdRes.capturedAt ?? 0) || null;
          const activeSource = globalRes.source ?? bdRes.source;
          const isVerified =
            globalRes.status === 'verified' || bdRes.status === 'verified';

          return (
            <article
              key={m.key}
              className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7]">
                    {m.label} Rankings
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <ShieldCheck
                    className={`w-3.5 h-3.5 ${isVerified ? 'text-emerald-500' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span
                    className={
                      isVerified
                        ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                        : 'text-slate-500 dark:text-[#8B949E]'
                    }
                  >
                    {isVerified ? `Verified (${activeSource ?? 'snapshot'})` : 'Unverified'}
                  </span>
                </div>
              </div>

              {/* Current & Peak Rating Row */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-[#0B0E11] border border-slate-100 dark:border-[#1E242E] text-xs">
                <div>
                  <span className="text-slate-500 dark:text-[#8B949E]">Current Rating</span>
                  <p className="mt-0.5 text-sm font-mono-tabular font-semibold text-slate-900 dark:text-[#F3F5F7]">
                    {currentRating !== null ? formatNumber(currentRating) : 'Unrated'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-[#8B949E]">Highest Rating</span>
                  <p className="mt-0.5 text-sm font-mono-tabular font-semibold text-slate-900 dark:text-[#F3F5F7]">
                    {highestRating !== null ? formatNumber(highestRating) : '—'}
                  </p>
                </div>
              </div>

              {/* Global & National Ranks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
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
                  <div className="text-xs font-mono-tabular text-slate-500 dark:text-[#8B949E] space-y-0.5">
                    {globalRes.percentile !== null && (
                      <p className="text-emerald-600 dark:text-emerald-400">
                        Global percentile: {globalRes.percentile}%
                      </p>
                    )}
                    {globalRes.bestRecordedRank !== null && (
                      <p>Best global: #{formatNumber(globalRes.bestRecordedRank)}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-[#8B949E]">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {countryLabel} ({countryCode}) Rank
                    </span>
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
                  <div className="text-xs font-mono-tabular text-slate-500 dark:text-[#8B949E] space-y-0.5">
                    {bdRes.percentile !== null && (
                      <p className="text-emerald-600 dark:text-emerald-400">
                        National percentile: {bdRes.percentile}%
                      </p>
                    )}
                    {bdRes.bestRecordedRank !== null && (
                      <p>Best national: #{formatNumber(bdRes.bestRecordedRank)}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-[#1E242E] flex items-center justify-between text-xs text-slate-500 dark:text-[#8B949E]">
                <span>Last ranking update</span>
                <span className="font-mono-tabular">
                  {latestTimestamp
                    ? formatUnixDate(Math.floor(latestTimestamp / 1000))
                    : 'Not yet recorded'}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {/* Ranking History Chart */}
      <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7] inline-flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" aria-hidden="true" />
              <span>Verified Ranking History Chart</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#8B949E]">
              Lower rank numbers appear higher on the axis
            </p>
          </div>
          <div className="inline-flex gap-1 p-1 rounded-lg bg-slate-50 dark:bg-[#0B0E11] border border-slate-200 dark:border-[#252B36]">
            {MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setChartMode(m.key)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  chartMode === m.key
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-600 dark:text-[#9CA3AF]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {progressionSeries.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={progressionSeries}>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartColors.text }} />
                <YAxis reversed tick={{ fontSize: 11, fill: chartColors.text }} width={52} />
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
                  dataKey="countryRank"
                  name={`${countryLabel} Rank`}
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
          <div className="h-44 flex items-center justify-center text-xs text-slate-500 dark:text-[#8B949E]">
            No verified {chartMode} ranking history points recorded yet.
          </div>
        )}
      </section>

      {/* Verified Snapshot History Table */}
      <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#252B36]">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
            Verified Ranking Snapshots Log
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
                  <th className="py-3 px-4">Source</th>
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
                      {typeof snap.percentile === 'number' ? `${snap.percentile}%` : '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-[#8B949E]">
                      {snap.source ?? 'verified'}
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

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppContext } from '../context/AppContext';
import type { PerformanceOverviewData } from '../types/chess';
import { formatNumber } from '../utils/chessStats';

interface PerformanceOverviewProps {
  performance: PerformanceOverviewData;
}

export function PerformanceOverview({ performance }: PerformanceOverviewProps) {
  const { theme } = useAppContext();
  const isDark = theme === 'dark';

  const gridStroke = isDark ? '#252B36' : '#E2E8F0';
  const axisTickColor = isDark ? '#9CA3AF' : '#64748B';
  const tooltipBg = isDark ? '#1A1F27' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2D3542' : '#E2E8F0';
  const tooltipText = isDark ? '#F3F5F7' : '#0F172A';

  const hasAnyRatings = performance.ratingComparisonChart.some(
    (row) => row.current !== null || row.highest !== null,
  );

  const ratingChartRows = performance.ratingComparisonChart.map((row) => ({
    format: row.format,
    current: row.current ?? 0,
    highest: row.highest ?? 0,
    currentMissing: row.current === null,
    highestMissing: row.highest === null,
  }));

  return (
    <section aria-labelledby="performance-overview-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2
            id="performance-overview-heading"
            className="text-lg font-semibold text-slate-900 dark:text-[#F3F5F7]"
          >
            Performance Overview
          </h2>
          <p className="text-sm text-slate-500 dark:text-[#8B949E]">
            Aggregated across Rapid, Blitz, Bullet, and Daily formats
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-[#9CA3AF]">
          <span>
            Highest current:{' '}
            <strong className="font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
              {performance.highestCurrentFormat
                ? `${performance.highestCurrentFormat.label} (${formatNumber(
                    performance.highestCurrentFormat.rating,
                  )})`
                : 'Not available'}
            </strong>
          </span>
          <span className="hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span>
            Most played:{' '}
            <strong className="font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
              {performance.mostPlayedFormat
                ? `${performance.mostPlayedFormat.label} (${formatNumber(
                    performance.mostPlayedFormat.games,
                  )})`
                : 'Not available'}
            </strong>
          </span>
        </div>
      </div>

      {/* Aggregate Totals Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
          <p className="text-xs text-slate-500 dark:text-[#8B949E]">Total Games</p>
          <p className="mt-1.5 text-2xl font-mono-tabular font-semibold text-slate-900 dark:text-[#F3F5F7]">
            {formatNumber(performance.totalGames)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
          <p className="text-xs text-slate-500 dark:text-[#8B949E]">Total Wins</p>
          <p className="mt-1.5 text-2xl font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
            {formatNumber(performance.totalWins)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
          <p className="text-xs text-slate-500 dark:text-[#8B949E]">Total Losses</p>
          <p className="mt-1.5 text-2xl font-mono-tabular font-semibold text-rose-600 dark:text-rose-400">
            {formatNumber(performance.totalLosses)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
          <p className="text-xs text-slate-500 dark:text-[#8B949E]">Total Draws</p>
          <p className="mt-1.5 text-2xl font-mono-tabular font-semibold text-slate-700 dark:text-[#D1D5DB]">
            {formatNumber(performance.totalDraws)}
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4">
          <p className="text-xs text-slate-500 dark:text-[#8B949E]">Overall Win Rate</p>
          <p className="mt-1.5 text-2xl font-mono-tabular font-semibold text-slate-900 dark:text-[#F3F5F7]">
            {performance.overallWinRate !== null ? `${performance.overallWinRate}%` : 'Not available'}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Win / Loss / Draw Distribution */}
        <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
              Win / Loss / Draw Distribution
            </h3>
            <span className="text-xs font-mono-tabular text-slate-500 dark:text-[#8B949E]">
              {formatNumber(performance.totalGames)} total
            </span>
          </div>

          {performance.totalGames > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-center">
              <div className="sm:col-span-3 w-full h-60 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={performance.distributionChart}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={2}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {performance.distributionChart.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: '8px',
                        color: tooltipText,
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: tooltipText }}
                      formatter={(value, name) => [
                        `${formatNumber(typeof value === 'number' ? value : Number(value))} games`,
                        String(name ?? ''),
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="sm:col-span-2 space-y-3">
                {performance.distributionChart.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-[#1E242E] last:border-b-0"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="text-sm text-slate-700 dark:text-[#D1D5DB]">
                        {item.name}
                      </span>
                    </div>
                    <div className="text-right font-mono-tabular">
                      <p className="text-sm font-medium text-slate-900 dark:text-[#F3F5F7]">
                        {item.percentage}%
                      </p>
                      <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                        {formatNumber(item.value)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-60 flex items-center justify-center text-sm text-slate-500 dark:text-[#8B949E]">
              No completed games recorded across Rapid, Blitz, Bullet, or Daily.
            </div>
          )}
        </div>

        {/* Rating Comparison Chart */}
        <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
              Rating Comparison by Format
            </h3>
            <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-[#9CA3AF]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
                Current
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm bg-slate-400 dark:bg-slate-600"
                  aria-hidden="true"
                />
                Peak
              </span>
            </div>
          </div>

          {hasAnyRatings ? (
            <div className="h-60 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ratingChartRows} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="format"
                    tick={{ fill: axisTickColor, fontSize: 12 }}
                    axisLine={{ stroke: gridStroke }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: axisTickColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={44}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '8px',
                      color: tooltipText,
                      fontSize: '12px',
                    }}
                    formatter={(value, name, item) => {
                      const payload = (item as { payload?: { currentMissing?: boolean; highestMissing?: boolean } } | undefined)?.payload;
                      const keyName = String(name ?? '');
                      if (keyName === 'current' && payload?.currentMissing) {
                        return ['Not available', 'Current Rating'];
                      }
                      if (keyName === 'highest' && payload?.highestMissing) {
                        return ['Not available', 'Highest Rating'];
                      }
                      const numericVal = typeof value === 'number' ? value : Number(value);
                      return [
                        formatNumber(numericVal),
                        keyName === 'current' ? 'Current Rating' : 'Highest Rating',
                      ];
                    }}
                  />
                  <Bar
                    dataKey="current"
                    name="current"
                    fill="#10B981"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="highest"
                    name="highest"
                    fill={isDark ? '#475569' : '#94A3B8'}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex items-center justify-center text-sm text-slate-500 dark:text-[#8B949E]">
              No rating data available for this account.
            </div>
          )}
        </div>
      </div>

      {/* Performance Breakdown by Game Format */}
      <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#252B36]">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
            Format Breakdown
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#252B36] text-xs font-medium text-slate-500 dark:text-[#8B949E]">
                <th className="py-3 px-5">Format</th>
                <th className="py-3 px-4 text-right">Current</th>
                <th className="py-3 px-4 text-right">Highest</th>
                <th className="py-3 px-4 text-right">Games</th>
                <th className="py-3 px-4 text-right">Wins</th>
                <th className="py-3 px-4 text-right">Losses</th>
                <th className="py-3 px-4 text-right">Draws</th>
                <th className="py-3 px-5 text-right">Win %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E242E] text-sm">
              {performance.formats.map((fmt) => {
                const share =
                  performance.totalGames > 0
                    ? Math.round((fmt.totalGames / performance.totalGames) * 100)
                    : 0;
                return (
                  <tr
                    key={fmt.key}
                    className="hover:bg-slate-50/80 dark:hover:bg-[#1A1F27]/60 transition-colors"
                  >
                    <td className="py-3 px-5 font-medium text-slate-900 dark:text-[#F3F5F7] whitespace-nowrap">
                      <div className="flex items-center justify-between gap-3">
                        <span>{fmt.label}</span>
                        {performance.totalGames > 0 && (
                          <span className="text-xs font-mono-tabular text-slate-400 dark:text-[#6B7280] whitespace-nowrap">
                            {share}% share
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-slate-900 dark:text-[#F3F5F7]">
                      {formatNumber(fmt.currentRating)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-slate-600 dark:text-[#9CA3AF]">
                      {formatNumber(fmt.highestRating)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-slate-700 dark:text-[#D1D5DB]">
                      {formatNumber(fmt.totalGames)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-emerald-600 dark:text-emerald-400">
                      {formatNumber(fmt.wins)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-rose-600 dark:text-rose-400">
                      {formatNumber(fmt.losses)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-slate-600 dark:text-[#9CA3AF]">
                      {formatNumber(fmt.draws)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono-tabular font-medium text-slate-900 dark:text-[#F3F5F7]">
                      {fmt.winRate !== null ? `${fmt.winRate}%` : 'Not available'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

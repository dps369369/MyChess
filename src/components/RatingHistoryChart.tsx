import { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppContext } from '../context/AppContext';
import { formatNumber } from '../utils/chessStats';

type FormatFilter = 'all' | 'rapid' | 'blitz' | 'bullet' | 'daily';

const LINE_CONFIG: Array<{
  key: 'rapid' | 'blitz' | 'bullet' | 'daily';
  label: string;
  color: string;
}> = [
  { key: 'rapid', label: 'Rapid', color: '#10B981' },
  { key: 'blitz', label: 'Blitz', color: '#3B82F6' },
  { key: 'bullet', label: 'Bullet', color: '#F59E0B' },
  { key: 'daily', label: 'Daily', color: '#A855F7' },
];

export function RatingHistoryChart() {
  const { theme, ratingHistorySeries } = useAppContext();
  const [filter, setFilter] = useState<FormatFilter>('all');

  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#252B36' : '#E2E8F0';
  const axisTickColor = isDark ? '#9CA3AF' : '#64748B';
  const tooltipBg = isDark ? '#1A1F27' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2D3542' : '#E2E8F0';
  const tooltipText = isDark ? '#F3F5F7' : '#0F172A';

  const visibleLines = LINE_CONFIG.filter(
    (line) =>
      (filter === 'all' || filter === line.key) &&
      ratingHistorySeries.some((pt) => typeof pt[line.key] === 'number'),
  );

  return (
    <section
      aria-labelledby="rating-history-heading"
      className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3
            id="rating-history-heading"
            className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]"
          >
            Rating History
          </h3>
          <p className="text-xs text-slate-500 dark:text-[#8B949E]">
            Derived from your actual imported games and stored rating snapshots
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B0E11] border border-slate-200 dark:border-[#252B36] self-start"
          role="group"
          aria-label="Filter rating history format"
        >
          {(['all', 'rapid', 'blitz', 'bullet', 'daily'] as FormatFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                filter === key
                  ? 'bg-white dark:bg-[#1A1F27] text-slate-900 dark:text-[#F3F5F7] shadow-xs'
                  : 'text-slate-600 dark:text-[#8B949E] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {visibleLines.length > 0 && ratingHistorySeries.length > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-[#9CA3AF]">
            {visibleLines.map((line) => (
              <span key={line.key} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm"
                  style={{ backgroundColor: line.color }}
                  aria-hidden="true"
                />
                {line.label}
              </span>
            ))}
          </div>

          <div className="w-full h-64 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ratingHistorySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisTickColor, fontSize: 12 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: axisTickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '8px',
                    color: tooltipText,
                    fontSize: '12px',
                  }}
                  formatter={(value, name) => [
                    formatNumber(typeof value === 'number' ? value : Number(value)),
                    String(name ?? '').toUpperCase(),
                  ]}
                />
                {visibleLines.map((line) => (
                  <Line
                    key={line.key}
                    type="monotone"
                    dataKey={line.key}
                    name={line.label}
                    stroke={line.color}
                    strokeWidth={2}
                    dot={ratingHistorySeries.length <= 20}
                    connectNulls
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      ) : (
        <div className="h-52 flex items-center justify-center text-center px-4 text-sm text-slate-500 dark:text-[#8B949E]">
          No imported game rating history for this filter yet. Click Sync Now above to import
          your Chess.com archives.
        </div>
      )}
    </section>
  );
}

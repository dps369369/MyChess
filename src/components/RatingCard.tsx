import { Clock, Flame, Hourglass, Zap } from 'lucide-react';
import type { FormatSummary, GameFormatKey } from '../types/chess';
import { formatNumber } from '../utils/chessStats';

const FORMAT_ICONS: Record<GameFormatKey, typeof Clock> = {
  chess_rapid: Clock,
  chess_blitz: Zap,
  chess_bullet: Flame,
  chess_daily: Hourglass,
};

interface RatingCardProps {
  format: FormatSummary;
}

export function RatingCard({ format }: RatingCardProps) {
  const Icon = FORMAT_ICONS[format.key];

  const winWidth =
    format.totalGames > 0 ? Math.max(0, (format.wins / format.totalGames) * 100) : 0;
  const drawWidth =
    format.totalGames > 0 ? Math.max(0, (format.draws / format.totalGames) * 100) : 0;
  const lossWidth =
    format.totalGames > 0 ? Math.max(0, (format.losses / format.totalGames) * 100) : 0;

  return (
    <article
      aria-label={`${format.label} rating summary`}
      className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 flex flex-col justify-between transition-colors hover:border-slate-300 dark:hover:border-[#343C4A]"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
              {format.label}
            </h3>
          </div>
          <span className="text-xs font-mono-tabular text-slate-500 dark:text-[#8B949E]">
            {format.totalGames > 0 ? `${formatNumber(format.totalGames)} games` : '0 games'}
          </span>
        </div>

        <div className="mt-4 flex items-baseline justify-between gap-2">
          <div>
            <p className="text-xs text-slate-500 dark:text-[#8B949E]">Current Rating</p>
            <p
              className={`mt-0.5 font-mono-tabular font-semibold tracking-tight ${
                format.currentRating !== null
                  ? 'text-2xl sm:text-3xl text-slate-900 dark:text-[#F3F5F7]'
                  : 'text-base text-slate-400 dark:text-[#6B7280]'
              }`}
            >
              {formatNumber(format.currentRating)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-[#8B949E]">Highest</p>
            <p className="mt-0.5 text-sm font-mono-tabular font-medium text-slate-700 dark:text-[#D1D5DB]">
              {formatNumber(format.highestRating)}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#1E242E]">
        {format.totalGames > 0 ? (
          <>
            <div
              className="h-1.5 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-[#1E242E]"
              role="img"
              aria-label={`${format.wins} wins, ${format.draws} draws, ${format.losses} losses`}
            >
              <div
                style={{ width: `${winWidth}%` }}
                className="bg-emerald-500 h-full"
                title={`Wins: ${format.wins}`}
              />
              <div
                style={{ width: `${drawWidth}%` }}
                className="bg-slate-400 dark:bg-slate-500 h-full"
                title={`Draws: ${format.draws}`}
              />
              <div
                style={{ width: `${lossWidth}%` }}
                className="bg-rose-500 h-full"
                title={`Losses: ${format.losses}`}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-mono-tabular">
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-[#9CA3AF] whitespace-nowrap">
                <span className="text-emerald-600 dark:text-emerald-400">
                  {formatNumber(format.wins)}W
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatNumber(format.draws)}D</span>
                <span aria-hidden="true">·</span>
                <span className="text-rose-600 dark:text-rose-400">
                  {formatNumber(format.losses)}L
                </span>
              </div>
              <span className="font-medium text-slate-900 dark:text-[#F3F5F7] whitespace-nowrap shrink-0">
                {format.winRate !== null ? `${format.winRate}% win` : 'Not available'}
              </span>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8B949E]">
            <span>No recorded games</span>
            <span className="font-mono-tabular">Win %: Not available</span>
          </div>
        )}
      </div>
    </article>
  );
}

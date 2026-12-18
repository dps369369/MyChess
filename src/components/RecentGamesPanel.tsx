import { useState } from 'react';
import { ArrowRight, ExternalLink, FileCode2, Play } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import type { StoredChessGame } from '../types/chess';
import { formatUnixDate } from '../utils/chessStats';
import { PgnViewerModal } from './PgnViewerModal';

export function RecentGamesPanel() {
  const { recentGames, totalImportedGames, setActiveRoute, openGameInReplay } = useAppContext();
  const [selectedGame, setSelectedGame] = useState<StoredChessGame | null>(null);

  return (
    <section
      aria-labelledby="recent-games-heading"
      className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 dark:border-[#252B36] flex items-center justify-between gap-4">
        <div>
          <h3
            id="recent-games-heading"
            className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]"
          >
            Recent Imported Games
          </h3>
          <p className="text-xs text-slate-500 dark:text-[#8B949E]">
            Latest games stored in Firestore ({totalImportedGames} total imported)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveRoute('game-history')}
          className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] hover:border-emerald-500/40 text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Full History</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {recentGames.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#252B36] text-xs font-medium text-slate-500 dark:text-[#8B949E]">
                <th className="py-3 px-5">Opponent</th>
                <th className="py-3 px-4">Format</th>
                <th className="py-3 px-4">Color</th>
                <th className="py-3 px-4">Result</th>
                <th className="py-3 px-4 text-right">Rating</th>
                <th className="py-3 px-4 text-right">Date</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E242E] text-sm">
              {recentGames.slice(0, 8).map((game) => (
                <tr
                  key={game.gameId}
                  className="hover:bg-slate-50/80 dark:hover:bg-[#1A1F27]/60 transition-colors"
                >
                  <td className="py-3 px-5 font-medium text-slate-900 dark:text-[#F3F5F7] whitespace-nowrap">
                    <span>{game.opponentUsername}</span>
                    <span className="ml-2 text-xs font-mono-tabular text-slate-500 dark:text-[#8B949E]">
                      ({game.opponentRating})
                    </span>
                  </td>
                  <td className="py-3 px-4 capitalize text-slate-700 dark:text-[#D1D5DB] whitespace-nowrap">
                    {game.timeClass}
                  </td>
                  <td className="py-3 px-4 capitalize text-slate-600 dark:text-[#9CA3AF] whitespace-nowrap">
                    {game.playerColor}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-medium capitalize">
                    <span
                      className={
                        game.playerResult === 'win'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : game.playerResult === 'loss'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-600 dark:text-[#9CA3AF]'
                      }
                    >
                      {game.playerResult}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
                    {game.playerRating}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-500 dark:text-[#8B949E] whitespace-nowrap">
                    {formatUnixDate(game.endTime)}
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openGameInReplay(game)}
                        aria-label={`Replay game against ${game.opponentUsername}`}
                        className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>Replay</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedGame(game)}
                        aria-label={`View PGN against ${game.opponentUsername}`}
                        className="p-1.5 rounded-md text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-[#1A1F27] cursor-pointer"
                      >
                        <FileCode2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                      {(game.url.startsWith('https://') || game.url.startsWith('http://')) && (
                        <a
                          href={game.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open game against ${game.opponentUsername} on Chess.com`}
                          className="p-1.5 rounded-md text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-[#1A1F27]"
                        >
                          <ExternalLink className="w-4 h-4" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-[#8B949E]">
          No games have been synced to Firestore yet. Click Sync Now to import your full
          Chess.com game history and PGNs.
        </div>
      )}

      <PgnViewerModal game={selectedGame} onClose={() => setSelectedGame(null)} />
    </section>
  );
}

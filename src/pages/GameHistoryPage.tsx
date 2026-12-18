import { useCallback, useEffect, useState } from 'react';
import type { QueryDocumentSnapshot } from 'firebase/firestore';
import { ExternalLink, FileCode2, Loader2, Play, RefreshCw } from 'lucide-react';
import { PgnViewerModal } from '../components/PgnViewerModal';
import { useAppContext } from '../context/AppContext';
import { fetchPaginatedGames } from '../firebase/firestoreService';
import type { GameTimeClass, StoredChessGame } from '../types/chess';
import { formatNumber, formatUnixDate } from '../utils/chessStats';
import { extractOpeningNameFromEcoUrl } from '../utils/gameNormalizer';

export function GameHistoryPage() {
  const {
    authUser,
    connectedUsername,
    totalImportedGames,
    syncStatus,
    startGameSync,
    setActiveRoute,
    openGameInReplay,
  } = useAppContext();

  const [games, setGames] = useState<StoredChessGame[]>([]);
  const [cursorDoc, setCursorDoc] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [formatFilter, setFormatFilter] = useState<'all' | GameTimeClass>('all');
  const [resultFilter, setResultFilter] = useState<'all' | 'win' | 'loss' | 'draw'>('all');
  const [selectedGame, setSelectedGame] = useState<StoredChessGame | null>(null);

  const loadInitialPage = useCallback(async () => {
    if (!authUser) return;
    setLoading(true);
    try {
      const res = await fetchPaginatedGames(authUser.uid, {
        pageSize: 25,
        chessUsername: connectedUsername,
      });
      setGames(res.games);
      setCursorDoc(res.lastDoc);
      setHasMore(res.hasMore);
    } finally {
      setLoading(false);
    }
  }, [authUser, connectedUsername]);

  useEffect(() => {
    void loadInitialPage();
  }, [loadInitialPage, syncStatus?.importedGamesCount]);

  const handleLoadMore = async () => {
    if (!authUser || !cursorDoc || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetchPaginatedGames(authUser.uid, {
        pageSize: 25,
        cursorDoc,
        chessUsername: connectedUsername,
      });
      setGames((prev) => {
        const seen = new Set(prev.map((g) => g.gameId));
        return [...prev, ...res.games.filter((g) => !seen.has(g.gameId))];
      });
      setCursorDoc(res.lastDoc);
      setHasMore(res.hasMore);
    } finally {
      setLoadingMore(false);
    }
  };

  const filteredGames = games.filter((g) => {
    if (formatFilter !== 'all' && g.timeClass !== formatFilter) return false;
    if (resultFilter !== 'all' && g.playerResult !== resultFilter) return false;
    return true;
  });

  if (!connectedUsername) {
    return (
      <div className="max-w-xl rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F3F5F7]">
          Connect a Chess.com Account First
        </h2>
        <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
          Connect your Chess.com username on the Dashboard to import and browse your full game
          history and PGNs.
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F3F5F7]">
            Imported Game History
          </h2>
          <p className="text-sm text-slate-500 dark:text-[#8B949E]">
            {formatNumber(totalImportedGames)} games stored in Firestore for {connectedUsername}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void startGameSync()}
          disabled={syncStatus?.status === 'syncing'}
          className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${syncStatus?.status === 'syncing' ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{syncStatus?.status === 'syncing' ? 'Syncing...' : 'Sync New Games'}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#13171D] border border-slate-200 dark:border-[#252B36]"
          role="group"
          aria-label="Filter by format"
        >
          {(['all', 'rapid', 'blitz', 'bullet', 'daily'] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setFormatFilter(fmt)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                formatFilter === fmt
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#13171D] border border-slate-200 dark:border-[#252B36]"
          role="group"
          aria-label="Filter by result"
        >
          {(['all', 'win', 'loss', 'draw'] as const).map((res) => (
            <button
              key={res}
              type="button"
              onClick={() => setResultFilter(res)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                resultFilter === res
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
              }`}
            >
              {res}
            </button>
          ))}
        </div>
      </div>

      {/* Paginated Games Table */}
      <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-[#8B949E]">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-500" aria-hidden="true" />
            <span>Loading imported games...</span>
          </div>
        ) : filteredGames.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#252B36] text-xs font-medium text-slate-500 dark:text-[#8B949E]">
                  <th className="py-3 px-5">Opponent</th>
                  <th className="py-3 px-4">Opening</th>
                  <th className="py-3 px-4">Format</th>
                  <th className="py-3 px-4">Color</th>
                  <th className="py-3 px-4">Result</th>
                  <th className="py-3 px-4 text-right">Rating</th>
                  <th className="py-3 px-4 text-right">Date</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E242E] text-sm">
                {filteredGames.map((game) => (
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
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-[#9CA3AF] max-w-[220px] truncate">
                      {extractOpeningNameFromEcoUrl(game.eco)}
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-700 dark:text-[#D1D5DB] whitespace-nowrap">
                      {game.timeClass}
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-600 dark:text-[#9CA3AF] whitespace-nowrap">
                      {game.playerColor}
                    </td>
                    <td className="py-3 px-4 font-medium capitalize whitespace-nowrap">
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
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openGameInReplay(game)}
                          className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                          <span>Replay</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedGame(game)}
                          className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#2A313D] text-xs font-medium text-slate-700 dark:text-[#D1D5DB] hover:border-emerald-500/40 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>PGN</span>
                        </button>
                        {(game.url.startsWith('https://') || game.url.startsWith('http://')) && (
                          <a
                            href={game.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open game against ${game.opponentUsername} on Chess.com`}
                            className="p-1.5 rounded-md text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400"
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
          <div className="p-10 text-center text-sm text-slate-500 dark:text-[#8B949E]">
            {games.length === 0
              ? 'No games imported yet. Click Sync New Games to download your Chess.com archive history.'
              : 'No loaded games match the current format/result filter.'}
          </div>
        )}
      </div>

      {hasMore && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void handleLoadMore()}
            disabled={loadingMore}
            className="h-10 px-5 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-white dark:bg-[#13171D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>{loadingMore ? 'Loading...' : 'Load More Games'}</span>
          </button>
        </div>
      )}

      <PgnViewerModal game={selectedGame} onClose={() => setSelectedGame(null)} />
    </div>
  );
}

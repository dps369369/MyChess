import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  ExternalLink,
  FlipVertical2,
  Pause,
  Play,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Chessboard } from 'react-chessboard';
import { BOARD_THEMES, CapturedPieceGlyph, getPiecesForStyle } from '../components/ChessPieceStyles';
import { useAppContext } from '../context/AppContext';
import type {
  BoardThemeId,
  PieceStyleId,
  PlaybackSpeedOption,
  StoredChessGame,
} from '../types/chess';
import { playChessMoveSound, type ChessSoundType } from '../utils/chessSounds';
import {
  getActiveClocksAtPly,
  parsePgnForReplay,
  type CapturedPieceSymbol,
  type ReplayMoveFrame,
} from '../utils/pgnReplay';

function resolveFrameSound(frame: ReplayMoveFrame): ChessSoundType {
  if (frame.isCheckmate) return 'gameEnd';
  if (frame.isCheck) return 'check';
  if (frame.isCastle) return 'castle';
  if (frame.isCapture) return 'capture';
  return 'move';
}

const SPEED_OPTIONS: PlaybackSpeedOption[] = [0.5, 1, 1.5, 2];

interface MoveRow {
  moveNumber: number;
  white?: ReplayMoveFrame;
  black?: ReplayMoveFrame;
}

function PlayerBar({
  name,
  rating,
  avatarUrl,
  sideColor,
  isTurn,
  clock,
  capturedSymbols,
  capturedPieceColor,
  materialAdvantage,
  pieceStyle,
}: {
  name: string;
  rating: number | null;
  avatarUrl?: string | null;
  sideColor: 'white' | 'black';
  isTurn: boolean;
  clock: string | null;
  capturedSymbols: CapturedPieceSymbol[];
  capturedPieceColor: 'w' | 'b';
  materialAdvantage: number;
  pieceStyle: PieceStyleId;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D]">
      <div className="flex items-center gap-2.5 min-w-0">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={name}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-[#2A313D] shrink-0"
          />
        ) : (
          <div
            className={`w-9 h-9 rounded-lg border flex items-center justify-center text-xs font-semibold shrink-0 ${
              sideColor === 'white'
                ? 'bg-slate-100 border-slate-300 text-slate-800'
                : 'bg-[#1D222B] border-[#323A47] text-slate-100'
            }`}
          >
            {name.slice(0, 2).toUpperCase()}
          </div>
        )}

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-xs border shrink-0 ${
                sideColor === 'white'
                  ? 'bg-white border-slate-400'
                  : 'bg-slate-900 border-slate-600'
              }`}
            />
            <span className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7] truncate">
              {name}
            </span>
            {rating !== null && rating > 0 && (
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-[#8B949E] shrink-0">
                ({rating})
              </span>
            )}
          </div>

          <div className="mt-0.5 flex items-center gap-1.5 min-h-[18px]">
            {capturedSymbols.length > 0 && (
              <div className="flex items-center">
                {capturedSymbols.slice(0, 12).map((sym, idx) => (
                  <CapturedPieceGlyph
                    key={`${sym}-${idx}`}
                    symbol={sym}
                    pieceColor={capturedPieceColor}
                    pieceStyle={pieceStyle}
                  />
                ))}
              </div>
            )}
            {materialAdvantage > 0 && (
              <span className="text-[11px] font-mono-tabular font-semibold text-slate-600 dark:text-[#9CA3AF]">
                +{materialAdvantage}
              </span>
            )}
          </div>
        </div>
      </div>

      {clock && (
        <div
          className={`px-3 py-1.5 rounded-lg border font-mono-tabular text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 ${
            isTurn
              ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
              : 'border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-slate-600 dark:text-[#9CA3AF]'
          }`}
        >
          <Clock className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
          <span>{clock}</span>
        </div>
      )}
    </div>
  );
}

export function GameReplayPage() {
  const {
    connectedUsername,
    accountData,
    recentGames,
    allGames,
    selectedReplayGame,
    setSelectedReplayGame,
    boardSettings,
    updateBoardSettings,
    setActiveRoute,
  } = useAppContext();

  // Pick selected game or fallback cleanly to most recent imported game
  const availableGames: StoredChessGame[] = useMemo(() => {
    const merged = new Map<string, StoredChessGame>();
    if (selectedReplayGame) merged.set(selectedReplayGame.gameId, selectedReplayGame);
    for (const g of recentGames) merged.set(g.gameId, g);
    for (const g of allGames.slice(0, 50)) merged.set(g.gameId, g);
    return Array.from(merged.values()).sort((a, b) => b.endTime - a.endTime);
  }, [allGames, recentGames, selectedReplayGame]);

  const activeGame = selectedReplayGame ?? availableGames[0] ?? null;

  const parsed = useMemo(
    () => (activeGame ? parsePgnForReplay(activeGame.pgn, activeGame) : null),
    [activeGame],
  );

  const [currentPly, setCurrentPly] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [boardOrientation, setBoardOrientation] = useState<'white' | 'black'>('white');
  const [showCustomize, setShowCustomize] = useState<boolean>(false);
  const activeMoveRef = useRef<HTMLButtonElement | null>(null);

  // Reset ply & auto-orient whenever activeGame changes
  useEffect(() => {
    if (!activeGame) return;
    setCurrentPly(0);
    setIsPlaying(false);
    setBoardOrientation(activeGame.playerColor === 'black' ? 'black' : 'white');
  }, [activeGame]);

  const totalMoves = parsed?.frames.length ?? 0;

  const jumpToPly = useCallback(
    (nextPly: number, options?: { playAudio?: boolean }) => {
      const clamped = Math.max(0, Math.min(totalMoves, nextPly));
      setCurrentPly((prev) => {
        if (options?.playAudio && clamped !== prev && clamped > 0 && parsed?.frames[clamped - 1]) {
          playChessMoveSound(
            resolveFrameSound(parsed.frames[clamped - 1]),
            boardSettings.soundEnabled,
          );
        }
        return clamped;
      });
    },
    [boardSettings.soundEnabled, parsed, totalMoves],
  );

  // Auto-playback interval
  useEffect(() => {
    if (!isPlaying || !parsed || !parsed.ok) return;
    if (currentPly >= parsed.frames.length) {
      setIsPlaying(false);
      return;
    }

    const delayMs = Math.round(950 / boardSettings.playbackSpeed);
    const timer = window.setTimeout(() => {
      const nextPly = currentPly + 1;
      const nextFrame = parsed.frames[nextPly - 1];
      if (nextFrame) {
        playChessMoveSound(resolveFrameSound(nextFrame), boardSettings.soundEnabled);
      }
      setCurrentPly(nextPly);
      if (nextPly >= parsed.frames.length) {
        setIsPlaying(false);
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [boardSettings.playbackSpeed, boardSettings.soundEnabled, currentPly, isPlaying, parsed]);

  // Auto-scroll active move inside move list container
  useEffect(() => {
    if (activeMoveRef.current) {
      activeMoveRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [currentPly]);

  // Keyboard shortcuts (ArrowLeft, ArrowRight, Home, End, Space)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!parsed || !parsed.ok) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        jumpToPly(currentPly - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        jumpToPly(currentPly + 1, { playAudio: true });
      } else if (e.key === 'Home') {
        e.preventDefault();
        setIsPlaying(false);
        jumpToPly(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setIsPlaying(false);
        jumpToPly(parsed.frames.length);
      } else if (e.key === ' ') {
        e.preventDefault();
        if (currentPly >= parsed.frames.length) {
          setCurrentPly(0);
          setIsPlaying(true);
        } else {
          setIsPlaying((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPly, jumpToPly, parsed]);

  const moveRows = useMemo<MoveRow[]>(() => {
    if (!parsed) return [];
    const rows: MoveRow[] = [];
    for (const f of parsed.frames) {
      const existing = rows[rows.length - 1];
      if (f.color === 'w' || !existing || existing.moveNumber !== f.moveNumber) {
        rows.push({
          moveNumber: f.moveNumber,
          ...(f.color === 'w' ? { white: f } : { black: f }),
        });
      } else {
        existing.black = f;
      }
    }
    return rows;
  }, [parsed]);

  if (!connectedUsername) {
    return (
      <div className="max-w-xl rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F3F5F7]">
          Connect a Chess.com Account First
        </h2>
        <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
          Connect your Chess.com username and import your games to replay them move by move on the
          interactive chessboard.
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

  if (!activeGame || !parsed) {
    return (
      <div className="max-w-xl rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F3F5F7]">
          No Imported Games Selected
        </h2>
        <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
          Sync your Chess.com games from the Dashboard or Game History, then click Replay on any
          game to open it here.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveRoute('game-history')}
            className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
          >
            Browse Game History
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('dashboard')}
            className="h-10 px-4 rounded-lg border border-slate-200 dark:border-[#2A313D] text-xs font-medium text-slate-700 dark:text-[#D1D5DB] cursor-pointer"
          >
            Dashboard
          </button>
        </div>
      </div>
    );
  }

  const activeFrame = currentPly > 0 ? parsed.frames[currentPly - 1] ?? null : null;
  const currentFen = activeFrame ? activeFrame.fen : parsed.initialFen;
  const currentMaterial = activeFrame ? activeFrame.material : parsed.initialMaterial;
  const clocks = getActiveClocksAtPly(
    parsed.frames,
    currentPly,
    parsed.metadata.initialWhiteClock,
    parsed.metadata.initialBlackClock,
  );

  const boardPalette = BOARD_THEMES[boardSettings.boardTheme];
  const squareStyles: Record<string, React.CSSProperties> = {};
  if (boardSettings.highlightLastMove && activeFrame) {
    squareStyles[activeFrame.from] = { backgroundColor: boardPalette.highlightSquare };
    squareStyles[activeFrame.to] = { backgroundColor: boardPalette.highlightSquare };
  }
  if (activeFrame?.isCheck && activeFrame.checkKingSquare) {
    squareStyles[activeFrame.checkKingSquare] = {
      background:
        'radial-gradient(circle, rgba(239, 68, 68, 0.88) 0%, rgba(220, 38, 38, 0.65) 55%, rgba(185, 28, 28, 0.1) 100%)',
    };
  }

  const userIsWhite = activeGame.playerColor === 'white';
  const userAvatar = accountData?.profile.avatar ?? null;

  const whiteInfo = {
    name: parsed.metadata.whiteName,
    rating: parsed.metadata.whiteRating,
    avatarUrl: userIsWhite ? userAvatar : null,
    sideColor: 'white' as const,
    clock: clocks.whiteClock,
    capturedSymbols: currentMaterial.capturedByWhite,
    capturedPieceColor: 'b' as const,
    materialAdvantage: currentMaterial.advantage > 0 ? currentMaterial.advantage : 0,
    isTurn: currentFen.split(' ')[1] === 'w' && currentPly < parsed.frames.length,
  };

  const blackInfo = {
    name: parsed.metadata.blackName,
    rating: parsed.metadata.blackRating,
    avatarUrl: !userIsWhite ? userAvatar : null,
    sideColor: 'black' as const,
    clock: clocks.blackClock,
    capturedSymbols: currentMaterial.capturedByBlack,
    capturedPieceColor: 'w' as const,
    materialAdvantage: currentMaterial.advantage < 0 ? Math.abs(currentMaterial.advantage) : 0,
    isTurn: currentFen.split(' ')[1] === 'b' && currentPly < parsed.frames.length,
  };

  const topPlayer = boardOrientation === 'white' ? blackInfo : whiteInfo;
  const bottomPlayer = boardOrientation === 'white' ? whiteInfo : blackInfo;

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Back to History, Quick Game Switcher & Board Customize */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setActiveRoute('game-history')}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>History</span>
          </button>

          {availableGames.length > 1 && (
            <select
              aria-label="Switch imported game to replay"
              value={activeGame.gameId}
              onChange={(e) => {
                const chosen = availableGames.find((g) => g.gameId === e.target.value);
                if (chosen) setSelectedReplayGame(chosen);
              }}
              className="h-9 max-w-[260px] sm:max-w-xs px-3 rounded-lg border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] text-xs font-medium text-slate-900 dark:text-[#F3F5F7] truncate cursor-pointer"
            >
              {availableGames.map((g) => (
                <option key={g.gameId} value={g.gameId}>
                  vs {g.opponentUsername} ({g.opponentRating}) · {g.timeClass} · {g.playerResult.toUpperCase()}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'))
            }
            aria-label="Flip chessboard"
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FlipVertical2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
            <span>Flip Board</span>
          </button>

          <button
            type="button"
            onClick={() =>
              void updateBoardSettings({ soundEnabled: !boardSettings.soundEnabled })
            }
            aria-label={boardSettings.soundEnabled ? 'Mute move sounds' : 'Enable move sounds'}
            className="w-9 h-9 rounded-lg border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] flex items-center justify-center text-slate-600 dark:text-[#9CA3AF] cursor-pointer"
          >
            {boardSettings.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-500" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowCustomize((prev) => !prev)}
            aria-expanded={showCustomize}
            className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              showCustomize
                ? 'border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                : 'border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] text-slate-700 dark:text-[#D1D5DB]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Customize</span>
          </button>
        </div>
      </div>

      {/* Inline Board Customization Drawer */}
      {showCustomize && (
        <section
          aria-label="Board customization settings"
          className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
              Board & Replay Customization
            </h3>
            <button
              type="button"
              onClick={() => setShowCustomize(false)}
              aria-label="Close board customization"
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#1A1F27] text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-2">
                Board Theme
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
                  const pal = BOARD_THEMES[id];
                  const active = boardSettings.boardTheme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => void updateBoardSettings({ boardTheme: id })}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 cursor-pointer ${
                        active
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'border-slate-200 dark:border-[#2A313D] text-slate-700 dark:text-[#D1D5DB]'
                      }`}
                    >
                      <span className="inline-flex rounded-xs overflow-hidden border border-black/15 shrink-0">
                        <span
                          className="w-2.5 h-2.5"
                          style={{ backgroundColor: pal.lightSquare }}
                        />
                        <span
                          className="w-2.5 h-2.5"
                          style={{ backgroundColor: pal.darkSquare }}
                        />
                      </span>
                      <span className="truncate">{pal.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-2">
                Piece Style
              </p>
              <div className="inline-flex w-full gap-1 p-1 rounded-lg bg-slate-50 dark:bg-[#0B0E11] border border-slate-200 dark:border-[#252B36]">
                {(['neo', 'classic', 'minimal'] as PieceStyleId[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => void updateBoardSettings({ pieceStyle: style })}
                    className={`flex-1 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                      boardSettings.pieceStyle === style
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-[#9CA3AF]'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-2">
                Playback Speed
              </p>
              <div className="inline-flex w-full gap-1 p-1 rounded-lg bg-slate-50 dark:bg-[#0B0E11] border border-slate-200 dark:border-[#252B36]">
                {SPEED_OPTIONS.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => void updateBoardSettings({ playbackSpeed: spd })}
                    className={`flex-1 py-1.5 rounded-md text-xs font-mono-tabular font-medium cursor-pointer ${
                      boardSettings.playbackSpeed === spd
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-[#9CA3AF]'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-medium text-slate-500 dark:text-[#8B949E]">Visual Options</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: 'showCoordinates' as const, label: 'Coordinates' },
                  { key: 'highlightLastMove' as const, label: 'Last Move' },
                  { key: 'animateMoves' as const, label: 'Animations' },
                  { key: 'soundEnabled' as const, label: 'Sounds' },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="inline-flex items-center gap-1.5 text-slate-700 dark:text-[#D1D5DB] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={boardSettings[opt.key]}
                      onChange={(e) =>
                        void updateBoardSettings({ [opt.key]: e.target.checked })
                      }
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {!parsed.ok && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300"
        >
          {parsed.error || 'PGN notation could not be parsed cleanly for this game.'}
        </div>
      )}

      {/* Chess.com-style Main Two-Column Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
        {/* Left: Player Bars + Interactive 8x8 Board + Replay Bar */}
        <div className="w-full max-w-[580px] mx-auto space-y-2.5">
          <PlayerBar {...topPlayer} pieceStyle={boardSettings.pieceStyle} />

          <div className="rounded-lg overflow-hidden shadow-lg border border-slate-300 dark:border-[#252B36]">
            <Chessboard
              options={{
                id: 'my-chess-replay-board',
                position: currentFen,
                boardOrientation,
                pieces: getPiecesForStyle(boardSettings.pieceStyle),
                squareStyles,
                lightSquareStyle: { backgroundColor: boardPalette.lightSquare },
                darkSquareStyle: { backgroundColor: boardPalette.darkSquare },
                lightSquareNotationStyle: { color: boardPalette.lightNotationColor },
                darkSquareNotationStyle: { color: boardPalette.darkNotationColor },
                showNotation: boardSettings.showCoordinates,
                showAnimations: boardSettings.animateMoves,
                animationDurationInMs: boardSettings.animateMoves ? 160 : 0,
                allowDragging: false,
                allowDrawingArrows: true,
              }}
            />
          </div>

          <PlayerBar {...bottomPlayer} pieceStyle={boardSettings.pieceStyle} />

          {/* Replay Controls Bar */}
          <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  jumpToPly(0);
                }}
                disabled={currentPly === 0}
                aria-label="First move (Home)"
                title="First move (Home)"
                className="w-10 h-10 rounded-lg border border-slate-200 dark:border-[#2A313D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] flex items-center justify-center text-slate-700 dark:text-[#D1D5DB] disabled:opacity-40 cursor-pointer"
              >
                <ChevronsLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  jumpToPly(currentPly - 1);
                }}
                disabled={currentPly === 0}
                aria-label="Previous move (Left Arrow)"
                title="Previous move (Left Arrow)"
                className="w-10 h-10 rounded-lg border border-slate-200 dark:border-[#2A313D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] flex items-center justify-center text-slate-700 dark:text-[#D1D5DB] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (currentPly >= parsed.frames.length) {
                    setCurrentPly(0);
                    setIsPlaying(true);
                  } else {
                    setIsPlaying((prev) => !prev);
                  }
                }}
                disabled={parsed.frames.length === 0}
                aria-label={isPlaying ? 'Pause replay (Space)' : 'Play replay (Space)'}
                title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                className="w-12 h-10 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  jumpToPly(currentPly + 1, { playAudio: true });
                }}
                disabled={currentPly >= parsed.frames.length}
                aria-label="Next move (Right Arrow)"
                title="Next move (Right Arrow)"
                className="w-10 h-10 rounded-lg border border-slate-200 dark:border-[#2A313D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] flex items-center justify-center text-slate-700 dark:text-[#D1D5DB] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  jumpToPly(parsed.frames.length);
                }}
                disabled={currentPly >= parsed.frames.length}
                aria-label="Last move (End)"
                title="Last move (End)"
                className="w-10 h-10 rounded-lg border border-slate-200 dark:border-[#2A313D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] flex items-center justify-center text-slate-700 dark:text-[#D1D5DB] disabled:opacity-40 cursor-pointer"
              >
                <ChevronsRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-[#8B949E]">
                Move {currentPly}/{parsed.frames.length}
              </span>
              <select
                aria-label="Replay playback speed"
                value={boardSettings.playbackSpeed}
                onChange={(e) =>
                  void updateBoardSettings({
                    playbackSpeed: Number(e.target.value) as PlaybackSpeedOption,
                  })
                }
                className="h-9 px-2 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-xs font-mono-tabular text-slate-900 dark:text-[#F3F5F7] cursor-pointer"
              >
                {SPEED_OPTIONS.map((spd) => (
                  <option key={spd} value={spd}>
                    {spd}x
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Right Panel: Game Metadata + Chess.com Two-Column Move List */}
        <div className="space-y-4">
          {/* Game Information Card */}
          <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-4 sm:p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                  {parsed.metadata.openingName}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-[#8B949E]">
                  {parsed.metadata.ecoCode ? `ECO ${parsed.metadata.ecoCode} · ` : ''}
                  {parsed.metadata.timeControl} · {parsed.metadata.dateLabel}
                </p>
              </div>
              <span className="text-xs font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                {parsed.metadata.result}
              </span>
            </div>

            <div className="pt-2.5 border-t border-slate-100 dark:border-[#1E242E] space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-[#8B949E]">Termination</span>
                <span className="text-slate-800 dark:text-[#E5E7EB] text-right truncate max-w-[230px]">
                  {parsed.metadata.termination}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-[#8B949E]">Your Result</span>
                <span
                  className={`font-semibold capitalize ${
                    activeGame.playerResult === 'win'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : activeGame.playerResult === 'loss'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-600 dark:text-[#9CA3AF]'
                  }`}
                >
                  {activeGame.playerResult} as {activeGame.playerColor}
                </span>
              </div>
            </div>

            {(activeGame.url.startsWith('https://') || activeGame.url.startsWith('http://')) && (
              <a
                href={activeGame.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] hover:border-emerald-500/40 text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                <span>View Original Game on Chess.com</span>
              </a>
            )}
          </section>

          {/* Two-Column Move List */}
          <section className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-[#252B36] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
                Move History
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-[#8B949E]">
                Arrow keys or click any move
              </span>
            </div>

            {moveRows.length > 0 ? (
              <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100 dark:divide-[#1E242E]">
                {moveRows.map((row) => (
                  <div
                    key={row.moveNumber}
                    className="grid grid-cols-[44px_1fr_1fr] items-center text-xs font-mono-tabular"
                  >
                    <span className="py-2 px-3 text-slate-400 dark:text-[#6B7280] select-none bg-slate-50/70 dark:bg-[#0B0E11]/40">
                      {row.moveNumber}.
                    </span>

                    {row.white ? (
                      <button
                        ref={currentPly === row.white.ply ? activeMoveRef : undefined}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          jumpToPly(row.white!.ply, { playAudio: true });
                        }}
                        className={`py-2 px-3 text-left font-medium transition-colors cursor-pointer flex items-center justify-between ${
                          currentPly === row.white.ply
                            ? 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300 font-semibold'
                            : 'text-slate-800 dark:text-[#E5E7EB] hover:bg-slate-50 dark:hover:bg-[#1A1F27]'
                        }`}
                      >
                        <span>{row.white.san}</span>
                        {row.white.clock && (
                          <span className="text-[10px] text-slate-400 dark:text-[#6B7280]">
                            {row.white.clock}
                          </span>
                        )}
                      </button>
                    ) : (
                      <span className="py-2 px-3 text-slate-400">...</span>
                    )}

                    {row.black ? (
                      <button
                        ref={currentPly === row.black.ply ? activeMoveRef : undefined}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          jumpToPly(row.black!.ply, { playAudio: true });
                        }}
                        className={`py-2 px-3 text-left font-medium transition-colors cursor-pointer flex items-center justify-between ${
                          currentPly === row.black.ply
                            ? 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300 font-semibold'
                            : 'text-slate-800 dark:text-[#E5E7EB] hover:bg-slate-50 dark:hover:bg-[#1A1F27]'
                        }`}
                      >
                        <span>{row.black.san}</span>
                        {row.black.clock && (
                          <span className="text-[10px] text-slate-400 dark:text-[#6B7280]">
                            {row.black.clock}
                          </span>
                        )}
                      </button>
                    ) : (
                      <span className="py-2 px-3" />
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-[#8B949E]">
                No playable moves found in this game&apos;s PGN.
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

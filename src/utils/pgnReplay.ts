import { Chess, type Color, type PieceSymbol } from 'chess.js';
import type { StoredChessGame } from '../types/chess';
import { extractOpeningNameFromEcoUrl } from './gameNormalizer';

export type CapturedPieceSymbol = Exclude<PieceSymbol, 'k'>;

export interface MaterialSnapshot {
  /** Pieces captured BY White (i.e. missing black pieces compared to start) */
  capturedByWhite: CapturedPieceSymbol[];
  /** Pieces captured BY Black (i.e. missing white pieces compared to start) */
  capturedByBlack: CapturedPieceSymbol[];
  /** Positive means White leads in material; negative means Black leads */
  advantage: number;
}

export interface ReplayMoveFrame {
  ply: number;
  moveNumber: number;
  color: Color;
  san: string;
  from: string;
  to: string;
  fen: string;
  beforeFen: string;
  isCapture: boolean;
  isCastle: boolean;
  isPromotion: boolean;
  isEnPassant: boolean;
  isCheck: boolean;
  isCheckmate: boolean;
  checkKingSquare: string | null;
  clock?: string;
  material: MaterialSnapshot;
}

export interface ParsedGameMetadata {
  whiteName: string;
  blackName: string;
  whiteRating: number | null;
  blackRating: number | null;
  result: string;
  openingName: string;
  ecoCode: string | null;
  termination: string;
  timeControl: string;
  dateLabel: string;
  initialWhiteClock?: string;
  initialBlackClock?: string;
}

export interface ParsedReplayTimeline {
  ok: boolean;
  error?: string;
  initialFen: string;
  frames: ReplayMoveFrame[];
  initialMaterial: MaterialSnapshot;
  metadata: ParsedGameMetadata;
}

const PIECE_VALUES: Record<CapturedPieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
};

const DISPLAY_ORDER: CapturedPieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];

function countPiecesOnBoard(chess: Chess): {
  w: Record<CapturedPieceSymbol, number>;
  b: Record<CapturedPieceSymbol, number>;
} {
  const counts = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0 },
  };
  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq || sq.type === 'k') continue;
      counts[sq.color][sq.type] += 1;
    }
  }
  return counts;
}

function computeMaterialFromPosition(
  chess: Chess,
  baseline: { w: Record<CapturedPieceSymbol, number>; b: Record<CapturedPieceSymbol, number> },
): MaterialSnapshot {
  const current = countPiecesOnBoard(chess);
  const capturedByWhite: CapturedPieceSymbol[] = [];
  const capturedByBlack: CapturedPieceSymbol[] = [];

  let whiteMaterial = 0;
  let blackMaterial = 0;

  for (const piece of DISPLAY_ORDER) {
    whiteMaterial += current.w[piece] * PIECE_VALUES[piece];
    blackMaterial += current.b[piece] * PIECE_VALUES[piece];

    const missingBlack = Math.max(0, baseline.b[piece] - current.b[piece]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(piece);

    const missingWhite = Math.max(0, baseline.w[piece] - current.w[piece]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(piece);
  }

  return {
    capturedByWhite,
    capturedByBlack,
    advantage: whiteMaterial - blackMaterial,
  };
}

export function extractClockFromComment(comment?: string): string | undefined {
  if (!comment) return undefined;
  const match = comment.match(/\[%clk\s+([0-9:.]+)\]/i);
  if (!match) return undefined;
  const raw = match[1];
  // Format "0:09:58.2" cleanly -> "9:58.2" if 0 hours
  const parts = raw.split(':');
  if (parts.length === 3 && parts[0] === '0') {
    const mins = String(Number(parts[1]));
    return `${mins}:${parts[2]}`;
  }
  return raw;
}

export function formatTimeControlLabel(tc?: string): string {
  if (!tc) return 'Not available';
  if (tc.includes('/')) {
    const sec = Number(tc.split('/')[1]);
    if (Number.isFinite(sec) && sec > 0) {
      const days = Math.round(sec / 86400);
      return days >= 1 ? `${days} day${days > 1 ? 's' : ''}/move` : tc;
    }
  }
  const [baseStr, incStr] = tc.split('+');
  const baseSec = Number(baseStr);
  if (!Number.isFinite(baseSec) || baseSec <= 0) return tc;
  const mins = baseSec >= 60 ? `${Math.floor(baseSec / 60)}` : `${baseSec}s`;
  const unit = baseSec >= 60 ? 'min' : '';
  if (incStr && Number(incStr) > 0) {
    return `${mins} + ${incStr}${unit ? '' : 's'}`;
  }
  return baseSec >= 60 ? `${mins} min` : tc;
}

export function parsePgnForReplay(
  pgnText: string,
  fallbackGame?: Partial<StoredChessGame>,
): ParsedReplayTimeline {
  const emptyMaterial: MaterialSnapshot = {
    capturedByWhite: [],
    capturedByBlack: [],
    advantage: 0,
  };

  const fallbackMeta: ParsedGameMetadata = {
    whiteName:
      fallbackGame?.playerColor === 'white'
        ? fallbackGame.chessUsername || 'White'
        : fallbackGame?.opponentUsername || 'White',
    blackName:
      fallbackGame?.playerColor === 'black'
        ? fallbackGame.chessUsername || 'Black'
        : fallbackGame?.opponentUsername || 'Black',
    whiteRating:
      fallbackGame?.playerColor === 'white'
        ? fallbackGame.playerRating ?? null
        : fallbackGame?.opponentRating ?? null,
    blackRating:
      fallbackGame?.playerColor === 'black'
        ? fallbackGame.playerRating ?? null
        : fallbackGame?.opponentRating ?? null,
    result: '*',
    openingName: extractOpeningNameFromEcoUrl(fallbackGame?.eco),
    ecoCode: null,
    termination: 'Not available',
    timeControl: formatTimeControlLabel(fallbackGame?.timeControl),
    dateLabel: fallbackGame?.endTime
      ? new Intl.DateTimeFormat('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }).format(new Date(fallbackGame.endTime * 1000))
      : 'Not available',
  };

  if (!pgnText || !pgnText.trim()) {
    return {
      ok: false,
      error: 'PGN notation is missing for this game.',
      initialFen: new Chess().fen(),
      frames: [],
      initialMaterial: emptyMaterial,
      metadata: fallbackMeta,
    };
  }

  try {
    const parser = new Chess();
    parser.loadPgn(pgnText, { strict: false });

    const headers = parser.getHeaders();
    const verboseMoves = parser.history({ verbose: true });
    const commentsByFen = new Map<string, string>();
    for (const c of parser.getComments()) {
      commentsByFen.set(c.fen, c.comment);
    }

    const customFen = headers.SetUp === '1' && headers.FEN ? headers.FEN : undefined;
    const initialFen =
      verboseMoves.length > 0
        ? verboseMoves[0].before
        : customFen || new Chess().fen();

    const replayBoard = new Chess();
    if (initialFen) {
      replayBoard.load(initialFen);
    }

    const baselineCounts = countPiecesOnBoard(replayBoard);
    const initialMaterial = computeMaterialFromPosition(replayBoard, baselineCounts);
    const frames: ReplayMoveFrame[] = [];

    for (let i = 0; i < verboseMoves.length; i++) {
      const m = verboseMoves[i];
      const beforeFen = replayBoard.fen();
      replayBoard.move({
        from: m.from,
        to: m.to,
        ...(m.promotion ? { promotion: m.promotion } : {}),
      });
      const afterFen = replayBoard.fen();
      const isCheck = replayBoard.inCheck();
      const isCheckmate = replayBoard.isCheckmate();
      const checkKingSquare = isCheck
        ? replayBoard.findPiece({ type: 'k', color: replayBoard.turn() })[0] ?? null
        : null;

      const comment = commentsByFen.get(afterFen) ?? commentsByFen.get(m.after);
      const clock = extractClockFromComment(comment);

      frames.push({
        ply: i + 1,
        moveNumber: Math.floor(i / 2) + 1,
        color: m.color,
        san: m.san,
        from: m.from,
        to: m.to,
        fen: afterFen,
        beforeFen,
        isCapture: m.flags.includes('c') || m.flags.includes('e'),
        isCastle: m.flags.includes('k') || m.flags.includes('q'),
        isPromotion: m.flags.includes('p'),
        isEnPassant: m.flags.includes('e'),
        isCheck,
        isCheckmate,
        checkKingSquare,
        ...(clock ? { clock } : {}),
        material: computeMaterialFromPosition(replayBoard, baselineCounts),
      });
    }

    const whiteEloNum = headers.WhiteElo ? Number(headers.WhiteElo) : NaN;
    const blackEloNum = headers.BlackElo ? Number(headers.BlackElo) : NaN;

    const ecoUrl = headers.ECOUrl || fallbackGame?.eco;
    const openingFromHeader = headers.Opening?.trim();
    const openingName =
      openingFromHeader ||
      extractOpeningNameFromEcoUrl(ecoUrl) ||
      'Not available';

    const firstWhiteClock = frames.find((f) => f.color === 'w' && f.clock)?.clock;
    const firstBlackClock = frames.find((f) => f.color === 'b' && f.clock)?.clock;

    return {
      ok: true,
      initialFen,
      frames,
      initialMaterial,
      metadata: {
        whiteName: headers.White && headers.White !== '?' ? headers.White : fallbackMeta.whiteName,
        blackName: headers.Black && headers.Black !== '?' ? headers.Black : fallbackMeta.blackName,
        whiteRating: Number.isFinite(whiteEloNum) ? whiteEloNum : fallbackMeta.whiteRating,
        blackRating: Number.isFinite(blackEloNum) ? blackEloNum : fallbackMeta.blackRating,
        result: headers.Result && headers.Result !== '?' ? headers.Result : fallbackMeta.result,
        openingName,
        ecoCode: headers.ECO && headers.ECO !== '?' ? headers.ECO : null,
        termination: headers.Termination || fallbackGame?.rawResult || 'Not available',
        timeControl: formatTimeControlLabel(headers.TimeControl || fallbackGame?.timeControl),
        dateLabel:
          headers.UTCDate && headers.UTCDate !== '????.??.??'
            ? headers.UTCDate.replace(/\./g, '-')
            : headers.Date && headers.Date !== '????.??.??'
              ? headers.Date.replace(/\./g, '-')
              : fallbackMeta.dateLabel,
        ...(firstWhiteClock ? { initialWhiteClock: firstWhiteClock } : {}),
        ...(firstBlackClock ? { initialBlackClock: firstBlackClock } : {}),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Unable to parse PGN: ${err.message}`
          : 'Unable to parse PGN for this game.',
      initialFen: new Chess().fen(),
      frames: [],
      initialMaterial: emptyMaterial,
      metadata: fallbackMeta,
    };
  }
}

export function getActiveClocksAtPly(
  frames: ReplayMoveFrame[],
  plyIndex: number,
  initialWhiteClock?: string,
  initialBlackClock?: string,
): { whiteClock: string | null; blackClock: string | null } {
  let whiteClock: string | null = initialWhiteClock ?? null;
  let blackClock: string | null = initialBlackClock ?? null;
  const maxIndex = Math.min(plyIndex - 1, frames.length - 1);

  for (let i = 0; i <= maxIndex; i++) {
    const f = frames[i];
    if (f.clock) {
      if (f.color === 'w') whiteClock = f.clock;
      else blackClock = f.clock;
    }
  }
  return { whiteClock, blackClock };
}

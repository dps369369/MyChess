import type {
  ChessComRawGame,
  GameTimeClass,
  RatingHistoryChartPoint,
  RatingSnapshot,
  StoredChessGame,
} from '../types/chess';

export function extractArchiveKey(archiveUrl: string): string | null {
  const match = archiveUrl.match(/\/games\/(\d{4})\/(\d{2})$/);
  if (!match) return null;
  return `${match[1]}/${match[2]}`;
}

export function getCurrentUtcArchiveKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${year}/${month}`;
}

export function deriveStableGameId(raw: ChessComRawGame): string {
  if (raw.uuid && /^[a-zA-Z0-9_-]{4,128}$/.test(raw.uuid)) {
    return raw.uuid;
  }
  if (raw.url) {
    const match = raw.url.match(/\/game\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_-]+)$/);
    if (match) {
      return `chesscom_${match[1]}_${match[2]}`.slice(0, 128);
    }
  }
  const fallback = `game_${raw.end_time ?? 0}_${raw.white?.username ?? 'w'}_${raw.black?.username ?? 'b'}`
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  return fallback;
}

export function mapChessComResult(rawResult?: string): 'win' | 'loss' | 'draw' {
  if (!rawResult) return 'loss';
  const normalized = rawResult.toLowerCase();
  if (normalized === 'win') {
    return 'win';
  }
  if (
    normalized === 'agreed' ||
    normalized === 'stalemate' ||
    normalized === 'repetition' ||
    normalized === 'insufficient' ||
    normalized === '50move' ||
    normalized === 'timevsinsufficient'
  ) {
    return 'draw';
  }
  return 'loss';
}

export function mapTimeClass(rawTimeClass?: string): GameTimeClass {
  if (
    rawTimeClass === 'rapid' ||
    rawTimeClass === 'blitz' ||
    rawTimeClass === 'bullet' ||
    rawTimeClass === 'daily'
  ) {
    return rawTimeClass;
  }
  return 'other';
}

export function normalizeChessComGame(
  raw: ChessComRawGame,
  chessUsername: string,
  archiveMonth: string,
  uid: string,
): StoredChessGame | null {
  if (
    !raw.url ||
    (!raw.url.startsWith('https://') && !raw.url.startsWith('http://')) ||
    typeof raw.end_time !== 'number'
  ) {
    return null;
  }

  const targetLower = chessUsername.trim().toLowerCase();
  const whiteUser = (raw.white?.username || '').trim();
  const blackUser = (raw.black?.username || '').trim();

  const isWhite = whiteUser.toLowerCase() === targetLower;
  const isBlack = blackUser.toLowerCase() === targetLower;

  if (!isWhite && !isBlack) {
    return null;
  }

  const playerSide = isWhite ? raw.white : raw.black;
  const opponentSide = isWhite ? raw.black : raw.white;

  const gameId = deriveStableGameId(raw);
  const eco = raw.eco ? raw.eco.slice(0, 256) : undefined;
  const pgn = (raw.pgn || '').slice(0, 65536);

  return {
    uid,
    gameId,
    chessUsername: targetLower,
    archiveMonth,
    url: raw.url.slice(0, 256),
    timeClass: mapTimeClass(raw.time_class),
    ...(raw.time_control ? { timeControl: String(raw.time_control).slice(0, 32) } : {}),
    ...(raw.rules ? { rules: String(raw.rules).slice(0, 32) } : {}),
    rated: Boolean(raw.rated),
    endTime: raw.end_time,
    playerColor: isWhite ? 'white' : 'black',
    playerRating: typeof playerSide?.rating === 'number' ? Math.max(0, Math.min(5000, playerSide.rating)) : 0,
    opponentUsername: (opponentSide?.username || 'Unknown').slice(0, 64),
    opponentRating:
      typeof opponentSide?.rating === 'number' ? Math.max(0, Math.min(5000, opponentSide.rating)) : 0,
    playerResult: mapChessComResult(playerSide?.result),
    ...(playerSide?.result ? { rawResult: String(playerSide.result).slice(0, 48) } : {}),
    ...(eco ? { eco } : {}),
    pgn,
  };
}

export function selectArchivesForSync(
  allArchiveUrls: string[],
  completedArchiveKeys: string[],
  currentUtcMonth: string = getCurrentUtcArchiveKey(),
): Array<{ url: string; key: string; year: string; month: string; isCurrentMonth: boolean }> {
  const completedSet = new Set(completedArchiveKeys);
  const parsed: Array<{ url: string; key: string; year: string; month: string; isCurrentMonth: boolean }> = [];

  for (const url of allArchiveUrls) {
    const key = extractArchiveKey(url);
    if (!key) continue;
    const [year, month] = key.split('/');
    const isCurrentMonth = key === currentUtcMonth;
    if (!completedSet.has(key) || isCurrentMonth) {
      parsed.push({ url, key, year, month, isCurrentMonth });
    }
  }

  // Import newest months first so recent games and charts appear right away,
  // while completedArchiveKeys prevents re-downloading historical months.
  return parsed.reverse();
}

export function extractOpeningNameFromEcoUrl(eco?: string): string {
  if (!eco) return 'Not available';
  const match = eco.match(/\/openings\/(.+)$/);
  if (!match) return eco;
  return match[1].replace(/-/g, ' ').replace(/\.\.\./g, '... ').slice(0, 80);
}

export function buildRatingHistorySeries(
  games: StoredChessGame[],
  snapshots: RatingSnapshot[],
): RatingHistoryChartPoint[] {
  if (games.length > 0) {
    // Group imported games by YYYY-MM-DD (using latest rating per timeClass on that day)
    const byDate = new Map<string, RatingHistoryChartPoint>();
    const sorted = [...games].sort((a, b) => a.endTime - b.endTime);

    for (const g of sorted) {
      if (g.timeClass === 'other' || g.playerRating <= 0) continue;
      const d = new Date(g.endTime * 1000);
      const dateKey = d.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
      }).format(d);

      const existing = byDate.get(dateKey) ?? {
        label,
        timestamp: g.endTime * 1000,
      };
      existing[g.timeClass] = g.playerRating;
      existing.timestamp = g.endTime * 1000;
      byDate.set(dateKey, existing);
    }

    const points = Array.from(byDate.values()).sort((a, b) => a.timestamp - b.timestamp);
    if (points.length > 0) {
      return points.slice(-60);
    }
  }

  // Fallback strictly to real captured Firestore rating snapshots (if games aren't imported yet)
  return [...snapshots]
    .sort((a, b) => a.capturedAt - b.capturedAt)
    .map((snap) => ({
      label: snap.dateKey.slice(5),
      timestamp: snap.capturedAt,
      ...(typeof snap.rapid === 'number' ? { rapid: snap.rapid } : {}),
      ...(typeof snap.blitz === 'number' ? { blitz: snap.blitz } : {}),
      ...(typeof snap.bullet === 'number' ? { bullet: snap.bullet } : {}),
      ...(typeof snap.daily === 'number' ? { daily: snap.daily } : {}),
    }));
}

import type { ChessAccountPayload, ChessComRawGame } from '../types/chess';
import { validateChessUsername } from '../utils/chessStats';

export class ChessServiceError extends Error {
  readonly code: 'INVALID_USERNAME' | 'NOT_FOUND' | 'RATE_LIMITED' | 'NETWORK_ERROR' | 'UPSTREAM_ERROR';

  constructor(
    code: 'INVALID_USERNAME' | 'NOT_FOUND' | 'RATE_LIMITED' | 'NETWORK_ERROR' | 'UPSTREAM_ERROR',
    message: string,
  ) {
    super(message);
    this.name = 'ChessServiceError';
    this.code = code;
  }
}

export async function fetchChessComAccount(
  rawUsername: string,
  signal?: AbortSignal,
): Promise<ChessAccountPayload> {
  const validation = validateChessUsername(rawUsername);
  if (!validation.valid) {
    throw new ChessServiceError(
      'INVALID_USERNAME',
      validation.error || 'Please enter a valid Chess.com username.',
    );
  }

  let response: Response;
  try {
    response = await fetch(`/api/chess/player/${encodeURIComponent(validation.normalized)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ChessServiceError(
      'NETWORK_ERROR',
      'Network error while connecting to the server. Please check your connection and try again.',
    );
  }

  if (!response.ok) {
    let serverError: { code?: ChessServiceError['code']; error?: string } = {};
    try {
      serverError = (await response.json()) as { code?: ChessServiceError['code']; error?: string };
    } catch {
      // Ignore JSON parse error
    }

    if (response.status === 404) {
      throw new ChessServiceError(
        'NOT_FOUND',
        serverError.error || `Chess.com player "${validation.normalized}" was not found.`,
      );
    }
    if (response.status === 400) {
      throw new ChessServiceError(
        'INVALID_USERNAME',
        serverError.error || 'Invalid Chess.com username format.',
      );
    }
    if (response.status === 429) {
      throw new ChessServiceError(
        'RATE_LIMITED',
        serverError.error || 'Chess.com API rate limit reached. Please try again in a moment.',
      );
    }

    throw new ChessServiceError(
      'UPSTREAM_ERROR',
      serverError.error || 'Unable to load Chess.com profile data right now.',
    );
  }

  return (await response.json()) as ChessAccountPayload;
}

export async function fetchChessComMonthGames(
  username: string,
  year: string,
  month: string,
  signal?: AbortSignal,
): Promise<{ archiveMonth: string; games: ChessComRawGame[] }> {
  const normalized = username.trim().toLowerCase();
  let response: Response;
  try {
    response = await fetch(
      `/api/chess/player/${encodeURIComponent(normalized)}/games/${encodeURIComponent(year)}/${encodeURIComponent(month)}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      },
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ChessServiceError(
      'NETWORK_ERROR',
      `Network error while downloading archive ${year}/${month}.`,
    );
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new ChessServiceError(
        'RATE_LIMITED',
        `Chess.com rate limit reached while fetching ${year}/${month}.`,
      );
    }
    throw new ChessServiceError(
      'UPSTREAM_ERROR',
      `Failed to fetch Chess.com archive ${year}/${month} (status ${response.status}).`,
    );
  }

  return (await response.json()) as { archiveMonth: string; games: ChessComRawGame[] };
}

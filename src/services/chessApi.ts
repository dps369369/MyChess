import type { ChessAccountPayload, ChessApiError } from '../types/chess';
import { validateChessUsername } from '../utils/chessStats';

export class ChessServiceError extends Error {
  readonly code: ChessApiError['code'];

  constructor(code: ChessApiError['code'], message: string) {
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
    let serverError: { code?: ChessApiError['code']; error?: string } = {};
    try {
      serverError = (await response.json()) as { code?: ChessApiError['code']; error?: string };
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

  const payload = (await response.json()) as ChessAccountPayload;
  return payload;
}

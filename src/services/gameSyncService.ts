import { ChessServiceError, fetchChessComMonthGames } from './chessApi';
import {
  batchCreateNewGames,
  fetchTotalImportedGamesCount,
  getExistingGameIdsForMonth,
  saveSyncStatusDoc,
} from '../firebase/firestoreService';
import type { StoredChessGame, SyncStatusState } from '../types/chess';
import {
  getCurrentUtcArchiveKey,
  normalizeChessComGame,
  selectArchivesForSync,
} from '../utils/gameNormalizer';

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

async function fetchMonthWithRetry(
  username: string,
  year: string,
  month: string,
  signal?: AbortSignal,
) {
  let attempt = 0;
  while (attempt < 3) {
    try {
      return await fetchChessComMonthGames(username, year, month, signal);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      if (err instanceof ChessServiceError && err.code === 'RATE_LIMITED' && attempt < 2) {
        attempt += 1;
        await sleep(1500 * attempt, signal);
        continue;
      }
      throw err;
    }
  }
  throw new ChessServiceError('RATE_LIMITED', 'Chess.com rate limit exceeded after retries.');
}

export interface SyncGamesOptions {
  uid: string;
  chessUsername: string;
  archiveUrls: string[];
  previousSyncStatus: SyncStatusState | null;
  onProgress: (nextStatus: SyncStatusState, newlyAddedGames: StoredChessGame[]) => void;
  signal?: AbortSignal;
}

export async function runIncrementalGameSync({
  uid,
  chessUsername,
  archiveUrls,
  previousSyncStatus,
  onProgress,
  signal,
}: SyncGamesOptions): Promise<SyncStatusState> {
  const normalizedUsername = chessUsername.trim().toLowerCase();
  const isSameAccount =
    previousSyncStatus?.chessUsername?.toLowerCase() === normalizedUsername;

  const baseCompletedKeys = isSameAccount
    ? [...(previousSyncStatus?.completedArchiveKeys ?? [])]
    : [];
  let lastImportedEndTime = isSameAccount ? previousSyncStatus?.lastImportedEndTime ?? 0 : 0;
  let totalImported = isSameAccount
    ? await fetchTotalImportedGamesCount(uid, normalizedUsername)
    : await fetchTotalImportedGamesCount(uid, normalizedUsername);

  const currentUtcMonth = getCurrentUtcArchiveKey();
  const pendingArchives = selectArchivesForSync(archiveUrls, baseCompletedKeys, currentUtcMonth);

  const completedSet = new Set(baseCompletedKeys);
  let state: SyncStatusState = {
    uid,
    chessUsername: normalizedUsername,
    status: 'syncing',
    totalArchives: archiveUrls.length,
    completedArchivesCount: completedSet.size,
    completedArchiveKeys: Array.from(completedSet),
    importedGamesCount: totalImported,
    ...(previousSyncStatus?.lastSyncedAt ? { lastSyncedAt: previousSyncStatus.lastSyncedAt } : {}),
    ...(lastImportedEndTime > 0 ? { lastImportedEndTime } : {}),
  };

  onProgress(state, []);
  await saveSyncStatusDoc(uid, state);

  try {
    for (let i = 0; i < pendingArchives.length; i += 1) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      const target = pendingArchives[i];
      state = {
        ...state,
        status: 'syncing',
        currentArchiveLabel: target.key,
      };
      onProgress(state, []);

      // Sequential API request + polite delay to respect Chess.com public API limits
      if (i > 0) {
        await sleep(220, signal);
      }

      const [{ games: rawGames }, existingIds] = await Promise.all([
        fetchMonthWithRetry(normalizedUsername, target.year, target.month, signal),
        getExistingGameIdsForMonth(uid, target.key),
      ]);

      const normalizedGames: StoredChessGame[] = [];
      for (const raw of rawGames) {
        const normalized = normalizeChessComGame(raw, normalizedUsername, target.key, uid);
        if (!normalized) continue;
        // Duplicate prevention: skip any gameId already stored in Firestore
        if (existingIds.has(normalized.gameId)) continue;
        existingIds.add(normalized.gameId);
        normalizedGames.push(normalized);
        if (normalized.endTime > lastImportedEndTime) {
          lastImportedEndTime = normalized.endTime;
        }
      }

      if (normalizedGames.length > 0) {
        const writtenCount = await batchCreateNewGames(uid, normalizedGames);
        totalImported += writtenCount;
      }

      // Mark completed past months permanently; keep current month re-syncable for new games
      if (!target.isCurrentMonth) {
        completedSet.add(target.key);
      }

      state = {
        uid,
        chessUsername: normalizedUsername,
        status: 'syncing',
        totalArchives: archiveUrls.length,
        completedArchivesCount: completedSet.size,
        completedArchiveKeys: Array.from(completedSet).slice(-300),
        importedGamesCount: totalImported,
        lastSyncedAt: Date.now(),
        ...(lastImportedEndTime > 0 ? { lastImportedEndTime } : {}),
        currentArchiveLabel: target.key,
      };

      await saveSyncStatusDoc(uid, state);
      onProgress(state, normalizedGames);
    }

    const finishedState: SyncStatusState = {
      uid,
      chessUsername: normalizedUsername,
      status: 'completed',
      totalArchives: archiveUrls.length,
      completedArchivesCount: completedSet.size,
      completedArchiveKeys: Array.from(completedSet).slice(-300),
      importedGamesCount: totalImported,
      lastSyncedAt: Date.now(),
      ...(lastImportedEndTime > 0 ? { lastImportedEndTime } : {}),
    };

    await saveSyncStatusDoc(uid, finishedState);
    onProgress(finishedState, []);
    return finishedState;
  } catch (err) {
    const isAborted = err instanceof DOMException && err.name === 'AbortError';
    const errorMessage = isAborted
      ? 'Sync paused. You can resume from the last completed archive.'
      : err instanceof Error
        ? err.message
        : 'Synchronization interrupted.';

    const interruptedState: SyncStatusState = {
      uid,
      chessUsername: normalizedUsername,
      status: isAborted ? 'paused' : 'error',
      totalArchives: archiveUrls.length,
      completedArchivesCount: completedSet.size,
      completedArchiveKeys: Array.from(completedSet).slice(-300),
      importedGamesCount: totalImported,
      ...(state.lastSyncedAt ? { lastSyncedAt: state.lastSyncedAt } : {}),
      ...(lastImportedEndTime > 0 ? { lastImportedEndTime } : {}),
      lastError: errorMessage.slice(0, 300),
    };

    try {
      await saveSyncStatusDoc(uid, interruptedState);
    } catch {
      // Avoid masking original error
    }
    onProgress(interruptedState, []);
    return interruptedState;
  }
}

import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './config';
import type {
  AnalyticsDateRangePreset,
  AnalyticsModeFilter,
  AuthUserSummary,
  BoardThemeId,
  CachedAnalyticsSummary,
  ChessAccountPayload,
  PieceStyleId,
  PlaybackSpeedOption,
  RankingSnapshot,
  RatingSnapshot,
  StoredChessGame,
  SyncStatusState,
  UserPreferences,
} from '../types/chess';
import {
  APP_VERSION,
  DEFAULT_COUNTRY,
  DEFAULT_OPPONENT_RATING_THRESHOLD,
  DEFAULT_SYNC_INTERVAL_MINUTES,
} from '../types/chess';

export interface HydratedFirestoreUserState {
  activeChessUsername: string | null;
  preferences: UserPreferences;
  syncStatus: SyncStatusState | null;
  recentGames: StoredChessGame[];
  totalImportedGames: number;
  ratingSnapshots: RatingSnapshot[];
  rankingSnapshots: RankingSnapshot[];
  cachedChessAccountPayload: ChessAccountPayload | null;
  analyticsSummary: CachedAnalyticsSummary | null;
}

function clampString(val: string | undefined | null, maxLen: number): string | undefined {
  if (!val) return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

export async function ensureUserDocuments(user: AuthUserSummary): Promise<void> {
  const uid = user.uid;
  const rootPath = `users/${uid}`;
  try {
    const rootRef = doc(db, 'users', uid);
    const rootSnap = await getDoc(rootRef);
    if (!rootSnap.exists()) {
      await setDoc(rootRef, {
        uid,
        appVersion: APP_VERSION,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (rootSnap.data()?.appVersion !== APP_VERSION) {
      await updateDoc(rootRef, {
        appVersion: APP_VERSION,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, rootPath);
  }

  const profilePath = `users/${uid}/profile/main`;
  try {
    const profileRef = doc(db, 'users', uid, 'profile', 'main');
    const profileSnap = await getDoc(profileRef);
    const safeName = (user.displayName || 'Chess Player').slice(0, 120);
    const safeEmail = (user.email || '').slice(0, 254);
    const safePhoto = clampString(user.photoURL, 512);

    if (!profileSnap.exists()) {
      await setDoc(profileRef, {
        uid,
        displayName: safeName,
        email: safeEmail,
        ...(safePhoto ? { photoURL: safePhoto } : {}),
        defaultCountry: DEFAULT_COUNTRY,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = profileSnap.data();
      if (
        existing.displayName !== safeName ||
        existing.email !== safeEmail ||
        (safePhoto && existing.photoURL !== safePhoto)
      ) {
        await updateDoc(profileRef, {
          displayName: safeName,
          email: safeEmail,
          ...(safePhoto ? { photoURL: safePhoto } : {}),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  const prefsPath = `users/${uid}/settings/preferences`;
  try {
    const prefsRef = doc(db, 'users', uid, 'settings', 'preferences');
    const prefsSnap = await getDoc(prefsRef);
    if (!prefsSnap.exists()) {
      await setDoc(prefsRef, {
        uid,
        theme: 'dark',
        defaultCountry: DEFAULT_COUNTRY,
        autoSyncEnabled: true,
        syncIntervalMinutes: DEFAULT_SYNC_INTERVAL_MINUTES,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, prefsPath);
  }
}

export async function loadUserHydrationState(uid: string): Promise<HydratedFirestoreUserState> {
  const profileRef = doc(db, 'users', uid, 'profile', 'main');
  const prefsRef = doc(db, 'users', uid, 'settings', 'preferences');
  const syncRef = doc(db, 'users', uid, 'syncStatus', 'main');

  let activeChessUsername: string | null = null;
  let preferences: UserPreferences = {
    uid,
    theme: 'dark',
    defaultCountry: DEFAULT_COUNTRY,
    autoSyncEnabled: true,
    syncIntervalMinutes: DEFAULT_SYNC_INTERVAL_MINUTES,
  };
  let syncStatus: SyncStatusState | null = null;

  try {
    const [profileSnap, prefsSnap, syncSnap] = await Promise.all([
      getDoc(profileRef),
      getDoc(prefsRef),
      getDoc(syncRef),
    ]);

    if (profileSnap.exists()) {
      const pData = profileSnap.data();
      if (typeof pData.activeChessUsername === 'string' && pData.activeChessUsername.length > 0) {
        activeChessUsername = pData.activeChessUsername.toLowerCase();
      }
    }

    if (prefsSnap.exists()) {
      const sData = prefsSnap.data();
      const modeVal = sData.defaultAnalyticsMode as AnalyticsModeFilter | undefined;
      const rangeVal = sData.defaultDateRange as Exclude<AnalyticsDateRangePreset, 'custom'> | undefined;
      const boardThemeVal = sData.boardTheme as BoardThemeId | undefined;
      const pieceStyleVal = sData.pieceStyle as PieceStyleId | undefined;
      const speedVal = sData.playbackSpeed as PlaybackSpeedOption | undefined;

      preferences = {
        uid,
        theme: sData.theme === 'light' ? 'light' : 'dark',
        defaultCountry:
          typeof sData.defaultCountry === 'string' ? sData.defaultCountry : DEFAULT_COUNTRY,
        autoSyncEnabled: Boolean(sData.autoSyncEnabled),
        syncIntervalMinutes:
          typeof sData.syncIntervalMinutes === 'number'
            ? sData.syncIntervalMinutes
            : DEFAULT_SYNC_INTERVAL_MINUTES,
        ...(modeVal && ['all', 'rapid', 'blitz', 'bullet', 'daily'].includes(modeVal)
          ? { defaultAnalyticsMode: modeVal }
          : {}),
        ...(rangeVal &&
        ['today', '7d', '30d', '90d', 'this_month', 'this_year', 'all_time'].includes(rangeVal)
          ? { defaultDateRange: rangeVal }
          : {}),
        ...(typeof sData.opponentRatingThreshold === 'number'
          ? { opponentRatingThreshold: sData.opponentRatingThreshold }
          : { opponentRatingThreshold: DEFAULT_OPPONENT_RATING_THRESHOLD }),
        ...(typeof sData.cacheAnalyticsSummary === 'boolean'
          ? { cacheAnalyticsSummary: sData.cacheAnalyticsSummary }
          : {}),
        ...(boardThemeVal &&
        ['chesscom_green', 'walnut_wood', 'slate_blue', 'tournament_emerald'].includes(
          boardThemeVal,
        )
          ? { boardTheme: boardThemeVal }
          : {}),
        ...(pieceStyleVal && ['neo', 'classic', 'minimal'].includes(pieceStyleVal)
          ? { pieceStyle: pieceStyleVal }
          : {}),
        ...(typeof sData.showCoordinates === 'boolean'
          ? { showCoordinates: sData.showCoordinates }
          : {}),
        ...(typeof sData.highlightLastMove === 'boolean'
          ? { highlightLastMove: sData.highlightLastMove }
          : {}),
        ...(typeof sData.animateMoves === 'boolean' ? { animateMoves: sData.animateMoves } : {}),
        ...(typeof sData.soundEnabled === 'boolean' ? { soundEnabled: sData.soundEnabled } : {}),
        ...(speedVal && [0.5, 1, 1.5, 2].includes(speedVal) ? { playbackSpeed: speedVal } : {}),
      };
    }

    if (syncSnap.exists()) {
      const sy = syncSnap.data();
      syncStatus = {
        uid,
        chessUsername: typeof sy.chessUsername === 'string' ? sy.chessUsername : '',
        status: sy.status ?? 'idle',
        totalArchives: Number(sy.totalArchives ?? 0),
        completedArchivesCount: Number(sy.completedArchivesCount ?? 0),
        completedArchiveKeys: Array.isArray(sy.completedArchiveKeys)
          ? (sy.completedArchiveKeys as string[])
          : [],
        importedGamesCount: Number(sy.importedGamesCount ?? 0),
        ...(typeof sy.lastSyncedAt === 'number' ? { lastSyncedAt: sy.lastSyncedAt } : {}),
        ...(typeof sy.lastImportedEndTime === 'number'
          ? { lastImportedEndTime: sy.lastImportedEndTime }
          : {}),
        ...(typeof sy.lastError === 'string' ? { lastError: sy.lastError } : {}),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/profile/main`);
  }

  let cachedChessAccountPayload: ChessAccountPayload | null = null;
  if (activeChessUsername) {
    try {
      const accSnap = await getDoc(doc(db, 'users', uid, 'chessAccounts', activeChessUsername));
      if (accSnap.exists()) {
        const d = accSnap.data();
        cachedChessAccountPayload = {
          profile: {
            username: d.username,
            ...(d.displayName ? { name: d.displayName } : {}),
            ...(d.avatar ? { avatar: d.avatar } : {}),
            ...(d.title ? { title: d.title } : {}),
            ...(d.profileUrl ? { url: d.profileUrl } : {}),
            ...(typeof d.joined === 'number' ? { joined: d.joined } : {}),
            ...(typeof d.lastOnline === 'number' ? { last_online: d.lastOnline } : {}),
          },
          stats: {
            chess_rapid:
              typeof d.rapidCurrent === 'number' || typeof d.rapidWins === 'number'
                ? {
                    ...(typeof d.rapidCurrent === 'number'
                      ? { last: { rating: d.rapidCurrent, date: 0 } }
                      : {}),
                    ...(typeof d.rapidBest === 'number'
                      ? { best: { rating: d.rapidBest, date: 0 } }
                      : {}),
                    record: {
                      win: Number(d.rapidWins ?? 0),
                      loss: Number(d.rapidLosses ?? 0),
                      draw: Number(d.rapidDraws ?? 0),
                    },
                  }
                : undefined,
            chess_blitz:
              typeof d.blitzCurrent === 'number' || typeof d.blitzWins === 'number'
                ? {
                    ...(typeof d.blitzCurrent === 'number'
                      ? { last: { rating: d.blitzCurrent, date: 0 } }
                      : {}),
                    ...(typeof d.blitzBest === 'number'
                      ? { best: { rating: d.blitzBest, date: 0 } }
                      : {}),
                    record: {
                      win: Number(d.blitzWins ?? 0),
                      loss: Number(d.blitzLosses ?? 0),
                      draw: Number(d.blitzDraws ?? 0),
                    },
                  }
                : undefined,
            chess_bullet:
              typeof d.bulletCurrent === 'number' || typeof d.bulletWins === 'number'
                ? {
                    ...(typeof d.bulletCurrent === 'number'
                      ? { last: { rating: d.bulletCurrent, date: 0 } }
                      : {}),
                    ...(typeof d.bulletBest === 'number'
                      ? { best: { rating: d.bulletBest, date: 0 } }
                      : {}),
                    record: {
                      win: Number(d.bulletWins ?? 0),
                      loss: Number(d.bulletLosses ?? 0),
                      draw: Number(d.bulletDraws ?? 0),
                    },
                  }
                : undefined,
            chess_daily:
              typeof d.dailyCurrent === 'number' || typeof d.dailyWins === 'number'
                ? {
                    ...(typeof d.dailyCurrent === 'number'
                      ? { last: { rating: d.dailyCurrent, date: 0 } }
                      : {}),
                    ...(typeof d.dailyBest === 'number'
                      ? { best: { rating: d.dailyBest, date: 0 } }
                      : {}),
                    record: {
                      win: Number(d.dailyWins ?? 0),
                      loss: Number(d.dailyLosses ?? 0),
                      draw: Number(d.dailyDraws ?? 0),
                    },
                  }
                : undefined,
          },
          archives: Array.from({ length: Number(d.archivesCount ?? 0) }, () => ''),
          country: {
            code: d.countryCode ?? null,
            name: d.countryName ?? null,
          },
          fetchedAt: Date.now(),
        };
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.GET,
        `users/${uid}/chessAccounts/${activeChessUsername}`,
      );
    }
  }

  let recentGames: StoredChessGame[] = [];
  let totalImportedGames = syncStatus?.importedGamesCount ?? 0;
  try {
    const gamesCol = collection(db, 'users', uid, 'games');
    const gamesQuery = query(gamesCol, orderBy('endTime', 'desc'), limit(15));
    const [gamesSnap, countSnap] = await Promise.all([
      getDocs(gamesQuery),
      getCountFromServer(gamesCol),
    ]);
    recentGames = gamesSnap.docs.map((docSnap) => docSnap.data() as StoredChessGame);
    totalImportedGames = countSnap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/games`);
  }

  let ratingSnapshots: RatingSnapshot[] = [];
  try {
    const ratingQuery = query(
      collection(db, 'users', uid, 'ratingHistory'),
      orderBy('capturedAt', 'desc'),
      limit(60),
    );
    const snap = await getDocs(ratingQuery);
    ratingSnapshots = snap.docs.map((d) => d.data() as RatingSnapshot);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/ratingHistory`);
  }

  let rankingSnapshots: RankingSnapshot[] = [];
  try {
    const rankingQuery = query(
      collection(db, 'users', uid, 'rankingHistory'),
      orderBy('capturedAt', 'desc'),
      limit(60),
    );
    const snap = await getDocs(rankingQuery);
    rankingSnapshots = snap.docs.map((d) => d.data() as RankingSnapshot);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/rankingHistory`);
  }

  let analyticsSummary: CachedAnalyticsSummary | null = null;
  if (activeChessUsername) {
    try {
      const summarySnap = await getDoc(
        doc(db, 'users', uid, 'analyticsCache', activeChessUsername),
      );
      if (summarySnap.exists()) {
        analyticsSummary = summarySnap.data() as CachedAnalyticsSummary;
      }
    } catch {
      // Optional summary cache; ignore if missing or unavailable
    }
  }

  return {
    activeChessUsername,
    preferences,
    syncStatus,
    recentGames,
    totalImportedGames,
    ratingSnapshots,
    rankingSnapshots,
    cachedChessAccountPayload,
    analyticsSummary,
  };
}

export async function saveActiveChessAccount(
  uid: string,
  payload: ChessAccountPayload,
): Promise<void> {
  const username = (payload.profile.username || '').trim().toLowerCase();
  if (!username) return;

  const accountPath = `users/${uid}/chessAccounts/${username}`;
  const docBody = {
    uid,
    username,
    ...(clampString(payload.profile.name, 120)
      ? { displayName: clampString(payload.profile.name, 120) }
      : {}),
    ...(clampString(payload.profile.avatar, 512)
      ? { avatar: clampString(payload.profile.avatar, 512) }
      : {}),
    ...(clampString(payload.profile.title, 16)
      ? { title: clampString(payload.profile.title, 16) }
      : {}),
    ...(clampString(payload.country?.code, 16)
      ? { countryCode: clampString(payload.country?.code, 16) }
      : {}),
    ...(clampString(payload.country?.name, 100)
      ? { countryName: clampString(payload.country?.name, 100) }
      : {}),
    ...(clampString(payload.profile.url, 256)
      ? { profileUrl: clampString(payload.profile.url, 256) }
      : {}),
    ...(typeof payload.profile.joined === 'number' ? { joined: payload.profile.joined } : {}),
    ...(typeof payload.profile.last_online === 'number'
      ? { lastOnline: payload.profile.last_online }
      : {}),
    archivesCount: Math.min(1000, payload.archives.length),
    ...(typeof payload.stats.chess_rapid?.last?.rating === 'number'
      ? { rapidCurrent: payload.stats.chess_rapid.last.rating }
      : {}),
    ...(typeof payload.stats.chess_rapid?.best?.rating === 'number'
      ? { rapidBest: payload.stats.chess_rapid.best.rating }
      : {}),
    rapidWins: payload.stats.chess_rapid?.record?.win ?? 0,
    rapidLosses: payload.stats.chess_rapid?.record?.loss ?? 0,
    rapidDraws: payload.stats.chess_rapid?.record?.draw ?? 0,
    ...(typeof payload.stats.chess_blitz?.last?.rating === 'number'
      ? { blitzCurrent: payload.stats.chess_blitz.last.rating }
      : {}),
    ...(typeof payload.stats.chess_blitz?.best?.rating === 'number'
      ? { blitzBest: payload.stats.chess_blitz.best.rating }
      : {}),
    blitzWins: payload.stats.chess_blitz?.record?.win ?? 0,
    blitzLosses: payload.stats.chess_blitz?.record?.loss ?? 0,
    blitzDraws: payload.stats.chess_blitz?.record?.draw ?? 0,
    ...(typeof payload.stats.chess_bullet?.last?.rating === 'number'
      ? { bulletCurrent: payload.stats.chess_bullet.last.rating }
      : {}),
    ...(typeof payload.stats.chess_bullet?.best?.rating === 'number'
      ? { bulletBest: payload.stats.chess_bullet.best.rating }
      : {}),
    bulletWins: payload.stats.chess_bullet?.record?.win ?? 0,
    bulletLosses: payload.stats.chess_bullet?.record?.loss ?? 0,
    bulletDraws: payload.stats.chess_bullet?.record?.draw ?? 0,
    ...(typeof payload.stats.chess_daily?.last?.rating === 'number'
      ? { dailyCurrent: payload.stats.chess_daily.last.rating }
      : {}),
    ...(typeof payload.stats.chess_daily?.best?.rating === 'number'
      ? { dailyBest: payload.stats.chess_daily.best.rating }
      : {}),
    dailyWins: payload.stats.chess_daily?.record?.win ?? 0,
    dailyLosses: payload.stats.chess_daily?.record?.loss ?? 0,
    dailyDraws: payload.stats.chess_daily?.record?.draw ?? 0,
  };

  try {
    const accountRef = doc(db, 'users', uid, 'chessAccounts', username);
    const snap = await getDoc(accountRef);
    if (!snap.exists()) {
      await setDoc(accountRef, {
        ...docBody,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prev = snap.data();
      const changed =
        prev.archivesCount !== docBody.archivesCount ||
        prev.lastOnline !== docBody.lastOnline ||
        prev.rapidCurrent !== docBody.rapidCurrent ||
        prev.blitzCurrent !== docBody.blitzCurrent ||
        prev.bulletCurrent !== docBody.bulletCurrent ||
        prev.dailyCurrent !== docBody.dailyCurrent ||
        prev.rapidWins !== docBody.rapidWins ||
        prev.blitzWins !== docBody.blitzWins;
      if (changed) {
        await updateDoc(accountRef, {
          ...docBody,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, accountPath);
  }

  // Update activeChessUsername on profile/main if changed
  const profilePath = `users/${uid}/profile/main`;
  try {
    const profileRef = doc(db, 'users', uid, 'profile', 'main');
    const pSnap = await getDoc(profileRef);
    if (pSnap.exists() && pSnap.data()?.activeChessUsername !== username) {
      await updateDoc(profileRef, {
        activeChessUsername: username,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }

  // Save/update today's daily rating snapshot (cost-optimized: 1 doc per day per account)
  const dateKey = new Date().toISOString().slice(0, 10);
  const snapshotId = `${username}_${dateKey}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const snapshotPath = `users/${uid}/ratingHistory/${snapshotId}`;
  try {
    const snapRef = doc(db, 'users', uid, 'ratingHistory', snapshotId);
    const existingSnap = await getDoc(snapRef);
    const snapFields = {
      ...(typeof payload.stats.chess_rapid?.last?.rating === 'number'
        ? { rapid: payload.stats.chess_rapid.last.rating }
        : {}),
      ...(typeof payload.stats.chess_blitz?.last?.rating === 'number'
        ? { blitz: payload.stats.chess_blitz.last.rating }
        : {}),
      ...(typeof payload.stats.chess_bullet?.last?.rating === 'number'
        ? { bullet: payload.stats.chess_bullet.last.rating }
        : {}),
      ...(typeof payload.stats.chess_daily?.last?.rating === 'number'
        ? { daily: payload.stats.chess_daily.last.rating }
        : {}),
      capturedAt: Date.now(),
    };

    if (!existingSnap.exists()) {
      await setDoc(snapRef, {
        uid,
        snapshotId,
        chessUsername: username,
        dateKey,
        ...snapFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prev = existingSnap.data();
      if (
        prev.rapid !== snapFields.rapid ||
        prev.blitz !== snapFields.blitz ||
        prev.bullet !== snapFields.bullet ||
        prev.daily !== snapFields.daily
      ) {
        await updateDoc(snapRef, {
          ...snapFields,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, snapshotPath);
  }
}

export async function clearActiveChessAccountInProfile(uid: string): Promise<void> {
  const profilePath = `users/${uid}/profile/main`;
  try {
    const profileRef = doc(db, 'users', uid, 'profile', 'main');
    const pSnap = await getDoc(profileRef);
    if (pSnap.exists()) {
      await updateDoc(profileRef, {
        activeChessUsername: '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

export type SaveableUserPreferences = Pick<
  UserPreferences,
  'theme' | 'defaultCountry' | 'autoSyncEnabled' | 'syncIntervalMinutes'
> &
  Partial<
    Pick<
      UserPreferences,
      | 'defaultAnalyticsMode'
      | 'defaultDateRange'
      | 'opponentRatingThreshold'
      | 'cacheAnalyticsSummary'
      | 'boardTheme'
      | 'pieceStyle'
      | 'showCoordinates'
      | 'highlightLastMove'
      | 'animateMoves'
      | 'soundEnabled'
      | 'playbackSpeed'
    >
  >;

export async function saveUserPreferences(
  uid: string,
  prefs: SaveableUserPreferences,
): Promise<void> {
  const path = `users/${uid}/settings/preferences`;
  const cleanPrefs: Record<string, unknown> = {
    theme: prefs.theme,
    defaultCountry: prefs.defaultCountry.slice(0, 64),
    autoSyncEnabled: Boolean(prefs.autoSyncEnabled),
    syncIntervalMinutes: Math.max(5, Math.min(1440, Math.round(prefs.syncIntervalMinutes))),
  };

  if (prefs.defaultAnalyticsMode !== undefined) {
    cleanPrefs.defaultAnalyticsMode = prefs.defaultAnalyticsMode;
  }
  if (prefs.defaultDateRange !== undefined) {
    cleanPrefs.defaultDateRange = prefs.defaultDateRange;
  }
  if (typeof prefs.opponentRatingThreshold === 'number') {
    cleanPrefs.opponentRatingThreshold = Math.max(
      10,
      Math.min(1000, Math.round(prefs.opponentRatingThreshold)),
    );
  }
  if (typeof prefs.cacheAnalyticsSummary === 'boolean') {
    cleanPrefs.cacheAnalyticsSummary = prefs.cacheAnalyticsSummary;
  }
  if (prefs.boardTheme !== undefined) {
    cleanPrefs.boardTheme = prefs.boardTheme;
  }
  if (prefs.pieceStyle !== undefined) {
    cleanPrefs.pieceStyle = prefs.pieceStyle;
  }
  if (typeof prefs.showCoordinates === 'boolean') {
    cleanPrefs.showCoordinates = prefs.showCoordinates;
  }
  if (typeof prefs.highlightLastMove === 'boolean') {
    cleanPrefs.highlightLastMove = prefs.highlightLastMove;
  }
  if (typeof prefs.animateMoves === 'boolean') {
    cleanPrefs.animateMoves = prefs.animateMoves;
  }
  if (typeof prefs.soundEnabled === 'boolean') {
    cleanPrefs.soundEnabled = prefs.soundEnabled;
  }
  if (prefs.playbackSpeed !== undefined) {
    cleanPrefs.playbackSpeed = prefs.playbackSpeed;
  }

  try {
    const ref = doc(db, 'users', uid, 'settings', 'preferences');
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        ...cleanPrefs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...cleanPrefs,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSyncStatusDoc(uid: string, state: SyncStatusState): Promise<void> {
  const path = `users/${uid}/syncStatus/main`;
  const cleanKeys = state.completedArchiveKeys.slice(0, 300);
  const body = {
    uid,
    chessUsername: state.chessUsername.slice(0, 30),
    status: state.status,
    totalArchives: Math.max(0, Math.min(1000, state.totalArchives)),
    completedArchivesCount: Math.max(0, Math.min(1000, state.completedArchivesCount)),
    completedArchiveKeys: cleanKeys,
    importedGamesCount: Math.max(0, state.importedGamesCount),
    ...(typeof state.lastSyncedAt === 'number' ? { lastSyncedAt: state.lastSyncedAt } : {}),
    ...(typeof state.lastImportedEndTime === 'number'
      ? { lastImportedEndTime: state.lastImportedEndTime }
      : {}),
    ...(state.lastError ? { lastError: state.lastError.slice(0, 300) } : {}),
  };

  try {
    const ref = doc(db, 'users', uid, 'syncStatus', 'main');
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...body,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...body,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getExistingGameIdsForMonth(
  uid: string,
  archiveMonth: string,
): Promise<Set<string>> {
  const path = `users/${uid}/games`;
  try {
    const q = query(
      collection(db, 'users', uid, 'games'),
      where('archiveMonth', '==', archiveMonth),
      limit(1000),
    );
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function batchCreateNewGames(
  uid: string,
  newGames: StoredChessGame[],
): Promise<number> {
  if (newGames.length === 0) return 0;
  const path = `users/${uid}/games`;
  const BATCH_SIZE = 200;
  let written = 0;

  try {
    for (let i = 0; i < newGames.length; i += BATCH_SIZE) {
      const chunk = newGames.slice(i, i + BATCH_SIZE);
      const batch = writeBatch(db);
      for (const game of chunk) {
        const ref = doc(db, 'users', uid, 'games', game.gameId);
        batch.set(ref, {
          ...game,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      written += chunk.length;
    }
    return written;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPaginatedGames(
  uid: string,
  options: {
    pageSize?: number;
    cursorDoc?: QueryDocumentSnapshot | null;
    chessUsername?: string | null;
  } = {},
): Promise<{
  games: StoredChessGame[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
}> {
  const pageSize = options.pageSize ?? 25;
  const path = `users/${uid}/games`;

  try {
    const gamesCol = collection(db, 'users', uid, 'games');
    const constraints = [
      orderBy('endTime', 'desc'),
      ...(options.cursorDoc ? [startAfter(options.cursorDoc)] : []),
      limit(pageSize + 1),
    ];

    const snap = await getDocs(query(gamesCol, ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    let games = docs.map((d) => d.data() as StoredChessGame);
    if (options.chessUsername) {
      const target = options.chessUsername.toLowerCase();
      games = games.filter((g) => g.chessUsername === target);
    }
    const lastDoc = docs.length > 0 ? docs[docs.length - 1] : null;
    return { games, lastDoc, hasMore };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchImportedGamesForChart(
  uid: string,
  chessUsername: string,
  maxDocs = 300,
): Promise<StoredChessGame[]> {
  const path = `users/${uid}/games`;
  try {
    const q = query(
      collection(db, 'users', uid, 'games'),
      orderBy('endTime', 'desc'),
      limit(maxDocs),
    );
    const snap = await getDocs(q);
    const target = chessUsername.toLowerCase();
    return snap.docs
      .map((d) => d.data() as StoredChessGame)
      .filter((g) => g.chessUsername === target);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchTotalImportedGamesCount(
  uid: string,
  chessUsername?: string | null,
): Promise<number> {
  const path = `users/${uid}/games`;
  try {
    const gamesCol = collection(db, 'users', uid, 'games');
    const q = chessUsername
      ? query(gamesCol, where('chessUsername', '==', chessUsername.toLowerCase()))
      : gamesCol;
    const snap = await getCountFromServer(q);
    return snap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllImportedGames(
  uid: string,
  chessUsername: string,
  maxDocs = 4000,
): Promise<StoredChessGame[]> {
  const path = `users/${uid}/games`;
  const target = chessUsername.trim().toLowerCase();
  const collected: StoredChessGame[] = [];
  let cursorDoc: QueryDocumentSnapshot | null = null;
  const pageSize = 500;

  try {
    while (collected.length < maxDocs) {
      const gamesCol = collection(db, 'users', uid, 'games');
      const nextQuery = query(
        gamesCol,
        orderBy('endTime', 'desc'),
        ...(cursorDoc ? [startAfter(cursorDoc)] : []),
        limit(pageSize),
      );
      const snap: QuerySnapshot = await getDocs(nextQuery);
      if (snap.empty) break;

      for (const d of snap.docs) {
        const game = d.data() as StoredChessGame;
        if (game.chessUsername === target) {
          collected.push(game);
        }
      }

      if (snap.docs.length < pageSize) break;
      cursorDoc = snap.docs[snap.docs.length - 1];
    }
    return collected;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAnalyticsCacheSummary(
  uid: string,
  summary: CachedAnalyticsSummary,
): Promise<void> {
  const username = summary.chessUsername.trim().toLowerCase();
  if (!username) return;
  const path = `users/${uid}/analyticsCache/${username}`;
  try {
    const ref = doc(db, 'users', uid, 'analyticsCache', username);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...summary,
        uid,
        chessUsername: username,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { uid: _u, chessUsername: _c, ...updatable } = summary;
      await updateDoc(ref, {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveVerifiedRankingSnapshots(
  uid: string,
  snapshots: RankingSnapshot[],
): Promise<number> {
  if (snapshots.length === 0) return 0;
  const path = `users/${uid}/rankingHistory`;
  let saved = 0;
  try {
    for (const snapData of snapshots) {
      const ref = doc(db, 'users', uid, 'rankingHistory', snapData.snapshotId);
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, {
          ...snapData,
          uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        saved += 1;
      }
    }
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

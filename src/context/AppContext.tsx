import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from '../firebase/config';
import {
  clearActiveChessAccountInProfile,
  ensureUserDocuments,
  fetchImportedGamesForChart,
  loadUserHydrationState,
  saveActiveChessAccount,
  saveUserPreferences,
} from '../firebase/firestoreService';
import { ChessServiceError, fetchChessComAccount } from '../services/chessApi';
import { runIncrementalGameSync } from '../services/gameSyncService';
import { resolveRankingFromSnapshots } from '../services/rankingService';
import {
  addSavedAccount,
  clearAllAccountCache,
  getCachedAccount,
  getCacheStats,
  loadConnectedUsername,
  loadSavedAccounts,
  loadSidebarCollapsed,
  loadTheme,
  removeSavedAccount,
  saveConnectedUsername,
  saveSidebarCollapsed,
  saveTheme,
  setCachedAccount,
} from '../storage/localStore';
import {
  DEFAULT_COUNTRY,
  DEFAULT_SYNC_INTERVAL_MINUTES,
  type AuthUserSummary,
  type ChessAccountPayload,
  type ChessApiError,
  type FirebaseConnectionStatus,
  type NavRouteId,
  type PerformanceOverviewData,
  type RankingLookupResult,
  type RankingSnapshot,
  type RatingHistoryChartPoint,
  type RatingSnapshot,
  type StoredChessGame,
  type SyncStatusState,
  type ThemeMode,
  type UserPreferences,
} from '../types/chess';
import { computePerformanceOverview, validateChessUsername } from '../utils/chessStats';
import { buildRatingHistorySeries } from '../utils/gameNormalizer';

interface AppContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;

  activeRoute: NavRouteId;
  setActiveRoute: (route: NavRouteId) => void;

  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;

  // V1.1 Firebase Auth & Connection State
  authReady: boolean;
  authUser: AuthUserSummary | null;
  authLoading: boolean;
  authError: string | null;
  firebaseStatus: FirebaseConnectionStatus;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;

  // Chess.com Account & Performance
  connectedUsername: string | null;
  savedAccounts: string[];
  accountData: ChessAccountPayload | null;
  performance: PerformanceOverviewData | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isFromCache: boolean;
  lastSyncedAt: number | null;
  error: ChessApiError | null;
  cacheCount: number;

  // V1.1 Sync, Imported Games, History & Rankings
  preferences: UserPreferences | null;
  updatePreferences: (
    patch: Partial<Pick<UserPreferences, 'theme' | 'defaultCountry' | 'autoSyncEnabled' | 'syncIntervalMinutes'>>,
  ) => Promise<void>;
  syncStatus: SyncStatusState | null;
  recentGames: StoredChessGame[];
  totalImportedGames: number;
  ratingHistorySeries: RatingHistoryChartPoint[];
  rankingSnapshots: RankingSnapshot[];
  globalRapidRank: RankingLookupResult;
  bangladeshRapidRank: RankingLookupResult;
  startGameSync: () => Promise<void>;
  pauseGameSync: () => void;

  connectAccount: (username: string, options?: { forceRefresh?: boolean }) => Promise<boolean>;
  refreshAccount: () => Promise<boolean>;
  disconnectAccount: () => void;
  forgetSavedAccount: (username: string) => void;
  clearCache: () => void;
  clearError: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => loadTheme());
  const [activeRoute, setActiveRouteState] = useState<NavRouteId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsedState] = useState<boolean>(() =>
    loadSidebarCollapsed(),
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Firebase Auth & Connectivity
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [firebaseStatus, setFirebaseStatus] = useState<FirebaseConnectionStatus>('connecting');

  // Chess.com Account State
  const [connectedUsername, setConnectedUsername] = useState<string | null>(() =>
    loadConnectedUsername(),
  );
  const [savedAccounts, setSavedAccounts] = useState<string[]>(() => loadSavedAccounts());
  const [accountData, setAccountData] = useState<ChessAccountPayload | null>(() => {
    const initialUser = loadConnectedUsername();
    if (!initialUser) return null;
    const cached = getCachedAccount(initialUser);
    return cached ? cached.entry.data : null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isFromCache, setIsFromCache] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [error, setError] = useState<ChessApiError | null>(null);
  const [cacheCount, setCacheCount] = useState<number>(() => getCacheStats().count);

  // V1.1 Firestore Hydrated Data
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatusState | null>(null);
  const [recentGames, setRecentGames] = useState<StoredChessGame[]>([]);
  const [chartGames, setChartGames] = useState<StoredChessGame[]>([]);
  const [totalImportedGames, setTotalImportedGames] = useState<number>(0);
  const [ratingSnapshots, setRatingSnapshots] = useState<RatingSnapshot[]>([]);
  const [rankingSnapshots, setRankingSnapshots] = useState<RankingSnapshot[]>([]);

  const abortRef = useRef<AbortController | null>(null);
  const syncAbortRef = useRef<AbortController | null>(null);
  const autoSyncRanRef = useRef<string | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Startup Firestore Connection Check
  useEffect(() => {
    let active = true;
    void testFirestoreConnection().then((status) => {
      if (active) setFirebaseStatus(status);
    });
    return () => {
      active = false;
    };
  }, []);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState(next);
      if (authUser) {
        const nextPrefs = {
          theme: next,
          defaultCountry: preferences?.defaultCountry ?? DEFAULT_COUNTRY,
          autoSyncEnabled: preferences?.autoSyncEnabled ?? true,
          syncIntervalMinutes: preferences?.syncIntervalMinutes ?? DEFAULT_SYNC_INTERVAL_MINUTES,
        };
        setPreferences((prev) => (prev ? { ...prev, ...nextPrefs } : null));
        void saveUserPreferences(authUser.uid, nextPrefs);
      }
    },
    [authUser, preferences],
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [setTheme, theme]);

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setSidebarCollapsedState(collapsed);
    saveSidebarCollapsed(collapsed);
  }, []);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsedState((prev) => {
      const next = !prev;
      saveSidebarCollapsed(next);
      return next;
    });
  }, []);

  const setActiveRoute = useCallback((route: NavRouteId) => {
    setActiveRouteState(route);
    setMobileMenuOpen(false);
  }, []);

  const updatePreferences = useCallback(
    async (
      patch: Partial<Pick<UserPreferences, 'theme' | 'defaultCountry' | 'autoSyncEnabled' | 'syncIntervalMinutes'>>,
    ) => {
      if (!authUser) return;
      const merged = {
        theme: patch.theme ?? preferences?.theme ?? theme,
        defaultCountry: patch.defaultCountry ?? preferences?.defaultCountry ?? DEFAULT_COUNTRY,
        autoSyncEnabled: patch.autoSyncEnabled ?? preferences?.autoSyncEnabled ?? true,
        syncIntervalMinutes:
          patch.syncIntervalMinutes ??
          preferences?.syncIntervalMinutes ??
          DEFAULT_SYNC_INTERVAL_MINUTES,
      };
      if (patch.theme) {
        setThemeState(patch.theme);
      }
      setPreferences({ uid: authUser.uid, ...merged });
      await saveUserPreferences(authUser.uid, merged);
    },
    [authUser, preferences, theme],
  );

  const connectAccount = useCallback(
    async (rawUsername: string, options?: { forceRefresh?: boolean }): Promise<boolean> => {
      const validation = validateChessUsername(rawUsername);
      if (!validation.valid) {
        setError({
          code: 'INVALID_USERNAME',
          message: validation.error || 'Please enter a valid Chess.com username.',
        });
        return false;
      }

      const normalized = validation.normalized;
      const forceRefresh = options?.forceRefresh ?? false;

      if (abortRef.current) {
        abortRef.current.abort();
      }

      if (!forceRefresh) {
        const cached = getCachedAccount(normalized);
        if (cached && cached.isFresh) {
          setConnectedUsername(normalized);
          saveConnectedUsername(normalized);
          setSavedAccounts(addSavedAccount(normalized));
          setAccountData(cached.entry.data);
          setIsFromCache(true);
          setLastSyncedAt(cached.entry.cachedAt);
          setError(null);
          setIsLoading(false);
          setIsRefreshing(false);
          setCacheCount(getCacheStats().count);
          if (authUser) {
            void saveActiveChessAccount(authUser.uid, cached.entry.data);
          }
          return true;
        }
      }

      const controller = new AbortController();
      abortRef.current = controller;

      const hasExistingSameUser = connectedUsername === normalized && accountData !== null;
      if (hasExistingSameUser || forceRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const payload = await fetchChessComAccount(normalized, controller.signal);
        const canonicalUsername = payload.profile.username?.toLowerCase() || normalized;

        setCachedAccount(canonicalUsername, payload);
        saveConnectedUsername(canonicalUsername);
        setConnectedUsername(canonicalUsername);
        setSavedAccounts(addSavedAccount(canonicalUsername));
        setAccountData(payload);
        setIsFromCache(false);
        setLastSyncedAt(payload.fetchedAt || Date.now());
        setCacheCount(getCacheStats().count);
        setError(null);

        if (authUser) {
          await saveActiveChessAccount(authUser.uid, payload);
          const importedForUser = await fetchImportedGamesForChart(
            authUser.uid,
            canonicalUsername,
            300,
          );
          setChartGames(importedForUser);
        }
        return true;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return false;
        }
        if (err instanceof ChessServiceError) {
          setError({ code: err.code, message: err.message });
        } else {
          setError({
            code: 'UPSTREAM_ERROR',
            message: 'An unexpected error occurred while connecting to Chess.com.',
          });
        }
        return false;
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [accountData, authUser, connectedUsername],
  );

  const startGameSync = useCallback(async () => {
    if (!authUser || !connectedUsername) return;
    if (syncStatus?.status === 'syncing') return;

    let archiveUrls = accountData?.archives?.filter((a) => a.startsWith('http')) ?? [];
    if (archiveUrls.length === 0) {
      try {
        const freshPayload = await fetchChessComAccount(connectedUsername);
        archiveUrls = freshPayload.archives;
        setAccountData(freshPayload);
        setCachedAccount(connectedUsername, freshPayload);
        await saveActiveChessAccount(authUser.uid, freshPayload);
      } catch {
        return;
      }
    }

    if (syncAbortRef.current) {
      syncAbortRef.current.abort();
    }
    const controller = new AbortController();
    syncAbortRef.current = controller;

    const finalState = await runIncrementalGameSync({
      uid: authUser.uid,
      chessUsername: connectedUsername,
      archiveUrls,
      previousSyncStatus: syncStatus,
      signal: controller.signal,
      onProgress: (nextState, newlyAdded) => {
        setSyncStatus(nextState);
        setTotalImportedGames(nextState.importedGamesCount);
        if (newlyAdded.length > 0) {
          setRecentGames((prev) => {
            const seen = new Set(prev.map((g) => g.gameId));
            const merged = [...newlyAdded.filter((g) => !seen.has(g.gameId)), ...prev];
            return merged.sort((a, b) => b.endTime - a.endTime).slice(0, 15);
          });
          setChartGames((prev) => {
            const seen = new Set(prev.map((g) => g.gameId));
            return [...prev, ...newlyAdded.filter((g) => !seen.has(g.gameId))].slice(-300);
          });
        }
      },
    });

    setSyncStatus(finalState);
    if (syncAbortRef.current === controller) {
      syncAbortRef.current = null;
    }
  }, [accountData?.archives, authUser, connectedUsername, syncStatus]);

  const pauseGameSync = useCallback(() => {
    if (syncAbortRef.current) {
      syncAbortRef.current.abort();
      syncAbortRef.current = null;
    }
  }, []);

  // Auth State Subscription + Firestore Hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAuthUser(null);
        setPreferences(null);
        setSyncStatus(null);
        setRecentGames([]);
        setChartGames([]);
        setTotalImportedGames(0);
        setRatingSnapshots([]);
        setRankingSnapshots([]);
        setAuthReady(true);
        autoSyncRanRef.current = null;
        return;
      }

      const summary: AuthUserSummary = {
        uid: fbUser.uid,
        displayName: fbUser.displayName || 'Chess Player',
        email: fbUser.email || '',
        photoURL: fbUser.photoURL,
        emailVerified: fbUser.emailVerified,
      };
      setAuthUser(summary);

      try {
        await ensureUserDocuments(summary);
        const hydrated = await loadUserHydrationState(summary.uid);
        setFirebaseStatus('connected');
        setPreferences(hydrated.preferences);
        setThemeState(hydrated.preferences.theme);
        setSyncStatus(hydrated.syncStatus);
        setRecentGames(hydrated.recentGames);
        setTotalImportedGames(hydrated.totalImportedGames);
        setRatingSnapshots(hydrated.ratingSnapshots);
        setRankingSnapshots(hydrated.rankingSnapshots);

        const targetUsername = hydrated.activeChessUsername || loadConnectedUsername();
        if (targetUsername) {
          setConnectedUsername(targetUsername);
          saveConnectedUsername(targetUsername);
          setSavedAccounts(addSavedAccount(targetUsername));

          const localCached = getCachedAccount(targetUsername);
          if (localCached) {
            setAccountData(localCached.entry.data);
            setIsFromCache(true);
            setLastSyncedAt(localCached.entry.cachedAt);
          } else if (hydrated.cachedChessAccountPayload) {
            setAccountData(hydrated.cachedChessAccountPayload);
            setIsFromCache(true);
          }

          const chartList = await fetchImportedGamesForChart(summary.uid, targetUsername, 300);
          setChartGames(chartList);

          // Revalidate Chess.com profile if missing or stale
          if (!localCached || !localCached.isFresh) {
            try {
              const fresh = await fetchChessComAccount(targetUsername);
              setCachedAccount(targetUsername, fresh);
              setAccountData(fresh);
              setIsFromCache(false);
              setLastSyncedAt(fresh.fetchedAt);
              await saveActiveChessAccount(summary.uid, fresh);

              // Auto incremental sync if enabled and interval elapsed
              const intervalMs =
                (hydrated.preferences.syncIntervalMinutes || DEFAULT_SYNC_INTERVAL_MINUTES) *
                60 *
                1000;
              const lastSync = hydrated.syncStatus?.lastSyncedAt ?? 0;
              if (
                hydrated.preferences.autoSyncEnabled &&
                Date.now() - lastSync > intervalMs &&
                autoSyncRanRef.current !== `${summary.uid}:${targetUsername}`
              ) {
                autoSyncRanRef.current = `${summary.uid}:${targetUsername}`;
                void runIncrementalGameSync({
                  uid: summary.uid,
                  chessUsername: targetUsername,
                  archiveUrls: fresh.archives,
                  previousSyncStatus: hydrated.syncStatus,
                  onProgress: (nextState, newlyAdded) => {
                    setSyncStatus(nextState);
                    setTotalImportedGames(nextState.importedGamesCount);
                    if (newlyAdded.length > 0) {
                      setRecentGames((prev) => {
                        const seen = new Set(prev.map((g) => g.gameId));
                        return [...newlyAdded.filter((g) => !seen.has(g.gameId)), ...prev]
                          .sort((a, b) => b.endTime - a.endTime)
                          .slice(0, 15);
                      });
                    }
                  },
                });
              }
            } catch {
              // Keep cached payload silently on boot revalidation failure
            }
          }
        }
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to initialize your cloud workspace.',
        );
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed before completing authentication.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Sign-in popup was blocked by your browser. Please allow popups and try again.');
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    if (syncAbortRef.current) {
      syncAbortRef.current.abort();
      syncAbortRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const refreshAccount = useCallback(async (): Promise<boolean> => {
    if (!connectedUsername) return false;
    return connectAccount(connectedUsername, { forceRefresh: true });
  }, [connectAccount, connectedUsername]);

  const disconnectAccount = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (syncAbortRef.current) {
      syncAbortRef.current.abort();
      syncAbortRef.current = null;
    }
    saveConnectedUsername(null);
    setConnectedUsername(null);
    setAccountData(null);
    setIsFromCache(false);
    setLastSyncedAt(null);
    setError(null);
    setIsLoading(false);
    setIsRefreshing(false);
    setChartGames([]);
    if (authUser) {
      void clearActiveChessAccountInProfile(authUser.uid);
    }
  }, [authUser]);

  const forgetSavedAccount = useCallback(
    (username: string) => {
      const next = removeSavedAccount(username);
      setSavedAccounts(next);
      if (connectedUsername === username.toLowerCase()) {
        disconnectAccount();
      }
    },
    [connectedUsername, disconnectAccount],
  );

  const clearCache = useCallback(() => {
    clearAllAccountCache();
    setCacheCount(0);
    setIsFromCache(false);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const performance = useMemo(
    () => (accountData ? computePerformanceOverview(accountData.stats) : null),
    [accountData],
  );

  const ratingHistorySeries = useMemo(
    () => buildRatingHistorySeries(chartGames, ratingSnapshots),
    [chartGames, ratingSnapshots],
  );

  const globalRapidRank = useMemo(
    () =>
      connectedUsername
        ? resolveRankingFromSnapshots(rankingSnapshots, connectedUsername, 'rapid', 'global')
        : resolveRankingFromSnapshots([], '', 'rapid', 'global'),
    [connectedUsername, rankingSnapshots],
  );

  const bangladeshRapidRank = useMemo(
    () =>
      connectedUsername
        ? resolveRankingFromSnapshots(
            rankingSnapshots,
            connectedUsername,
            'rapid',
            'country',
            'BD',
          )
        : resolveRankingFromSnapshots([], '', 'rapid', 'country', 'BD'),
    [connectedUsername, rankingSnapshots],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme,
      setTheme,
      activeRoute,
      setActiveRoute,
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebarCollapsed,
      mobileMenuOpen,
      setMobileMenuOpen,
      authReady,
      authUser,
      authLoading,
      authError,
      firebaseStatus,
      signInWithGoogle,
      signOutUser,
      clearAuthError,
      connectedUsername,
      savedAccounts,
      accountData,
      performance,
      isLoading,
      isRefreshing,
      isFromCache,
      lastSyncedAt,
      error,
      cacheCount,
      preferences,
      updatePreferences,
      syncStatus,
      recentGames,
      totalImportedGames,
      ratingHistorySeries,
      rankingSnapshots,
      globalRapidRank,
      bangladeshRapidRank,
      startGameSync,
      pauseGameSync,
      connectAccount,
      refreshAccount,
      disconnectAccount,
      forgetSavedAccount,
      clearCache,
      clearError,
    }),
    [
      theme,
      toggleTheme,
      setTheme,
      activeRoute,
      setActiveRoute,
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebarCollapsed,
      mobileMenuOpen,
      authReady,
      authUser,
      authLoading,
      authError,
      firebaseStatus,
      signInWithGoogle,
      signOutUser,
      clearAuthError,
      connectedUsername,
      savedAccounts,
      accountData,
      performance,
      isLoading,
      isRefreshing,
      isFromCache,
      lastSyncedAt,
      error,
      cacheCount,
      preferences,
      updatePreferences,
      syncStatus,
      recentGames,
      totalImportedGames,
      ratingHistorySeries,
      rankingSnapshots,
      globalRapidRank,
      bangladeshRapidRank,
      startGameSync,
      pauseGameSync,
      connectAccount,
      refreshAccount,
      disconnectAccount,
      forgetSavedAccount,
      clearCache,
      clearError,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return ctx;
}

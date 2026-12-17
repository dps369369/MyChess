import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChessAccountPayload,
  ChessApiError,
  NavRouteId,
  PerformanceOverviewData,
  ThemeMode,
} from '../types/chess';
import { computePerformanceOverview, validateChessUsername } from '../utils/chessStats';
import { ChessServiceError, fetchChessComAccount } from '../services/chessApi';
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
  const [isFromCache, setIsFromCache] = useState<boolean>(() => {
    const initialUser = loadConnectedUsername();
    if (!initialUser) return false;
    return Boolean(getCachedAccount(initialUser));
  });
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() => {
    const initialUser = loadConnectedUsername();
    if (!initialUser) return null;
    return getCachedAccount(initialUser)?.entry.cachedAt ?? null;
  });
  const [error, setError] = useState<ChessApiError | null>(null);
  const [cacheCount, setCacheCount] = useState<number>(() => getCacheStats().count);

  const abortRef = useRef<AbortController | null>(null);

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

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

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

      // Cancel any in-flight fetch
      if (abortRef.current) {
        abortRef.current.abort();
      }

      // Check local cache first unless forceRefresh is requested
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
          return true;
        }
      }

      const controller = new AbortController();
      abortRef.current = controller;

      const hasExistingSameUser =
        connectedUsername === normalized && accountData !== null;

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
    [accountData, connectedUsername],
  );

  // Hydrate / revalidate connected user on initial boot if cache is missing or stale
  useEffect(() => {
    const initialUser = loadConnectedUsername();
    if (!initialUser) return;
    const cached = getCachedAccount(initialUser);
    if (!cached || !cached.isFresh) {
      void connectAccount(initialUser, { forceRefresh: true });
    }
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshAccount = useCallback(async (): Promise<boolean> => {
    if (!connectedUsername) return false;
    return connectAccount(connectedUsername, { forceRefresh: true });
  }, [connectAccount, connectedUsername]);

  const disconnectAccount = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    saveConnectedUsername(null);
    setConnectedUsername(null);
    setAccountData(null);
    setIsFromCache(false);
    setLastSyncedAt(null);
    setError(null);
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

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

import {
  DEFAULT_BOARD_SETTINGS,
  type BoardCustomizationSettings,
  type CachedAccountEntry,
  type ChessAccountPayload,
  type ThemeMode,
} from '../types/chess';

const KEYS = {
  THEME: 'my_chess_theme_v1',
  SIDEBAR_COLLAPSED: 'my_chess_sidebar_collapsed_v1',
  CONNECTED_USER: 'my_chess_connected_user_v1',
  SAVED_USERS: 'my_chess_saved_users_v1',
  ACCOUNT_CACHE: 'my_chess_cache_v1',
  BOARD_SETTINGS: 'my_chess_board_settings_v1',
} as const;

export const DEFAULT_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function safeRemoveItem(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export function loadTheme(): ThemeMode {
  const raw = safeGetItem(KEYS.THEME);
  return raw === 'light' ? 'light' : 'dark';
}

export function saveTheme(theme: ThemeMode): void {
  safeSetItem(KEYS.THEME, theme);
}

export function loadSidebarCollapsed(): boolean {
  return safeGetItem(KEYS.SIDEBAR_COLLAPSED) === 'true';
}

export function saveSidebarCollapsed(collapsed: boolean): void {
  safeSetItem(KEYS.SIDEBAR_COLLAPSED, collapsed ? 'true' : 'false');
}

export function loadBoardSettings(): BoardCustomizationSettings {
  const raw = safeGetItem(KEYS.BOARD_SETTINGS);
  if (!raw) return { ...DEFAULT_BOARD_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<BoardCustomizationSettings>;
    return {
      boardTheme:
        parsed.boardTheme === 'chesscom_green' ||
        parsed.boardTheme === 'walnut_wood' ||
        parsed.boardTheme === 'slate_blue' ||
        parsed.boardTheme === 'tournament_emerald'
          ? parsed.boardTheme
          : DEFAULT_BOARD_SETTINGS.boardTheme,
      pieceStyle:
        parsed.pieceStyle === 'neo' ||
        parsed.pieceStyle === 'classic' ||
        parsed.pieceStyle === 'minimal'
          ? parsed.pieceStyle
          : DEFAULT_BOARD_SETTINGS.pieceStyle,
      showCoordinates:
        typeof parsed.showCoordinates === 'boolean'
          ? parsed.showCoordinates
          : DEFAULT_BOARD_SETTINGS.showCoordinates,
      highlightLastMove:
        typeof parsed.highlightLastMove === 'boolean'
          ? parsed.highlightLastMove
          : DEFAULT_BOARD_SETTINGS.highlightLastMove,
      animateMoves:
        typeof parsed.animateMoves === 'boolean'
          ? parsed.animateMoves
          : DEFAULT_BOARD_SETTINGS.animateMoves,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_BOARD_SETTINGS.soundEnabled,
      playbackSpeed:
        parsed.playbackSpeed === 0.5 ||
        parsed.playbackSpeed === 1 ||
        parsed.playbackSpeed === 1.5 ||
        parsed.playbackSpeed === 2
          ? parsed.playbackSpeed
          : DEFAULT_BOARD_SETTINGS.playbackSpeed,
    };
  } catch {
    return { ...DEFAULT_BOARD_SETTINGS };
  }
}

export function saveBoardSettings(settings: BoardCustomizationSettings): void {
  safeSetItem(KEYS.BOARD_SETTINGS, JSON.stringify(settings));
}

export function loadConnectedUsername(): string | null {
  const val = safeGetItem(KEYS.CONNECTED_USER);
  return val && val.trim() ? val.trim().toLowerCase() : null;
}

export function saveConnectedUsername(username: string | null): void {
  if (!username) {
    safeRemoveItem(KEYS.CONNECTED_USER);
    return;
  }
  safeSetItem(KEYS.CONNECTED_USER, username.trim().toLowerCase());
}

export function loadSavedAccounts(): string[] {
  const raw = safeGetItem(KEYS.SAVED_USERS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
  } catch {
    return [];
  }
}

export function addSavedAccount(username: string): string[] {
  const normalized = username.trim().toLowerCase();
  const current = loadSavedAccounts().filter((u) => u !== normalized);
  const next = [normalized, ...current].slice(0, 8);
  safeSetItem(KEYS.SAVED_USERS, JSON.stringify(next));
  return next;
}

export function removeSavedAccount(username: string): string[] {
  const normalized = username.trim().toLowerCase();
  const next = loadSavedAccounts().filter((u) => u !== normalized);
  safeSetItem(KEYS.SAVED_USERS, JSON.stringify(next));
  return next;
}

function readCacheMap(): Record<string, CachedAccountEntry> {
  const raw = safeGetItem(KEYS.ACCOUNT_CACHE);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, CachedAccountEntry>;
    }
    return {};
  } catch {
    return {};
  }
}

export function getCachedAccount(
  username: string,
  ttlMs: number = DEFAULT_CACHE_TTL_MS,
): { entry: CachedAccountEntry; isFresh: boolean } | null {
  const normalized = username.trim().toLowerCase();
  const map = readCacheMap();
  const entry = map[normalized];
  if (!entry || !entry.data || !entry.data.profile) {
    return null;
  }
  const age = Date.now() - entry.cachedAt;
  return {
    entry,
    isFresh: age >= 0 && age <= ttlMs,
  };
}

export function setCachedAccount(username: string, data: ChessAccountPayload): void {
  const normalized = username.trim().toLowerCase();
  const map = readCacheMap();
  map[normalized] = {
    username: normalized,
    data,
    cachedAt: Date.now(),
  };
  // Keep at most 8 cached profiles to prevent localStorage bloat
  const entries = Object.values(map)
    .sort((a, b) => b.cachedAt - a.cachedAt)
    .slice(0, 8);
  const trimmed: Record<string, CachedAccountEntry> = {};
  for (const item of entries) {
    trimmed[item.username] = item;
  }
  safeSetItem(KEYS.ACCOUNT_CACHE, JSON.stringify(trimmed));
}

export function clearAllAccountCache(): void {
  safeRemoveItem(KEYS.ACCOUNT_CACHE);
}

export function getCacheStats(): { count: number; usernames: string[] } {
  const map = readCacheMap();
  const usernames = Object.keys(map);
  return { count: usernames.length, usernames };
}

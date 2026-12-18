import { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Database,
  Globe,
  Grid2x2,
  LogOut,
  Moon,
  RefreshCw,
  Sliders,
  Sun,
  Trash2,
  UserCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { BOARD_THEMES } from '../components/ChessPieceStyles';
import { ConnectAccountCard } from '../components/ConnectAccountCard';
import { useAppContext } from '../context/AppContext';
import {
  APP_VERSION,
  DEFAULT_COUNTRY,
  DEFAULT_OPPONENT_RATING_THRESHOLD,
  DEFAULT_SYNC_INTERVAL_MINUTES,
  type AnalyticsDateRangePreset,
  type AnalyticsModeFilter,
  type BoardThemeId,
  type PieceStyleId,
  type PlaybackSpeedOption,
} from '../types/chess';
import { formatLastOnline } from '../utils/chessStats';

export function SettingsPage() {
  const {
    theme,
    setTheme,
    authUser,
    firebaseStatus,
    signOutUser,
    preferences,
    updatePreferences,
    boardSettings,
    updateBoardSettings,
    connectedUsername,
    savedAccounts,
    lastSyncedAt,
    isRefreshing,
    cacheCount,
    refreshAccount,
    disconnectAccount,
    forgetSavedAccount,
    clearCache,
    connectAccount,
  } = useAppContext();

  const [countryInput, setCountryInput] = useState(
    preferences?.defaultCountry ?? DEFAULT_COUNTRY,
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setCountryInput(preferences?.defaultCountry ?? DEFAULT_COUNTRY);
  }, [preferences?.defaultCountry]);

  const handleSaveCountry = async () => {
    const cleaned = countryInput.trim() || DEFAULT_COUNTRY;
    setCountryInput(cleaned);
    await updatePreferences({ defaultCountry: cleaned });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Google Account & Cloud Session */}
      {authUser && (
        <section
          aria-labelledby="settings-google-account-heading"
          className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-[#2A313D] shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-sm font-semibold flex items-center justify-center shrink-0">
                  {(authUser.displayName || 'MC').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h2
                  id="settings-google-account-heading"
                  className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7] truncate"
                >
                  {authUser.displayName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#8B949E] truncate">
                  {authUser.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void signOutUser()}
              className="h-9 px-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-[#1E242E] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-[#9CA3AF]">
            <span className="inline-flex items-center gap-1.5">
              {firebaseStatus === 'connected' ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  <span>Cloud Firestore: Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
                  <span>Cloud Firestore: {firebaseStatus}</span>
                </>
              )}
            </span>
            <span className="font-mono-tabular text-slate-400 dark:text-[#6B7280]">
              My Chess {APP_VERSION}
            </span>
          </div>
        </section>
      )}

      {/* Sync & Regional Preferences */}
      <section
        aria-labelledby="settings-sync-heading"
        className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 space-y-5"
      >
        <div className="flex items-start gap-3">
          <Sliders className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2
              id="settings-sync-heading"
              className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7]"
            >
              Sync & Regional Preferences
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-[#9CA3AF]">
              Configure automatic game synchronization and default country ranking context.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-[#F3F5F7]">
                Automatic Incremental Sync
              </p>
              <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                Automatically check for new Chess.com games when opening the app.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences?.autoSyncEnabled ?? true}
              onClick={() =>
                void updatePreferences({
                  autoSyncEnabled: !(preferences?.autoSyncEnabled ?? true),
                })
              }
              className={`h-9 px-3.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                (preferences?.autoSyncEnabled ?? true)
                  ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                  : 'border-slate-200 dark:border-[#2A313D] text-slate-600 dark:text-[#9CA3AF]'
              }`}
            >
              {(preferences?.autoSyncEnabled ?? true) ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-[#1E242E]">
            <div>
              <label
                htmlFor="sync-interval-select"
                className="text-sm font-medium text-slate-900 dark:text-[#F3F5F7]"
              >
                Auto-Sync Interval
              </label>
              <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                Minimum cooldown between automatic sync checks.
              </p>
            </div>
            <select
              id="sync-interval-select"
              value={preferences?.syncIntervalMinutes ?? DEFAULT_SYNC_INTERVAL_MINUTES}
              onChange={(e) =>
                void updatePreferences({ syncIntervalMinutes: Number(e.target.value) })
              }
              className="h-10 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-sm text-slate-900 dark:text-[#F3F5F7] cursor-pointer"
            >
              <option value={5}>Every 5 minutes</option>
              <option value={15}>Every 15 minutes</option>
              <option value={30}>Every 30 minutes</option>
              <option value={60}>Every 60 minutes</option>
            </select>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-[#1E242E]">
            <div>
              <label
                htmlFor="default-country-input"
                className="text-sm font-medium text-slate-900 dark:text-[#F3F5F7] inline-flex items-center gap-1.5"
              >
                <Globe className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                <span>Default Country</span>
              </label>
              <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                Used for national leaderboard context (default: {DEFAULT_COUNTRY}).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="default-country-input"
                type="text"
                value={countryInput}
                onChange={(e) => setCountryInput(e.target.value)}
                className="h-10 w-44 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-sm text-slate-900 dark:text-[#F3F5F7]"
              />
              <button
                type="button"
                onClick={() => void handleSaveCountry()}
                className="h-10 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {savedNotice && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{savedNotice ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Board & Replay Preferences */}
      <section
        aria-labelledby="settings-board-heading"
        className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 space-y-5"
      >
        <div className="flex items-start gap-3">
          <Grid2x2 className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2
              id="settings-board-heading"
              className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7]"
            >
              Chessboard & Replay Customization
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-[#9CA3AF]">
              Customize board square colors, piece styles, move highlights, audio, and playback speed.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-2">
              Board Color Theme
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
                const pal = BOARD_THEMES[id];
                const active = boardSettings.boardTheme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => void updateBoardSettings({ boardTheme: id })}
                    className={`px-2.5 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                        : 'border-slate-200 dark:border-[#2A313D] text-slate-700 dark:text-[#D1D5DB]'
                    }`}
                  >
                    <span className="inline-flex rounded-xs overflow-hidden border border-black/15 shrink-0">
                      <span className="w-3 h-3" style={{ backgroundColor: pal.lightSquare }} />
                      <span className="w-3 h-3" style={{ backgroundColor: pal.darkSquare }} />
                    </span>
                    <span className="truncate">{pal.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="settings-piece-style"
                className="block text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-1.5"
              >
                Piece Style
              </label>
              <select
                id="settings-piece-style"
                value={boardSettings.pieceStyle}
                onChange={(e) =>
                  void updateBoardSettings({ pieceStyle: e.target.value as PieceStyleId })
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-sm text-slate-900 dark:text-[#F3F5F7] cursor-pointer"
              >
                <option value="neo">Neo (Modern Chess.com Style)</option>
                <option value="classic">Classic Staunton</option>
                <option value="minimal">Minimalist Geometric</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="settings-playback-speed"
                className="block text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-1.5"
              >
                Default Replay Speed
              </label>
              <select
                id="settings-playback-speed"
                value={boardSettings.playbackSpeed}
                onChange={(e) =>
                  void updateBoardSettings({
                    playbackSpeed: Number(e.target.value) as PlaybackSpeedOption,
                  })
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-sm text-slate-900 dark:text-[#F3F5F7] cursor-pointer"
              >
                <option value={0.5}>0.5x (Slow)</option>
                <option value={1}>1x (Normal)</option>
                <option value={1.5}>1.5x (Fast)</option>
                <option value={2}>2x (Rapid)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-[#1E242E] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { key: 'showCoordinates' as const, label: 'Show Coordinates' },
            { key: 'highlightLastMove' as const, label: 'Highlight Last Move' },
            { key: 'animateMoves' as const, label: 'Move Animations' },
            { key: 'soundEnabled' as const, label: 'Move Sound Effects' },
          ].map((opt) => (
            <label
              key={opt.key}
              className="inline-flex items-center gap-2 text-slate-700 dark:text-[#D1D5DB] cursor-pointer"
            >
              <input
                type="checkbox"
                checked={boardSettings[opt.key]}
                onChange={(e) => void updateBoardSettings({ [opt.key]: e.target.checked })}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Analytics Preferences */}
      <section
        aria-labelledby="settings-analytics-heading"
        className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 space-y-5"
      >
        <div className="flex items-start gap-3">
          <BarChart3 className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2
              id="settings-analytics-heading"
              className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7]"
            >
              Analytics Defaults
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-[#9CA3AF]">
              Choose default filter windows and opponent rating tier thresholds.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="settings-default-mode"
              className="block text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-1.5"
            >
              Default Mode Filter
            </label>
            <select
              id="settings-default-mode"
              value={preferences?.defaultAnalyticsMode ?? 'all'}
              onChange={(e) =>
                void updatePreferences({
                  defaultAnalyticsMode: e.target.value as AnalyticsModeFilter,
                })
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-sm text-slate-900 dark:text-[#F3F5F7] cursor-pointer"
            >
              <option value="all">All Modes</option>
              <option value="rapid">Rapid</option>
              <option value="blitz">Blitz</option>
              <option value="bullet">Bullet</option>
              <option value="daily">Daily</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-default-range"
              className="block text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-1.5"
            >
              Default Date Window
            </label>
            <select
              id="settings-default-range"
              value={preferences?.defaultDateRange ?? 'all_time'}
              onChange={(e) =>
                void updatePreferences({
                  defaultDateRange: e.target.value as Exclude<AnalyticsDateRangePreset, 'custom'>,
                })
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-sm text-slate-900 dark:text-[#F3F5F7] cursor-pointer"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="this_month">This Month</option>
              <option value="this_year">This Year</option>
              <option value="all_time">All Time</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-opp-threshold"
              className="block text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-1.5"
            >
              Opponent Tier Threshold
            </label>
            <select
              id="settings-opp-threshold"
              value={preferences?.opponentRatingThreshold ?? DEFAULT_OPPONENT_RATING_THRESHOLD}
              onChange={(e) =>
                void updatePreferences({ opponentRatingThreshold: Number(e.target.value) })
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#0B0E11] text-sm text-slate-900 dark:text-[#F3F5F7] cursor-pointer"
            >
              <option value={50}>±50 Elo</option>
              <option value={100}>±100 Elo</option>
              <option value={150}>±150 Elo</option>
              <option value={200}>±200 Elo</option>
            </select>
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section
        aria-labelledby="settings-appearance-heading"
        className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6"
      >
        <h2
          id="settings-appearance-heading"
          className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7]"
        >
          Appearance
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-[#9CA3AF]">
          Choose between the default deep charcoal dark theme or crisp light theme.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            aria-pressed={theme === 'dark'}
            className={`h-10 px-4 rounded-lg border text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                : 'border-slate-200 dark:border-[#2A313D] text-slate-700 dark:text-[#D1D5DB] hover:bg-slate-50 dark:hover:bg-[#1A1F27]'
            }`}
          >
            <Moon className="w-4 h-4" aria-hidden="true" />
            <span>Dark Theme</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme('light')}
            aria-pressed={theme === 'light'}
            className={`h-10 px-4 rounded-lg border text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
              theme === 'light'
                ? 'border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                : 'border-slate-200 dark:border-[#2A313D] text-slate-700 dark:text-[#D1D5DB] hover:bg-slate-50 dark:hover:bg-[#1A1F27]'
            }`}
          >
            <Sun className="w-4 h-4" aria-hidden="true" />
            <span>Light Theme</span>
          </button>
        </div>
      </section>

      {/* Connected Chess.com Account */}
      <section
        aria-labelledby="settings-account-heading"
        className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 space-y-5"
      >
        <div>
          <h2
            id="settings-account-heading"
            className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7]"
          >
            Chess.com Account
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#9CA3AF]">
            Manage your connected Chess.com profile and saved accounts.
          </p>
        </div>

        {connectedUsername ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg border border-slate-200 dark:border-[#252B36] bg-slate-50 dark:bg-[#0B0E11]">
            <div className="flex items-center gap-3 min-w-0">
              <UserCheck className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7] truncate">
                  {connectedUsername}
                </p>
                <p className="text-xs text-slate-500 dark:text-[#8B949E]">
                  {lastSyncedAt
                    ? `Last synced ${formatLastOnline(Math.floor(lastSyncedAt / 1000))}`
                    : 'Connected'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void refreshAccount()}
                disabled={isRefreshing}
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-white dark:bg-[#13171D] text-xs font-medium text-slate-700 dark:text-[#D1D5DB] hover:bg-slate-100 dark:hover:bg-[#1A1F27] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-500' : ''}`}
                  aria-hidden="true"
                />
                <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
              </button>

              <button
                type="button"
                onClick={disconnectAccount}
                className="h-9 px-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Disconnect</span>
              </button>
            </div>
          </div>
        ) : (
          <ConnectAccountCard mode="onboarding" />
        )}

        {savedAccounts.length > 0 && (
          <div className="pt-4 border-t border-slate-200 dark:border-[#252B36]">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#8B949E]">
              Saved Account History
            </h3>
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-[#1E242E]">
              {savedAccounts.map((user) => (
                <li key={user} className="py-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void connectAccount(user)}
                    className="text-sm font-medium text-slate-700 dark:text-[#D1D5DB] hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer text-left"
                  >
                    {user}
                    {user === connectedUsername && (
                      <span className="ml-2 text-xs text-emerald-600 dark:text-emerald-400">
                        (Active)
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => forgetSavedAccount(user)}
                    aria-label={`Remove ${user} from saved accounts`}
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Local Cache */}
      <section
        aria-labelledby="settings-cache-heading"
        className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <Database className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2
              id="settings-cache-heading"
              className="text-base font-semibold text-slate-900 dark:text-[#F3F5F7]"
            >
              Local API Cache
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-[#9CA3AF]">
              Successful Chess.com responses are cached locally for 15 minutes to minimize API
              requests. Currently caching{' '}
              <span className="font-mono-tabular font-medium text-slate-900 dark:text-[#F3F5F7]">
                {cacheCount}
              </span>{' '}
              {cacheCount === 1 ? 'profile' : 'profiles'}.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={clearCache}
          disabled={cacheCount === 0}
          className="h-10 px-4 rounded-lg border border-slate-200 dark:border-[#2A313D] text-xs font-medium text-slate-700 dark:text-[#D1D5DB] hover:bg-slate-100 dark:hover:bg-[#1A1F27] disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          Clear Cache
        </button>
      </section>
    </div>
  );
}

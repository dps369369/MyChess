import { Database, LogOut, Moon, RefreshCw, Sun, Trash2, UserCheck } from 'lucide-react';
import { ConnectAccountCard } from '../components/ConnectAccountCard';
import { useAppContext } from '../context/AppContext';
import { formatLastOnline } from '../utils/chessStats';

export function SettingsPage() {
  const {
    theme,
    setTheme,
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

  return (
    <div className="max-w-3xl space-y-6">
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

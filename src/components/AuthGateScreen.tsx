import { LogIn, ShieldCheck, Wifi, WifiOff, Moon, Sun, Loader2, AlertCircle } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAppContext } from '../context/AppContext';
import { APP_VERSION } from '../types/chess';

export function AuthGateScreen() {
  const {
    theme,
    toggleTheme,
    firebaseStatus,
    authLoading,
    authError,
    signInWithGoogle,
    clearAuthError,
  } = useAppContext();

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] dark:bg-[#0B0E11] text-slate-900 dark:text-[#F3F5F7]">
      <header className="h-16 px-4 sm:px-8 border-b border-slate-200 dark:border-[#252B36] bg-white/80 dark:bg-[#10141A]/80 backdrop-blur-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BrandLogo className="w-8 h-8 shrink-0" />
          <span className="font-display font-semibold text-base tracking-tight whitespace-nowrap">
            My Chess
          </span>
          <span className="text-xs font-mono-tabular text-slate-400 dark:text-[#6B7280]">
            {APP_VERSION}
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="h-10 px-3 rounded-lg border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>Light</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-slate-700" aria-hidden="true" />
              <span>Dark</span>
            </>
          )}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Personal Chess Analytics Platform
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-[#F3F5F7] text-balance">
              Sign in to sync your Chess.com analytics
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
              Sign in with your Google account to unlock private Cloud Firestore persistence,
              complete Chess.com game & PGN synchronization, and cross-device progress tracking.
            </p>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-[#252B36] bg-slate-50 dark:bg-[#0B0E11] text-xs">
            <span className="text-slate-600 dark:text-[#9CA3AF]">Cloud Firestore Status</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              {firebaseStatus === 'connected' ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  <span className="text-emerald-600 dark:text-emerald-400">Connected</span>
                </>
              ) : firebaseStatus === 'offline' ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
                  <span className="text-rose-600 dark:text-rose-400">Offline</span>
                </>
              ) : (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" aria-hidden="true" />
                  <span className="text-slate-600 dark:text-[#9CA3AF]">Connecting...</span>
                </>
              )}
            </span>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <div className="flex-1 space-y-1">
                <p>{authError}</p>
                <button
                  type="button"
                  onClick={clearAuthError}
                  className="text-xs underline hover:no-underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={authLoading}
            className="w-full h-11 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#13171D]"
          >
            {authLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Sign in with Google</span>
              </>
            )}
          </button>

          <div className="pt-4 border-t border-slate-200 dark:border-[#252B36] flex items-start gap-2.5 text-xs text-slate-500 dark:text-[#8B949E]">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Your imported games, ratings, and settings are isolated strictly to your signed-in
              account using user-scoped Firestore security rules. No Chess.com password is ever
              requested.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

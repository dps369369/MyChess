import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Loader2, Search, UserCheck } from 'lucide-react';
import { useChessAccount } from '../hooks/useChessAccount';
import { DEFAULT_COUNTRY, DEFAULT_SUGGESTED_USERNAME } from '../types/chess';
import { validateChessUsername } from '../utils/chessStats';

interface ConnectAccountCardProps {
  mode?: 'onboarding' | 'switch';
  onSuccess?: () => void;
  onCancel?: () => void;
}

const SAMPLE_PROFILES = [DEFAULT_SUGGESTED_USERNAME, 'hikaru', 'magnuscarlsen'];

export function ConnectAccountCard({
  mode = 'onboarding',
  onSuccess,
  onCancel,
}: ConnectAccountCardProps) {
  const {
    connectedUsername,
    savedAccounts,
    isLoading,
    error,
    connectAccount,
    clearError,
  } = useChessAccount();

  const [usernameInput, setUsernameInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (error) {
      setLocalError(error.message);
    }
  }, [error]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUsernameInput(e.target.value);
    if (localError) setLocalError(null);
    if (error) clearError();
  };

  const submitUsername = async (target: string) => {
    const validation = validateChessUsername(target);
    if (!validation.valid) {
      setLocalError(validation.error || 'Please enter a valid Chess.com username.');
      return;
    }
    setLocalError(null);
    const ok = await connectAccount(validation.normalized);
    if (ok) {
      setUsernameInput('');
      onSuccess?.();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitUsername(usernameInput);
  };

  const otherSavedAccounts = savedAccounts.filter((u) => u !== connectedUsername);

  return (
    <section
      aria-labelledby="connect-account-heading"
      className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 sm:p-8"
    >
      <div className="max-w-xl">
        <h2
          id="connect-account-heading"
          className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-[#F3F5F7]"
        >
          {mode === 'switch' ? 'Switch Chess.com Account' : 'Connect your Chess.com account'}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
          Enter any public Chess.com username (for example, {DEFAULT_SUGGESTED_USERNAME}) to sync
          your profile, ratings, and full game history. Default country: {DEFAULT_COUNTRY}. No
          Chess.com password is required.
        </p>

        <form onSubmit={handleSubmit} className="mt-6" noValidate>
          <label
            htmlFor="chesscom-username-input"
            className="block text-xs font-medium text-slate-700 dark:text-[#D1D5DB] mb-2"
          >
            Chess.com Username
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 dark:text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="chesscom-username-input"
                type="text"
                name="username"
                autoComplete="off"
                spellCheck={false}
                placeholder={`e.g. ${DEFAULT_SUGGESTED_USERNAME}`}
                value={usernameInput}
                onChange={handleInputChange}
                disabled={isLoading}
                aria-invalid={Boolean(localError)}
                aria-describedby={localError ? 'username-error-msg' : undefined}
                className="w-full h-11 pl-10 pr-4 rounded-lg text-sm bg-slate-50 dark:bg-[#0B0E11] border border-slate-300 dark:border-[#2A313D] text-slate-900 dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-[#6B7280] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 disabled:opacity-60 transition-colors"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                disabled={isLoading}
                className="h-11 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#13171D] disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <span>Connect Account</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>

              {mode === 'switch' && onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isLoading}
                  className="h-11 px-4 rounded-lg border border-slate-300 dark:border-[#2A313D] text-slate-700 dark:text-[#D1D5DB] hover:bg-slate-100 dark:hover:bg-[#1A1F27] text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          {localError && (
            <div
              id="username-error-msg"
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{localError}</span>
            </div>
          )}
        </form>

        {otherSavedAccounts.length > 0 && (
          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-[#252B36]">
            <p className="text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-2.5">
              Recently connected accounts
            </p>
            <div className="flex flex-wrap gap-2">
              {otherSavedAccounts.map((saved) => (
                <button
                  key={saved}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setUsernameInput(saved);
                    void submitUsername(saved);
                  }}
                  className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#1A1F27] hover:border-emerald-500/50 text-xs font-medium text-slate-700 dark:text-[#E5E7EB] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  <span>{saved}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'onboarding' && (
          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-[#252B36]">
            <p className="text-xs font-medium text-slate-500 dark:text-[#8B949E] mb-2.5">
              Or test with a public Chess.com player
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PROFILES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setUsernameInput(sample);
                    void submitUsername(sample);
                  }}
                  className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252B36] bg-slate-50 dark:bg-[#0B0E11] hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 text-xs font-medium text-slate-600 dark:text-[#9CA3AF] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

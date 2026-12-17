import { useEffect, useState } from 'react';
import { ArrowLeftRight, ExternalLink, LogOut, RefreshCw, User } from 'lucide-react';
import type { ChessAccountPayload } from '../types/chess';
import {
  formatArchiveMonthLabel,
  formatCountryDisplay,
  formatLastOnline,
  formatUnixDate,
} from '../utils/chessStats';

interface ProfileOverviewCardProps {
  data: ChessAccountPayload;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSwitchAccount: () => void;
  onDisconnect: () => void;
}

export function ProfileOverviewCard({
  data,
  isRefreshing,
  onRefresh,
  onSwitchAccount,
  onDisconnect,
}: ProfileOverviewCardProps) {
  const { profile, country, archives } = data;
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [profile.avatar, profile.username]);

  const displayName = profile.name?.trim() ? profile.name.trim() : 'Not available';
  const chessTitle = profile.title?.trim() ? profile.title.trim() : 'Not available';
  const countryLabel = formatCountryDisplay(country, profile.country);
  const joinedLabel = formatUnixDate(profile.joined);
  const lastOnlineLabel = formatLastOnline(profile.last_online);
  const latestArchive = archives.length > 0 ? archives[archives.length - 1] : undefined;
  const latestArchiveLabel = formatArchiveMonthLabel(latestArchive);

  const initials = (profile.name || profile.username || 'MC').slice(0, 2).toUpperCase();

  return (
    <section
      aria-labelledby="profile-overview-heading"
      className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 sm:p-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          {profile.avatar && !avatarFailed ? (
            <img
              src={profile.avatar}
              alt={`${profile.username} Chess.com avatar`}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl object-cover border border-slate-200 dark:border-[#2A313D] shrink-0 bg-slate-100 dark:bg-[#1A1F27]"
            />
          ) : (
            <div
              className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl border border-slate-200 dark:border-[#2A313D] bg-slate-100 dark:bg-[#1A1F27] flex items-center justify-center shrink-0 text-slate-600 dark:text-[#9CA3AF]"
              aria-hidden="true"
            >
              {initials ? (
                <span className="font-display font-semibold text-lg tracking-tight">{initials}</span>
              ) : (
                <User className="w-7 h-7" />
              )}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              {profile.title && (
                <span className="text-xs font-mono-tabular font-semibold tracking-wider text-emerald-700 dark:text-emerald-400">
                  {profile.title}
                </span>
              )}
              <h2
                id="profile-overview-heading"
                className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-[#F3F5F7] truncate"
              >
                {profile.username}
              </h2>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 sm:gap-x-2 gap-y-1 text-sm text-slate-600 dark:text-[#9CA3AF]">
              <span>{displayName}</span>
              <span className="hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span>{countryLabel}</span>
              {profile.url && (
                <>
                  <span className="hidden sm:inline" aria-hidden="true">
                    ·
                  </span>
                  <a
                    href={profile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline font-medium whitespace-nowrap"
                  >
                    <span>Chess.com Profile</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-10 px-3.5 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#1A1F27] hover:bg-slate-100 dark:hover:bg-[#222832] text-xs font-medium text-slate-700 dark:text-[#E5E7EB] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-500' : ''}`}
              aria-hidden="true"
            />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh Data'}</span>
          </button>

          <button
            type="button"
            onClick={onSwitchAccount}
            className="h-10 px-3.5 rounded-lg border border-slate-200 dark:border-[#2A313D] bg-slate-50 dark:bg-[#1A1F27] hover:bg-slate-100 dark:hover:bg-[#222832] text-xs font-medium text-slate-700 dark:text-[#E5E7EB] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Switch Account</span>
          </button>

          <button
            type="button"
            onClick={onDisconnect}
            className="h-10 px-3.5 rounded-lg border border-slate-200 dark:border-[#2A313D] hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-medium text-slate-600 dark:text-[#9CA3AF] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Disconnect</span>
          </button>
        </div>
      </div>

      <dl className="mt-6 pt-5 border-t border-slate-200 dark:border-[#252B36] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div>
          <dt className="text-xs text-slate-500 dark:text-[#8B949E]">Display Name</dt>
          <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-[#F3F5F7] truncate">
            {displayName}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-[#8B949E]">Country</dt>
          <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-[#F3F5F7] truncate">
            {countryLabel}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-[#8B949E]">Chess Title</dt>
          <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-[#F3F5F7]">
            {chessTitle}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-[#8B949E]">Account Created</dt>
          <dd className="mt-1 text-sm font-medium font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
            {joinedLabel}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-[#8B949E]">Last Online</dt>
          <dd className="mt-1 text-sm font-medium font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
            {lastOnlineLabel}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-[#8B949E]">Monthly Archives</dt>
          <dd className="mt-1 text-sm font-medium font-mono-tabular text-slate-900 dark:text-[#F3F5F7]">
            {archives.length > 0 ? `${archives.length} (${latestArchiveLabel})` : '0'}
          </dd>
        </div>
      </dl>
    </section>
  );
}

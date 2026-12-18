import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PlayCircle,
  RefreshCw,
  SearchCheck,
  Settings,
  Sun,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { NAVIGATION_SECTIONS, getNavItemById } from '../config/navigation';
import { useAppContext } from '../context/AppContext';
import { APP_VERSION, type NavRouteId } from '../types/chess';
import { BrandLogo } from '../components/BrandLogo';

const ROUTE_ICONS: Record<NavRouteId, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  'game-replay': PlayCircle,
  'game-review': SearchCheck,
  'game-history': History,
  performance: BarChart3,
  openings: BookOpen,
  'ai-coach': Bot,
  'progress-reports': FileText,
  rankings: Trophy,
  settings: Settings,
};

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const {
    theme,
    toggleTheme,
    activeRoute,
    setActiveRoute,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    connectedUsername,
    isRefreshing,
    refreshAccount,
    authUser,
    signOutUser,
  } = useAppContext();

  const [avatarFailed, setAvatarFailed] = useState(false);
  const currentNav = getNavItemById(activeRoute);

  useEffect(() => {
    setAvatarFailed(false);
  }, [authUser?.photoURL]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen, setMobileMenuOpen]);

  const renderNavSections = (collapsed: boolean) => (
    <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
      {NAVIGATION_SECTIONS.map((section) => (
        <div key={section.title}>
          {!collapsed ? (
            <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-400 dark:text-[#6B7280] select-none">
              {section.title}
            </p>
          ) : (
            <div className="my-2 mx-3 border-t border-slate-200 dark:border-[#252B36]" />
          )}

          <ul className="space-y-1">
            {section.items.map((item) => {
              const Icon = ROUTE_ICONS[item.id];
              const isActive = activeRoute === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setActiveRoute(item.id)}
                    title={collapsed ? item.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      collapsed ? 'justify-center px-0' : 'justify-between'
                    } ${
                      isActive
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-[#9CA3AF] hover:bg-slate-100 dark:hover:bg-[#1A1F27] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-emerald-600 dark:text-emerald-400' : ''
                        }`}
                        aria-hidden="true"
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </span>

                    {!collapsed && item.phase === 2 && (
                      <span className="text-[11px] font-normal text-slate-400 dark:text-[#6B7280] shrink-0">
                        Soon
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FA] dark:bg-[#0B0E11] text-slate-900 dark:text-[#F3F5F7]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Sidebar"
        className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#10141A] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div
          className={`h-16 px-4 border-b border-slate-200 dark:border-[#252B36] flex items-center ${
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveRoute('dashboard')}
            className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg cursor-pointer"
            aria-label="My Chess Dashboard"
          >
            <BrandLogo className="w-8 h-8 shrink-0" />
            {!sidebarCollapsed && (
              <div className="flex items-baseline gap-1.5">
                <span className="font-display font-semibold text-base tracking-tight text-slate-900 dark:text-[#F3F5F7] whitespace-nowrap">
                  My Chess
                </span>
                <span className="text-[11px] font-mono-tabular text-slate-400 dark:text-[#6B7280]">
                  {APP_VERSION}
                </span>
              </div>
            )}
          </button>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label="Collapse sidebar"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-[#8B949E] hover:bg-slate-100 dark:hover:bg-[#1A1F27] hover:text-slate-900 dark:hover:text-[#F3F5F7] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="pt-3 flex justify-center">
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label="Expand sidebar"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-[#8B949E] hover:bg-slate-100 dark:hover:bg-[#1A1F27] hover:text-slate-900 dark:hover:text-[#F3F5F7] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {renderNavSections(sidebarCollapsed)}

        {authUser && (
          <div className="p-3 border-t border-slate-200 dark:border-[#252B36]">
            {sidebarCollapsed ? (
              <div className="flex flex-col items-center gap-2">
                {authUser.photoURL && !avatarFailed ? (
                  <img
                    src={authUser.photoURL}
                    alt={authUser.displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-[#2A313D]"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center justify-center">
                    {(authUser.displayName || 'MC').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-[#8B949E] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {authUser.photoURL && !avatarFailed ? (
                    <img
                      src={authUser.photoURL}
                      alt={authUser.displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-[#2A313D] shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center justify-center shrink-0">
                      {(authUser.displayName || 'MC').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-[#F3F5F7] truncate">
                      {authUser.displayName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#8B949E] truncate">
                      {authUser.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-[#8B949E] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation"
            className="relative z-10 w-72 max-w-[85vw] h-full flex flex-col bg-white dark:bg-[#10141A] border-r border-slate-200 dark:border-[#252B36]"
          >
            <div className="h-16 px-4 border-b border-slate-200 dark:border-[#252B36] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandLogo className="w-8 h-8 shrink-0" />
                <span className="font-display font-semibold text-base tracking-tight text-slate-900 dark:text-[#F3F5F7]">
                  My Chess
                </span>
                <span className="text-[11px] font-mono-tabular text-slate-400 dark:text-[#6B7280]">
                  {APP_VERSION}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 dark:text-[#8B949E] hover:bg-slate-100 dark:hover:bg-[#1A1F27] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavSections(false)}
            {authUser && (
              <div className="p-4 border-t border-slate-200 dark:border-[#252B36] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-[#F3F5F7] truncate">
                    {authUser.displayName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#8B949E] truncate">
                    {authUser.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void signOutUser();
                  }}
                  className="h-9 px-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs font-medium text-rose-600 dark:text-rose-400 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-[#252B36] bg-white/80 dark:bg-[#10141A]/80 backdrop-blur-sm sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-10 h-10 rounded-lg border border-slate-200 dark:border-[#252B36] flex items-center justify-center text-slate-700 dark:text-[#D1D5DB] hover:bg-slate-100 dark:hover:bg-[#1A1F27] shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-[#F3F5F7] truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {connectedUsername && (
              <button
                type="button"
                onClick={() => setActiveRoute('dashboard')}
                className="hidden sm:inline-flex h-10 px-3 rounded-lg border border-slate-200 dark:border-[#252B36] bg-slate-50 dark:bg-[#13171D] items-center gap-2 text-xs font-medium text-slate-700 dark:text-[#D1D5DB] hover:border-emerald-500/40 whitespace-nowrap shrink-0 cursor-pointer"
                title={`Connected to ${connectedUsername}`}
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                <span className="max-w-[140px] truncate">{connectedUsername}</span>
              </button>
            )}

            {connectedUsername && (
              <button
                type="button"
                onClick={() => void refreshAccount()}
                disabled={isRefreshing}
                aria-label="Refresh Chess.com data"
                className="h-10 px-3 rounded-lg border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-500' : ''}`}
                  aria-hidden="true"
                />
                <span className="hidden md:inline">
                  {isRefreshing ? 'Refreshing...' : 'Refresh'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="h-10 px-3 rounded-lg border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] hover:bg-slate-50 dark:hover:bg-[#1A1F27] text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-700" aria-hidden="true" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

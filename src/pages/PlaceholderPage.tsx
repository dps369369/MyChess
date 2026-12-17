import { ArrowLeft, CalendarClock, Layers } from 'lucide-react';
import { getNavItemById } from '../config/navigation';
import { useAppContext } from '../context/AppContext';
import type { NavRouteId } from '../types/chess';

type FutureRouteId = Exclude<NavRouteId, 'dashboard' | 'game-history' | 'rankings' | 'settings'>;

const FUTURE_ROADMAP_DETAILS: Record<
  FutureRouteId,
  {
    plannedPhase: string;
    capabilities: string[];
    dataDependency: string;
  }
> = {
  'game-review': {
    plannedPhase: 'V1.2 · Engine Integration',
    capabilities: [
      'Client/server Stockfish evaluation per half-move',
      'Move quality classification (Brilliant, Best, Inaccuracy, Mistake, Blunder)',
      'Interactive board replay with evaluation bar and best-line suggestions',
    ],
    dataDependency: 'Uses your imported PGN game history stored in Cloud Firestore.',
  },
  performance: {
    plannedPhase: 'V1.2 · Deep Analytics',
    capabilities: [
      'Rating progression over custom time windows',
      'White vs Black win-rate and accuracy splits',
      'Time-management and endgame conversion metrics',
    ],
    dataDependency: 'Aggregated from your imported game archives and future engine evaluations.',
  },
  openings: {
    plannedPhase: 'V1.2 · Opening Repertoire',
    capabilities: [
      'ECO opening tree grouped by White and Black repertoires',
      'Win/draw/loss rates and average centipawn loss per opening',
      'Detection of recurring early-game sidelines and trouble lines',
    ],
    dataDependency: 'Derived from parsed PGN headers and opening moves in Firestore.',
  },
  'ai-coach': {
    plannedPhase: 'V1.3 · Gemini Chess Coach',
    capabilities: [
      'Natural-language post-game explanations grounded in Stockfish lines',
      'Personalized study priorities based on recurring tactical or positional leaks',
      'Server-side Gemini integration keeping API credentials private',
    ],
    dataDependency: 'Combines analyzed game history with server-side Gemini coaching.',
  },
  'progress-reports': {
    plannedPhase: 'V1.3 · Longitudinal Tracking',
    capabilities: [
      'Weekly and monthly structured improvement digests',
      'Accuracy trendlines across Rapid, Blitz, and Bullet',
      'Milestone tracking against target rating goals',
    ],
    dataDependency: 'Built from stored game analyses and rating snapshots over time.',
  },
};

export function PlaceholderPage({ routeId }: { routeId: FutureRouteId }) {
  const { setActiveRoute, connectedUsername, accountData, totalImportedGames } = useAppContext();
  const nav = getNavItemById(routeId);
  const details = FUTURE_ROADMAP_DETAILS[routeId];

  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <CalendarClock className="w-4 h-4" aria-hidden="true" />
          <span>{details.plannedPhase}</span>
        </div>

        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 dark:text-[#F3F5F7]">
          {nav.label} is scheduled for a future release
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
          {nav.description}. My Chess V1.1 already stores your Chess.com profile, ratings, and
          imported PGN game history in Cloud Firestore so this module can build directly on your
          synced dataset.
        </p>

        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-[#252B36]">
          <h3 className="text-xs font-semibold tracking-wider uppercase text-slate-500 dark:text-[#8B949E]">
            Planned Capabilities
          </h3>
          <ul className="mt-3 space-y-2.5">
            {details.capabilities.map((cap) => (
              <li
                key={cap}
                className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-[#D1D5DB]"
              >
                <Layers
                  className="w-4 h-4 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                  aria-hidden="true"
                />
                <span>{cap}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-[#252B36] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-500 dark:text-[#8B949E]">
            {connectedUsername && accountData ? (
              <span>
                Connected as{' '}
                <strong className="text-slate-800 dark:text-[#E5E7EB]">
                  {accountData.profile.username}
                </strong>{' '}
                · {totalImportedGames} games synced in Firestore ({accountData.archives.length}{' '}
                archives)
              </span>
            ) : (
              <span>{details.dataDependency}</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActiveRoute('dashboard')}
            className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
}

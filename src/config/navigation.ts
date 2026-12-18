import type { NavRouteId } from '../types/chess';

export interface NavItemConfig {
  id: NavRouteId;
  label: string;
  phase: 1 | 2;
  description: string;
}

export interface NavSectionConfig {
  title: 'OVERVIEW' | 'ANALYSIS' | 'IMPROVEMENT' | 'SYSTEM';
  items: NavItemConfig[];
}

export const NAVIGATION_SECTIONS: NavSectionConfig[] = [
  {
    title: 'OVERVIEW',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        phase: 1,
        description: 'Chess.com profile, live ratings, sync status, and performance metrics',
      },
    ],
  },
  {
    title: 'ANALYSIS',
    items: [
      {
        id: 'game-replay',
        label: 'Game Replay',
        phase: 1,
        description: 'Interactive Chess.com-style 8x8 board replay, move list, clocks, and PGN controls',
      },
      {
        id: 'game-history',
        label: 'Game History',
        phase: 1,
        description: 'Paginated Chess.com game archive and PGN explorer synced in Firestore',
      },
      {
        id: 'performance',
        label: 'Analytics',
        phase: 1,
        description:
          'Advanced statistics, interactive charts, opponent analysis, and monthly reports',
      },
      {
        id: 'game-review',
        label: 'Game Review',
        phase: 2,
        description: 'V1.4–V1.5 Stockfish board evaluation and move classification',
      },
      {
        id: 'openings',
        label: 'Openings',
        phase: 2,
        description: 'V1.6 ECO repertoire explorer and opening win-rate diagnostics',
      },
    ],
  },
  {
    title: 'IMPROVEMENT',
    items: [
      {
        id: 'ai-coach',
        label: 'AI Coach',
        phase: 2,
        description: 'Personalized Gemini chess coaching based on your real games',
      },
      {
        id: 'progress-reports',
        label: 'Progress Reports',
        phase: 2,
        description: 'Weekly and monthly rating trajectory and habit summaries',
      },
      {
        id: 'rankings',
        label: 'Rankings',
        phase: 1,
        description: 'Global and Bangladesh rating leaderboards where verified data is available',
      },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      {
        id: 'settings',
        label: 'Settings',
        phase: 1,
        description: 'Google account, Chess.com connection, sync preferences, and theme',
      },
    ],
  },
];

export function getNavItemById(id: NavRouteId): NavItemConfig {
  for (const section of NAVIGATION_SECTIONS) {
    const found = section.items.find((item) => item.id === id);
    if (found) return found;
  }
  return NAVIGATION_SECTIONS[0].items[0];
}

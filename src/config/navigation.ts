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
        description: 'Chess.com profile, live ratings, and performance metrics',
      },
    ],
  },
  {
    title: 'ANALYSIS',
    items: [
      {
        id: 'game-review',
        label: 'Game Review',
        phase: 2,
        description: 'Interactive Stockfish board evaluation and move classification',
      },
      {
        id: 'game-history',
        label: 'Game History',
        phase: 2,
        description: 'Automatic monthly Chess.com game archive explorer',
      },
      {
        id: 'performance',
        label: 'Performance',
        phase: 2,
        description: 'Deep time-control, color, and phase accuracy breakdowns',
      },
      {
        id: 'openings',
        label: 'Openings',
        phase: 2,
        description: 'ECO repertoire explorer and opening win-rate diagnostics',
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
        phase: 2,
        description: 'Global and Bangladesh rating leaderboards where data permits',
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
        description: 'Connected account management, local cache, and theme preferences',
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

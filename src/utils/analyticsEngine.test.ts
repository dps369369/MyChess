import assert from 'node:assert/strict';
import test from 'node:test';
import type { StoredChessGame } from '../types/chess';
import {
  buildCachedAnalyticsSummary,
  computeFilteredAnalytics,
  computeStreaks,
  filterGames,
  type AnalyticsFilterState,
} from './analyticsEngine';

const NOW_MS = Date.UTC(2026, 4, 15, 12, 0, 0); // May 15, 2026 UTC
const sec = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);

function makeGame(
  id: string,
  overrides: Partial<StoredChessGame> = {},
): StoredChessGame {
  return {
    uid: 'user-1',
    gameId: id,
    chessUsername: 'legendarydps',
    archiveMonth: '2026/05',
    url: `https://www.chess.com/game/live/${id}`,
    timeClass: 'rapid',
    rated: true,
    endTime: sec('2026-05-10T10:00:00Z'),
    playerColor: 'white',
    playerRating: 1400,
    opponentUsername: 'opp',
    opponentRating: 1400,
    playerResult: 'win',
    pgn: '',
    ...overrides,
  };
}

const SAMPLE_GAMES: StoredChessGame[] = [
  makeGame('g1', {
    endTime: sec('2026-04-02T10:00:00Z'),
    archiveMonth: '2026/04',
    timeClass: 'rapid',
    playerColor: 'white',
    playerRating: 1320,
    opponentRating: 1200, // weaker (-120)
    opponentUsername: 'alpha',
    playerResult: 'win',
  }),
  makeGame('g2', {
    endTime: sec('2026-04-12T10:00:00Z'),
    archiveMonth: '2026/04',
    timeClass: 'rapid',
    playerColor: 'black',
    playerRating: 1330,
    opponentRating: 1450, // stronger (+120)
    opponentUsername: 'beta',
    playerResult: 'win',
  }),
  makeGame('g3', {
    endTime: sec('2026-05-05T10:00:00Z'),
    archiveMonth: '2026/05',
    timeClass: 'blitz',
    playerColor: 'white',
    playerRating: 1250,
    opponentRating: 1275, // similar (+25)
    opponentUsername: 'gamma',
    playerResult: 'loss',
  }),
  makeGame('g4', {
    endTime: sec('2026-05-10T10:00:00Z'),
    archiveMonth: '2026/05',
    timeClass: 'rapid',
    playerColor: 'white',
    playerRating: 1345,
    opponentRating: 1520, // stronger (+175)
    opponentUsername: 'grand_opp',
    playerResult: 'win',
  }),
  makeGame('g5', {
    endTime: sec('2026-05-15T09:00:00Z'),
    archiveMonth: '2026/05',
    timeClass: 'rapid',
    playerColor: 'black',
    playerRating: 1360,
    opponentRating: 1350, // similar (-10)
    opponentUsername: 'delta',
    playerResult: 'draw',
  }),
];

test('filterGames filters by mode, color, and dateRange cleanly', () => {
  const filters: AnalyticsFilterState = {
    mode: 'rapid',
    color: 'white',
    dateRange: 'all_time',
    opponentThreshold: 100,
  };
  const rapidWhite = filterGames(SAMPLE_GAMES, filters, NOW_MS);
  assert.deepEqual(
    rapidWhite.map((g) => g.gameId),
    ['g1', 'g4'],
  );

  const monthFiltered = filterGames(
    SAMPLE_GAMES,
    { mode: 'all', color: 'both', dateRange: 'this_month', opponentThreshold: 100 },
    NOW_MS,
  );
  assert.deepEqual(
    monthFiltered.map((g) => g.gameId),
    ['g3', 'g4', 'g5'],
  );

  const customFiltered = filterGames(
    SAMPLE_GAMES,
    {
      mode: 'all',
      color: 'both',
      dateRange: 'custom',
      customStartDate: '2026-04-10',
      customEndDate: '2026-05-06',
      opponentThreshold: 100,
    },
    NOW_MS,
  );
  assert.deepEqual(
    customFiltered.map((g) => g.gameId),
    ['g2', 'g3'],
  );
});

test('computeStreaks calculates current and longest win/loss streaks', () => {
  const games = [
    makeGame('1', { endTime: 1, playerResult: 'win' }),
    makeGame('2', { endTime: 2, playerResult: 'win' }),
    makeGame('3', { endTime: 3, playerResult: 'win' }),
    makeGame('4', { endTime: 4, playerResult: 'loss' }),
    makeGame('5', { endTime: 5, playerResult: 'loss' }),
  ];
  const s = computeStreaks(games);
  assert.equal(s.longestWinStreak, 3);
  assert.equal(s.longestLossStreak, 2);
  assert.equal(s.currentType, 'loss');
  assert.equal(s.currentCount, 2);
  assert.equal(s.currentLossStreak, 2);
  assert.equal(s.currentWinStreak, 0);

  const empty = computeStreaks([]);
  assert.equal(empty.currentType, 'none');
  assert.equal(empty.longestWinStreak, 0);
});

test('computeFilteredAnalytics separates per-mode ratings, opponent tiers, and monthly comparisons', () => {
  const res = computeFilteredAnalytics(
    SAMPLE_GAMES,
    {
      mode: 'all',
      color: 'both',
      dateRange: 'all_time',
      opponentThreshold: 100,
    },
    NOW_MS,
  );

  assert.equal(res.totalGames, 5);
  assert.equal(res.wins, 3);
  assert.equal(res.losses, 1);
  assert.equal(res.draws, 1);
  assert.equal(res.winRate, 60);

  const rapid = res.byMode.find((m) => m.mode === 'rapid')!;
  assert.equal(rapid.totalGames, 4);
  assert.equal(rapid.startingRating, 1320);
  assert.equal(rapid.currentRating, 1360);
  assert.equal(rapid.highestRating, 1360);
  assert.equal(rapid.lowestRating, 1320);
  assert.equal(rapid.netRatingChange, 40);

  const blitz = res.byMode.find((m) => m.mode === 'blitz')!;
  assert.equal(blitz.totalGames, 1);
  assert.equal(blitz.netRatingChange, null); // requires >= 2 games in mode

  // Opponent analysis
  const stronger = res.opponentAnalysis.tiers.find((t) => t.key === 'stronger')!;
  const similar = res.opponentAnalysis.tiers.find((t) => t.key === 'similar')!;
  const weaker = res.opponentAnalysis.tiers.find((t) => t.key === 'weaker')!;
  assert.equal(stronger.games, 2);
  assert.equal(stronger.wins, 2);
  assert.equal(similar.games, 2);
  assert.equal(weaker.games, 1);
  assert.equal(res.opponentAnalysis.highestRatedDefeated?.opponentUsername, 'grand_opp');
  assert.equal(res.opponentAnalysis.highestRatedDefeated?.opponentRating, 1520);

  // Monthly reports descending: May 2026 first, April 2026 second
  assert.equal(res.monthlyReports.length, 2);
  assert.equal(res.monthlyReports[0].monthKey, '2026-05');
  assert.equal(res.monthlyReports[0].gamesPlayed, 3);
  assert.equal(res.monthlyReports[0].vsPreviousMonth.gamesDelta, 1);
  assert.equal(res.monthlyReports[0].primaryRatingMode, 'rapid');

  // Empty edge case avoids NaN/division by zero
  const empty = computeFilteredAnalytics(
    [],
    { mode: 'all', color: 'both', dateRange: 'all_time', opponentThreshold: 100 },
    NOW_MS,
  );
  assert.equal(empty.totalGames, 0);
  assert.equal(empty.winRate, null);
  assert.equal(empty.averageOpponentRating, null);
  assert.equal(empty.frequency.avgPerDay, 0);
});

test('buildCachedAnalyticsSummary creates compact per-mode and streak summary', () => {
  const summary = buildCachedAnalyticsSummary('uid-1', 'LegendaryDPS', SAMPLE_GAMES, NOW_MS);
  assert.equal(summary.chessUsername, 'legendarydps');
  assert.equal(summary.totalImportedGames, 5);
  assert.equal(summary.rapidGames, 4);
  assert.equal(summary.rapidWins, 3);
  assert.equal(summary.blitzGames, 1);
  assert.equal(summary.longestWinStreak, 2);
});

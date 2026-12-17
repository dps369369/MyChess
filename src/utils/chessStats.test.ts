import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePercentage,
  computePerformanceOverview,
  extractFormatSummary,
  formatArchiveMonthLabel,
  formatCountryDisplay,
  formatLastOnline,
  formatNumber,
  validateChessUsername,
} from './chessStats';
import type { ChessComStats } from '../types/chess';

test('validateChessUsername handles valid, empty, whitespace, and invalid usernames', () => {
  assert.deepEqual(validateChessUsername('  Hikaru  '), {
    valid: true,
    normalized: 'hikaru',
  });
  assert.deepEqual(validateChessUsername('Player_One-2'), {
    valid: true,
    normalized: 'player_one-2',
  });

  const empty = validateChessUsername('   ');
  assert.equal(empty.valid, false);
  assert.ok(empty.error);

  const spaces = validateChessUsername('hikaru nakamura');
  assert.equal(spaces.valid, false);

  const tooShort = validateChessUsername('a');
  assert.equal(tooShort.valid, false);

  const badChars = validateChessUsername('user@name!');
  assert.equal(badChars.valid, false);
});

test('computePercentage handles zero totals and computes 1-decimal percentages accurately', () => {
  assert.equal(computePercentage(0, 0), null);
  assert.equal(computePercentage(5, 0), null);
  assert.equal(computePercentage(50, 100), 50);
  assert.equal(computePercentage(206, 495), 41.6);
});

test('extractFormatSummary returns Not available friendly nulls when data is missing', () => {
  const empty = extractFormatSummary('chess_daily', 'Daily', undefined);
  assert.equal(empty.currentRating, null);
  assert.equal(empty.highestRating, null);
  assert.equal(empty.totalGames, 0);
  assert.equal(empty.winRate, null);
  assert.equal(empty.hasData, false);

  const partial = extractFormatSummary('chess_rapid', 'Rapid', {
    last: { rating: 1520, date: 1700000000 },
    record: { win: 10, loss: 5, draw: 5 },
  });
  assert.equal(partial.currentRating, 1520);
  assert.equal(partial.highestRating, null);
  assert.equal(partial.totalGames, 20);
  assert.equal(partial.winRate, 50);
  assert.equal(partial.lossRate, 25);
  assert.equal(partial.drawRate, 25);
  assert.equal(partial.hasData, true);
});

test('computePerformanceOverview aggregates strictly across Rapid, Blitz, Bullet, Daily', () => {
  const stats: ChessComStats = {
    chess_rapid: {
      last: { rating: 1800, date: 1700000000 },
      best: { rating: 1850, date: 1690000000 },
      record: { win: 60, loss: 30, draw: 10 },
    },
    chess_blitz: {
      last: { rating: 1920, date: 1700000000 },
      best: { rating: 1990, date: 1695000000 },
      record: { win: 120, loss: 70, draw: 10 },
    },
    chess_bullet: {
      last: { rating: 1750, date: 1700000000 },
      record: { win: 20, loss: 25, draw: 5 },
    },
    // chess_daily intentionally omitted
    // tactics / puzzle_rush should NOT inflate game totals
    tactics: { highest: { rating: 2500, date: 1700000000 } },
  };

  const overview = computePerformanceOverview(stats);
  assert.equal(overview.totalWins, 200);
  assert.equal(overview.totalLosses, 125);
  assert.equal(overview.totalDraws, 25);
  assert.equal(overview.totalGames, 350);
  assert.equal(overview.overallWinRate, 57.1);
  assert.equal(overview.overallLossRate, 35.7);
  assert.equal(overview.overallDrawRate, 7.1);
  assert.deepEqual(overview.highestCurrentFormat, { label: 'Blitz', rating: 1920 });
  assert.deepEqual(overview.mostPlayedFormat, { label: 'Blitz', games: 200 });
  assert.equal(overview.formats.length, 4);
  assert.equal(overview.distributionChart.length, 3);
  assert.equal(overview.ratingComparisonChart[3].current, null);
});

test('formatting helpers handle valid and missing values cleanly', () => {
  assert.equal(formatCountryDisplay({ code: 'BD', name: 'Bangladesh' }), 'Bangladesh (BD)');
  assert.equal(formatCountryDisplay(null, 'https://api.chess.com/pub/country/US'), 'US');
  assert.equal(formatCountryDisplay(null, undefined), 'Not available');

  assert.equal(
    formatArchiveMonthLabel('https://api.chess.com/pub/player/hikaru/games/2026/12'),
    'Dec 2026',
  );
  assert.equal(formatArchiveMonthLabel(undefined), 'Not available');

  assert.equal(formatNumber(12345), '12,345');
  assert.equal(formatNumber(null), 'Not available');

  const nowMs = 1_700_000_000_000;
  assert.equal(formatLastOnline(1_700_000_000 - 30, nowMs), 'Just now');
  assert.equal(formatLastOnline(1_700_000_000 - 3600 * 3, nowMs), '3h ago');
  assert.equal(formatLastOnline(undefined, nowMs), 'Not available');
});

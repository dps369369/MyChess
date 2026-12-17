import test from 'node:test';
import assert from 'node:assert/strict';
import { computePercentileFromRank, findPlayerInLeaderboardPages } from './rankingSearch';
import type { LeaderboardPageResponse } from '../types/chess';

function buildMockPages(pages: Array<Array<{ username: string; score: number; rank: number }>>): (p: number) => Promise<LeaderboardPageResponse> {
  const totalPlayers = pages.reduce((acc, p) => acc + p.length, 0);
  return async (page: number) => ({
    page,
    totalPages: pages.length,
    totalPlayers,
    entries: pages[page - 1] ?? [],
  });
}

test('findPlayerInLeaderboardPages locates exact user via binary search without hardcoding total pages', async () => {
  const pages = [
    [{ username: 'p1', score: 2500, rank: 1 }, { username: 'p2', score: 2400, rank: 2 }],
    [{ username: 'p3', score: 2100, rank: 3 }, { username: 'p4', score: 1900, rank: 4 }],
    [{ username: 'p5', score: 1600, rank: 5 }, { username: 'legendarydps', score: 1352, rank: 6 }],
    [{ username: 'p7', score: 1100, rank: 7 }, { username: 'p8', score: 900, rank: 8 }],
  ];

  const res = await findPlayerInLeaderboardPages('LegendaryDPS', 1352, buildMockPages(pages));
  assert.equal(res.found, true);
  assert.equal(res.entry?.rank, 6);
  assert.equal(res.totalPages, 4);
  assert.equal(res.percentile, 25);
});

test('findPlayerInLeaderboardPages scans adjacent pages when identical ratings span page boundaries', async () => {
  const pages = [
    [{ username: 'top1', score: 2200, rank: 1 }, { username: 'top2', score: 1500, rank: 2 }],
    [{ username: 'tie1', score: 1350, rank: 3 }, { username: 'tie2', score: 1350, rank: 4 }],
    [{ username: 'tie3', score: 1350, rank: 5 }, { username: 'tie4', score: 1350, rank: 6 }],
    [{ username: 'legendarydps', score: 1350, rank: 7 }, { username: 'low1', score: 1100, rank: 8 }],
    [{ username: 'low2', score: 1000, rank: 9 }, { username: 'low3', score: 900, rank: 10 }],
  ];

  const res = await findPlayerInLeaderboardPages('legendarydps', 1350, buildMockPages(pages));
  assert.equal(res.found, true);
  assert.equal(res.entry?.rank, 7);
  assert.equal(computePercentileFromRank(7, 10), 30);
});

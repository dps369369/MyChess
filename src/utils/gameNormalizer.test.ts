import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRatingHistorySeries,
  deriveStableGameId,
  extractArchiveKey,
  extractOpeningNameFromEcoUrl,
  mapChessComResult,
  normalizeChessComGame,
  selectArchivesForSync,
} from './gameNormalizer';
import type { ChessComRawGame } from '../types/chess';

test('deriveStableGameId prefers uuid and falls back deterministically to game URL', () => {
  assert.equal(
    deriveStableGameId({ uuid: '46117726-c816-11ef-aa66-6dda8e01000f' }),
    '46117726-c816-11ef-aa66-6dda8e01000f',
  );
  assert.equal(
    deriveStableGameId({ url: 'https://www.chess.com/game/live/121844508098' }),
    'chesscom_live_121844508098',
  );
});

test('mapChessComResult maps wins, draws, and losses accurately', () => {
  assert.equal(mapChessComResult('win'), 'win');
  assert.equal(mapChessComResult('agreed'), 'draw');
  assert.equal(mapChessComResult('stalemate'), 'draw');
  assert.equal(mapChessComResult('repetition'), 'draw');
  assert.equal(mapChessComResult('checkmated'), 'loss');
  assert.equal(mapChessComResult('timeout'), 'loss');
});

test('normalizeChessComGame normalizes LegendaryDPS black side and PGN cleanly', () => {
  const raw: ChessComRawGame = {
    url: 'https://www.chess.com/game/live/121844508098',
    uuid: '46117726-c816-11ef-aa66-6dda8e01000f',
    time_class: 'rapid',
    time_control: '600',
    rated: true,
    rules: 'chess',
    end_time: 1735719359,
    eco: 'https://www.chess.com/openings/Alekhines-Defense',
    pgn: '[Event "Live Chess"]\n1. e4 d5',
    white: { username: 'Demon1YT', rating: 591, result: 'win' },
    black: { username: 'LegendaryDPS', rating: 563, result: 'checkmated' },
  };

  const normalized = normalizeChessComGame(raw, 'legendarydps', '2025/01', 'user123');
  assert.ok(normalized);
  assert.equal(normalized.gameId, '46117726-c816-11ef-aa66-6dda8e01000f');
  assert.equal(normalized.playerColor, 'black');
  assert.equal(normalized.playerRating, 563);
  assert.equal(normalized.opponentUsername, 'Demon1YT');
  assert.equal(normalized.opponentRating, 591);
  assert.equal(normalized.playerResult, 'loss');
  assert.equal(normalized.timeClass, 'rapid');
  assert.equal(normalized.archiveMonth, '2025/01');
});

test('selectArchivesForSync skips completed past months and retains current month', () => {
  const urls = [
    'https://api.chess.com/pub/player/legendarydps/games/2025/01',
    'https://api.chess.com/pub/player/legendarydps/games/2025/02',
    'https://api.chess.com/pub/player/legendarydps/games/2026/12',
  ];
  const selected = selectArchivesForSync(urls, ['2025/01', '2026/12'], '2026/12');
  assert.deepEqual(
    selected.map((s) => s.key),
    ['2026/12', '2025/02'],
  );
  assert.equal(extractArchiveKey(urls[0]), '2025/01');
});

test('buildRatingHistorySeries builds chronological points from real imported games', () => {
  const rawBase: ChessComRawGame = {
    url: 'https://www.chess.com/game/live/1',
    uuid: 'g1',
    time_class: 'rapid',
    rated: true,
    end_time: 1735719359,
    white: { username: 'LegendaryDPS', rating: 600, result: 'win' },
    black: { username: 'Opp1', rating: 590, result: 'resigned' },
  };
  const g1 = normalizeChessComGame(rawBase, 'legendarydps', '2025/01', 'u1')!;
  const g2 = normalizeChessComGame(
    {
      ...rawBase,
      url: 'https://www.chess.com/game/live/2',
      uuid: 'g2',
      end_time: 1735805759,
      white: { username: 'LegendaryDPS', rating: 615, result: 'win' },
    },
    'legendarydps',
    '2025/01',
    'u1',
  )!;

  const series = buildRatingHistorySeries([g2, g1], []);
  assert.equal(series.length, 2);
  assert.equal(series[0].rapid, 600);
  assert.equal(series[1].rapid, 615);
  assert.equal(
    extractOpeningNameFromEcoUrl('https://www.chess.com/openings/Alekhines-Defense-Maroczy'),
    'Alekhines Defense Maroczy',
  );
});

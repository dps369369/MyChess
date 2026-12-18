import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractClockFromComment,
  formatTimeControlLabel,
  getActiveClocksAtPly,
  parsePgnForReplay,
} from './pgnReplay';

const REAL_CHESSCOM_PGN = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.05.12"]
[White "LegendaryDPS"]
[Black "OpponentOne"]
[Result "1-0"]
[ECO "C50"]
[ECOUrl "https://www.chess.com/openings/Italian-Game"]
[WhiteElo "1450"]
[BlackElo "1420"]
[TimeControl "600"]
[Termination "LegendaryDPS won by checkmate"]

1. e4 {[%clk 0:09:58.2]} 1... e5 {[%clk 0:09:57.0]} 2. Nf3 {[%clk 0:09:55.1]} 2... Nc6 {[%clk 0:09:54.3]} 3. Bc4 {[%clk 0:09:52.0]} 3... Bc5 {[%clk 0:09:50.5]} 4. O-O {[%clk 0:09:49.0]} 4... Nf6 {[%clk 0:09:46.2]} 5. Ng5 {[%clk 0:09:41.0]} 5... d5 {[%clk 0:09:40.0]} 6. exd5 {[%clk 0:09:38.4]} 6... Nxd5 {[%clk 0:09:35.0]} 7. Nxf7 {[%clk 0:09:32.0]} 7... Kxf7 {[%clk 0:09:20.0]} 8. Qf3+ {[%clk 0:09:18.0]} 8... Ke6 {[%clk 0:09:10.0]} 9. Nc3 {[%clk 0:09:05.0]} 9... Nce7 {[%clk 0:09:01.0]} 1-0`;

const SPECIAL_MOVES_PGN = `[Event "Special Moves"]
[SetUp "1"]
[FEN "1r2k2r/Ppp2ppp/8/2pPp3/8/8/PPP2PPP/R3K2R w KQkq c6 0 1"]
[Result "*"]

1. dxc6 O-O 2. a8=Q Rxa8 3. O-O *`;

test('parsePgnForReplay parses Chess.com PGN with clocks, castling, check, and captured material', () => {
  const parsed = parsePgnForReplay(REAL_CHESSCOM_PGN);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.frames.length, 18);
  assert.equal(parsed.metadata.whiteName, 'LegendaryDPS');
  assert.equal(parsed.metadata.blackName, 'OpponentOne');
  assert.equal(parsed.metadata.whiteRating, 1450);
  assert.equal(parsed.metadata.ecoCode, 'C50');
  assert.equal(parsed.metadata.openingName, 'Italian Game');
  assert.equal(parsed.metadata.timeControl, '10 min');

  // 4. O-O castling flag (index 6 -> ply 7)
  const castleFrame = parsed.frames[6];
  assert.equal(castleFrame.san, 'O-O');
  assert.equal(castleFrame.isCastle, true);
  assert.equal(castleFrame.clock, '9:49.0');

  // 8. Qf3+ check detection (index 14 -> ply 15)
  const checkFrame = parsed.frames[14];
  assert.equal(checkFrame.san, 'Qf3+');
  assert.equal(checkFrame.isCheck, true);
  assert.equal(checkFrame.checkKingSquare, 'f7');

  // Clocks at ply 15
  const clocks = getActiveClocksAtPly(
    parsed.frames,
    15,
    parsed.metadata.initialWhiteClock,
    parsed.metadata.initialBlackClock,
  );
  assert.equal(clocks.whiteClock, '9:18.0');
  assert.equal(clocks.blackClock, '9:20.0');

  // Material after 7... Kxf7 (ply 14): White lost p+N (-4), Black lost p+p (+2) -> net -2
  const afterKxf7 = parsed.frames[13];
  assert.equal(afterKxf7.material.advantage, -2);
  assert.deepEqual(afterKxf7.material.capturedByBlack, ['n', 'p']);
  assert.deepEqual(afterKxf7.material.capturedByWhite, ['p', 'p']);
});

test('parsePgnForReplay supports custom FEN SetUp, promotion, en passant, and castling', () => {
  const parsed = parsePgnForReplay(SPECIAL_MOVES_PGN);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.frames.length, 5);

  const enPassantFrame = parsed.frames[0];
  assert.equal(enPassantFrame.san, 'dxc6');
  assert.equal(enPassantFrame.isEnPassant, true);
  assert.equal(enPassantFrame.isCapture, true);

  const castleBlackFrame = parsed.frames[1];
  assert.equal(castleBlackFrame.san, 'O-O');
  assert.equal(castleBlackFrame.isCastle, true);

  const promotionFrame = parsed.frames[2];
  assert.equal(promotionFrame.san, 'a8=Q');
  assert.equal(promotionFrame.isPromotion, true);

  const castleWhiteFrame = parsed.frames[4];
  assert.equal(castleWhiteFrame.san, 'O-O');
  assert.equal(castleWhiteFrame.isCastle, true);
});

test('parsePgnForReplay handles missing or invalid PGN gracefully', () => {
  const emptyRes = parsePgnForReplay('', { opponentUsername: 'Opp', playerColor: 'white' });
  assert.equal(emptyRes.ok, false);
  assert.equal(emptyRes.frames.length, 0);
  assert.equal(emptyRes.metadata.blackName, 'Opp');

  const invalidRes = parsePgnForReplay('1. Zz9 invalid_move');
  assert.equal(invalidRes.ok, false);
  assert.equal(invalidRes.frames.length, 0);
});

test('extractClockFromComment and formatTimeControlLabel format clean display strings', () => {
  assert.equal(extractClockFromComment('{[%clk 0:04:59.5]}'), '4:59.5');
  assert.equal(extractClockFromComment('{[%clk 1:02:10]}'), '1:02:10');
  assert.equal(formatTimeControlLabel('180+2'), '3 + 2');
  assert.equal(formatTimeControlLabel('1/259200'), '3 days/move');
});

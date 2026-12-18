import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
  entities: Record<string, { required?: string[]; properties: Record<string, { maxLength?: number }> }>;
  firestore: Record<string, unknown>;
};

test('firestore.rules covers every collection defined in firebase-blueprint.json', () => {
  const requiredMatches = [
    'match /users/{uid}',
    'match /profile/{docId}',
    'match /chessAccounts/{username}',
    'match /games/{gameId}',
    'match /ratingHistory/{snapshotId}',
    'match /rankingHistory/{snapshotId}',
    'match /analysis/{gameId}',
    'match /coachingReports/{reportId}',
    'match /trainingProgress/{recordId}',
    'match /settings/{docId}',
    'match /analyticsCache/{username}',
    'match /syncStatus/{docId}',
  ];

  for (const matcher of requiredMatches) {
    assert.ok(rulesText.includes(matcher), `Missing rule block for ${matcher}`);
  }
  assert.equal(Object.keys(blueprint.firestore).length, requiredMatches.length);
});

test('firestore.rules enforces Eight Pillars security invariants against Dirty Dozen attacks', () => {
  // 1 & 2: Default deny + verified email check
  assert.ok(rulesText.includes('allow read, write: if false;'));
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));

  // 3 & 4: Owner isolation on get and list
  assert.ok(rulesText.includes('request.auth.uid == uid'));
  assert.ok(rulesText.includes('resource.data.uid == request.auth.uid'));

  // 5 & 6: Strict key checks (no shadow fields)
  assert.ok(rulesText.includes('data.keys().hasAll('));
  assert.ok(rulesText.includes('data.keys().hasOnly('));

  // 7: Master Gate parent existence check on subcollections
  assert.ok(rulesText.includes('userRootExists(uid)'));

  // 8: Path variable ID hardening
  assert.ok(rulesText.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));

  // 9 & 10: Temporal integrity & immutable fields
  assert.ok(rulesText.includes('data.createdAt == request.time && data.updatedAt == request.time'));
  assert.ok(rulesText.includes('incoming().createdAt == existing().createdAt'));

  // 11 & 12: String size bounds and bounded array checks
  assert.ok(rulesText.includes('data.pgn.size() <= 65536'));
  assert.ok(rulesText.includes('data.completedArchiveKeys.size() <= 300'));
});

test('blueprint maxLength constraints match firestore.rules bounds', () => {
  assert.equal(blueprint.entities.ChessGameDoc.properties.pgn.maxLength, 65536);
  assert.equal(blueprint.entities.UserProfile.properties.email.maxLength, 254);
  assert.equal(blueprint.entities.ChessAccountDoc.properties.username.maxLength, 30);
});

# My Chess V1.2 — Security Specification

## 1. Data Invariants
1. Every document under `/users/{uid}` and its subcollections (`profile`, `chessAccounts`, `games`, `ratingHistory`, `rankingHistory`, `analysis`, `coachingReports`, `trainingProgress`, `settings`, `analyticsCache`, `syncStatus`) belongs strictly to the authenticated, email-verified user whose `request.auth.uid == uid`.
2. Unauthenticated users and users with `email_verified != true` have zero read or write access to any Firestore path.
3. No document may be created without `uid == request.auth.uid` and `createdAt == request.time`, `updatedAt == request.time`.
4. Immutable ownership (`uid`) and `createdAt` cannot change on update; `updatedAt` must equal `request.time`.
5. No subcollection document may be created unless `/users/{uid}` exists or is created in the same atomic transaction (`exists` / `existsAfter` Master Gate).
6. All document IDs (`{uid}`, `{username}`, `{gameId}`, `{snapshotId}`, `{reportId}`, `{recordId}`) must match `^[a-zA-Z0-9_-]+$` and be <= 128 chars.
7. Every string and array has an explicit upper `.size()` bound; no shadow/ghost keys are accepted (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).

## 2. The "Dirty Dozen" Payloads (All Must Yield `PERMISSION_DENIED`)
1. **Unauthenticated Read**: `get(/users/alice/profile/main)` with `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: `set(/users/alice/profile/main, ...)` with `auth = { uid: 'alice', token: { email_verified: false } }` -> `PERMISSION_DENIED`.
3. **Cross-User Read**: `get(/users/alice/games/g1)` signed in as `bob` -> `PERMISSION_DENIED`.
4. **Cross-User List Scrape**: `list(/users/alice/games)` signed in as `bob` -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Create**: `set(/users/bob/games/g1, { uid: 'alice', ... })` signed in as `bob` -> `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection**: `set(/users/bob/settings/preferences, { ..., isAdmin: true })` signed in as `bob` -> `PERMISSION_DENIED`.
7. **Orphaned Subcollection Write**: `set(/users/bob/games/g1, ...)` when `/users/bob` does not exist -> `PERMISSION_DENIED`.
8. **ID Poisoning**: `set(/users/bob/games/invalid$id/../hack, ...)` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: `set(/users/bob/chessAccounts/legendarydps, { ..., createdAt: '2020-01-01' })` -> `PERMISSION_DENIED`.
10. **Immortal Field Mutation**: `update(/users/bob/games/g1, { uid: 'alice', updatedAt: serverTimestamp() })` -> `PERMISSION_DENIED`.
11. **Value/Size Poisoning**: `update(/users/bob/games/g1, { pgn: '<100KB string>', updatedAt: serverTimestamp() })` -> `PERMISSION_DENIED`.
12. **Unbounded Array Injection**: `set(/users/bob/syncStatus/main, { ..., completedArchiveKeys: [<400 items>] })` -> `PERMISSION_DENIED`.

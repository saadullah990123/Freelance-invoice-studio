# ClearLedger Security Specification (Firestore Rules)

## 1. Data Invariants
1. **Strict Workspace Isolation**: Every document in `users/{userId}` and its subcollections (`clients`, `projects`, `timeLogs`, `invoices`, `monthlyEarnings`) MUST have `ownerUid == userId` and is readable/writable ONLY by `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. **No Shadow Fields**: Every document creation MUST pass `keys().hasAll(...)` and `keys().hasOnly(...)`, and every update MUST use explicit action-scoped `affectedKeys().hasOnly(...)`.
3. **Immutable Identity & Creation Timestamps**: `ownerUid` and `createdAt` can never change after creation; `createdAt` and `updatedAt` MUST equal `request.time`.
4. **Relational Integrity**: A `timeLog` cannot be created unless its referenced `projectId` exists under `users/{userId}/projects/{projectId}`.
5. **Terminal State Lock**: An invoice whose `existing().status == 'cancelled'` cannot be modified further.
6. **Bounded Arrays & Strings**: `invoice.items` is capped at `<= 50` entries (`items[0] is map`), and every string is size-bounded matching `firebase-blueprint.json`.

## 2. Adversarial Test Matrix ("Dirty Dozen" Payloads)
1. **Cross-User Profile Read**: Authenticated User B attempts `get /users/userA` -> `PERMISSION_DENIED`.
2. **Cross-User Invoice List**: Authenticated User B attempts `list /users/userA/invoices` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `create /users/uid/clients/c1` -> `PERMISSION_DENIED`.
4. **Owner Spoofing**: User A attempts `create /users/userA/invoices/inv1` with `ownerUid: "userB"` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: User A attempts `create /users/userA/clients/c1` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: User A sends `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
7. **Owner Mutation on Update**: User A attempts `update` changing `ownerUid` -> `PERMISSION_DENIED`.
8. **Orphaned Time Log**: User A attempts `create /users/userA/timeLogs/log1` referencing a non-existent `projectId: "missing-proj"` -> `PERMISSION_DENIED`.
9. **Terminal Cancelled Invoice Edit**: User A attempts `update` on an invoice where `existing().status == 'cancelled'` -> `PERMISSION_DENIED`.
10. **Unbounded Line Items Array**: User A attempts `create /users/userA/invoices/inv2` with 51 items -> `PERMISSION_DENIED`.
11. **ID Poisoning**: User A attempts `create /users/userA/clients/../../admin` or 200-char invalid ID -> `PERMISSION_DENIED`.
12. **Blanket Collection Read**: Any user attempts `list /users` -> `PERMISSION_DENIED`.

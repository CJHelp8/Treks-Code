# Security Specification — Treks Code

## 1. Data Invariants
1. Every `UserProfile` at `/users/{userId}` (containing private PII `email`) can only be read (`get`), created, or updated by the verified authenticated user whose `request.auth.uid == userId` (`allow list: if false`).
2. Every `CodeSnippet` at `/users/{userId}/snippets/{snippetId}` belongs strictly to `{userId}` (`ownerId == userId == request.auth.uid`), requires parent `/users/{userId}` existence, enforces `isLocked` write protection, and locks `allow list` to `existing().ownerId == request.auth.uid`.
3. Every `LiveSession` at `/liveSessions/{sessionId}` stores no PII (`ownerName` display alias only), allows `list` strictly to `existing().ownerId == request.auth.uid`, allows `create` and `delete` strictly to the verified `ownerId == request.auth.uid`, and enforces tiered updates: only the owner can alter `isActive` or permission flags (`canViewCode`, `canEditCode`, `canVisualEdit`, `canViewConsole`, `canExport`, `requireSignInToView`), while verified collaborators can update code/title/tabs only when `isActive == true` and editing is permitted (`canEditCode == true` for all code fields, or `html`/`css` only when `canVisualEdit == true`).
4. Every `LiveParticipant` at `/liveSessions/{sessionId}/participants/{participantId}` inherits access from parent `/liveSessions/{sessionId}` (`get()`/`exists()`), restricts writes to verified `participantId == request.auth.uid`, and prevents role spoofing (`owner` only if parent `ownerId == request.auth.uid`, `editor` only if parent allows editing).
5. Every `UserCredits` document at `/users/{userId}/credits/balance` belongs strictly to `{userId}` (`ownerId == userId == request.auth.uid`), enforces `creditsLimit == 500`, `creditsRemaining == 500 - creditsUsed`, requires parent `/users/{userId}` existence, allows only monotonic credit consumption (`incoming().creditsUsed > existing().creditsUsed`, `existing().creditsRemaining > 0`), and forbids deletion or listing.
6. All `create` timestamps must equal `request.time`, all `update` timestamps must equal `request.time` with `createdAt`/`joinedAt` immutable, all string/array fields enforce explicit `.size()` bounds, and all IDs match `^[a-zA-Z0-9_-]+$`.

## 2. Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Cross-user PII leak**: `GET /users/userB` or `LIST /users` as `userA`.
2. **Unverified email write**: `CREATE /liveSessions/live-1` with `auth.token.email_verified = false`.
3. **Live session scraping**: `LIST /liveSessions` by a non-owner user.
4. **Collaborator privilege escalation**: `UPDATE /liveSessions/live-1` by a guest changing `canEditCode` to `true` or `ownerId` to their own UID.
5. **Editing paused session**: `UPDATE /liveSessions/live-1` by a guest when `isActive == false`.
6. **Editing read-only session**: `UPDATE /liveSessions/live-1` by a guest when `canEditCode == false` and `canVisualEdit == false`.
7. **JS injection in visual-only permission**: `UPDATE /liveSessions/live-1` modifying `js`/`ts`/`react` when `canVisualEdit == true` and `canEditCode == false`.
8. **Participant role spoofing**: `CREATE /liveSessions/live-1/participants/guestUid` with `role: 'owner'` or `role: 'editor'` in a view-only session.
9. **Participant impersonation**: `UPDATE /liveSessions/live-1/participants/otherUid` by `guestUid`.
10. **Shadow / Ghost field injection**: `CREATE /liveSessions/live-1` with `{ ..., isAdmin: true }`.
11. **Timestamp forgery**: `UPDATE /liveSessions/live-1` with `updatedAt` in the past or altered `createdAt`.
12. **Payload exhaustion**: `UPDATE /liveSessions/live-1` with `html.size() > 200000` or invalid `sessionId` > 128 chars.
13. **Credit limit tampering / refund**: `UPDATE /users/userA/credits/balance` increasing `creditsRemaining`, decreasing `creditsUsed`, setting `creditsLimit: 9999`, or creating `/users/userA/credits/extra`.

# Security Specification — Treks

## 1. Data Invariants
1. Every `UserProfile` at `/users/{userId}` (containing private PII `email`) can only be read, created, or updated by the verified authenticated user whose `request.auth.uid == userId`.
2. Every `PublicProfile` at `/publicProfiles/{userId}` contains strictly non-PII fields (`uid`, `accountCode`, `displayName`, `photoURL`, timestamps) and allows only owner writes and exact-ID `get` (never `list`).
3. Every `AccountCodeLookup` at `/accountCodes/{accountCode}` maps an immutable short account ID to `uid` for exact-ID friend lookup (`allow list: if false`).
4. Every `CodeSnippet` at `/users/{userId}/snippets/{snippetId}` belongs strictly to `{userId}` (`ownerId == userId == request.auth.uid`) and requires parent `/users/{userId}` existence.
5. Every `Friendship` at `/friendships/{friendshipId}` uses canonical deterministic ID `{minUid}_{maxUid}`, allows `get`/`list`/`delete` strictly to `userA` or `userB`, allows `create` only with `status == 'pending'` and `requesterId == request.auth.uid` when both `publicProfiles` exist, and permits state transition `pending -> accepted` strictly by `recipientId`.
6. Every `ChatMessage` at `/friendships/{friendshipId}/messages/{messageId}` can only be created by a verified participant of an `accepted` friendship with `senderId == request.auth.uid` and immutable `createdAt == request.time`, and queried strictly with `senderId` or `recipientId` matching `request.auth.uid` (no `get()`/`exists()` inside `allow list`).
7. Every `SharedCodePost` at `/sharedCodes/{postId}` and `SharedFeedEntry` at `/sharedFeedEntries/{entryId}` is authored strictly by `ownerId == request.auth.uid`, delivered only to accepted friends (`areFriends()`), and queried without `get()`/`exists()` in `allow list`.
8. Every `SnippetVersion` at `/users/{userId}/snippetHistory/{versionId}` belongs strictly to `{userId}` (`ownerId == userId == request.auth.uid`), requires parent `/users/{userId}` existence, and is immutable (`allow update: if false`).
9. All `create` timestamps must equal `request.time`, all `update` timestamps must equal `request.time` with `createdAt` immutable, all string/array fields enforce explicit `.size()` bounds, and all IDs match `^[a-zA-Z0-9_-]+$`.

## 2. "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read**: `GET /publicProfiles/userA` or `LIST /friendships` with `auth = null`.
2. **Unverified email write**: `CREATE /friendships/u1_u2` with `auth.token.email_verified = false`.
3. **Cross-user PII leak**: `GET /users/userB` or `LIST /users` as `userA`.
4. **Account code scraping**: `LIST /accountCodes` or `LIST /publicProfiles` as `userA`.
5. **Self-accept friend request**: `UPDATE /friendships/userA_userB` changing `status` to `'accepted'` as `requesterId`.
6. **Revert accepted friendship**: `UPDATE /friendships/userA_userB` changing `status` from `'accepted'` back to `'pending'`.
7. **Non-friend chat injection**: `CREATE /friendships/userA_userB/messages/m1` when `status == 'pending'` or by `userC`.
8. **Sender spoofing in chat**: `CREATE /friendships/userA_userB/messages/m1` with `senderId = "userB"` while authenticated as `userA`.
9. **Unauthorized feed delivery**: `CREATE /sharedFeedEntries/p1_userC` where `areFriends(userA, userC)` is false.
10. **Shadow / Ghost field injection**: `CREATE /publicProfiles/userA` with `{ ..., isAdmin: true }` or `email: "a@b.com"`.
11. **Timestamp forgery**: `CREATE /friendships/userA_userB/messages/m1` with `createdAt` in the past.
12. **Payload exhaustion**: `CREATE /friendships/userA_userB/messages/m1` with `text.size() > 2000` or `sharedCodeHtml.size() > 200000`.

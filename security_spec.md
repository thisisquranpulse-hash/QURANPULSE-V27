# QuranPulse Firestore Security Specification (Phase 0)

## Data Invariants
1. **Strict Ownership & PII Isolation**: Every document in `/users/{userId}` and its subcollections (`journal`, `children`, `prayerLogs`) is readable and writable ONLY by the verified owner (`request.auth.uid == userId` and `request.auth.token.email_verified == true`). Blanket `isSignedIn()` reads or lists are strictly forbidden.
2. **Master Gate Relational Integrity**: Subcollection documents under `/users/{userId}/journal/{entryId}`, `/users/{userId}/children/{childId}`, and `/users/{userId}/prayerLogs/{dateKey}` cannot be created or updated unless the parent `/users/{userId}` document exists.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` are immutable after document creation. `createdAt == request.time` on create; `updatedAt == request.time` on both create and update.
4. **Strict Payload Boundaries**: Every string and array is bounded by explicit `.size()` checks synchronized verbatim with `firebase-blueprint.json`, and arrays validate element types (`list.size() == 0 || list[0] is ...`).

## The Dirty Dozen Attack Payloads (All MUST Return PERMISSION_DENIED)
1. **Cross-User Read (`GET /users/victimUid`)**: Authenticated as `attackerUid`, attempts to read another user's profile.
2. **Shadow Field Injection (`CREATE /users/uid`)**: Includes an undeclared ghost field `{ isAdmin: true }`.
3. **Unverified Email Write (`CREATE /users/uid`)**: Authenticated token with `email_verified: false`.
4. **Identity Spoofing (`CREATE /users/uid`)**: Sets `ownerId: "otherUid"` while authenticated as `uid`.
5. **Immutable Field Tampering (`UPDATE /users/uid`)**: Attempts to modify `ownerId` or `createdAt`.
6. **Client Timestamp Forgery (`CREATE /users/uid`)**: Sends a backdated client `createdAt` instead of `request.time`.
7. **ID Poisoning (`CREATE /users/uid/journal/<200-char-id>`)**: Document ID fails `isValidId()`.
8. **Orphaned Subcollection Write (`CREATE /users/uid/journal/j1`)**: Attempts to write a journal entry when parent `/users/uid` does not exist.
9. **String Overflow (`CREATE /users/uid/journal/j1`)**: Sends a `note` exceeding `2000` characters.
10. **Array Overflow / Type Poisoning (`UPDATE /users/uid`)**: Sends `khatamPages` with `> 604` entries or a string as `khatamPages[0]`.
11. **Invalid Enum Value (`UPDATE /users/uid`)**: Sets `appTheme: "hacker-theme"`.
12. **Date Key Mismatch (`CREATE /users/uid/prayerLogs/2026-12-26`)**: Sets `dateKey: "1999-01-01"` mismatching the path variable.

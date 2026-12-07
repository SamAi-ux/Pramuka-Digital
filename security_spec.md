# Security Specification — Pramuka Digital Firestore Rules

## 1. Data Invariants
1. Global default-deny: any path not explicitly matched is rejected.
2. Users can only read and write their own `users/{userId}` document (`request.auth.uid == userId`), unless the caller is a verified admin (`arifwir6@gmail.com` or `admins/{uid}`).
3. `special_groups/{groupId}` can only be created, updated, listed, or deleted by its verified `ownerUid` or admin, and read by verified group members (`members/{uid}`).
4. `special_passes/{passHash}` can NEVER be listed (`allow list: if false`). Single-doc `get` requires knowing the exact 64-char SHA-256 digest of `normalizeSpecialName(namaPramukaKhusus) + "::" + pinAkses`. Writes require verified auth and ownership (`ownerUid == request.auth.uid` or admin) plus `existsAfter` of the parent `special_groups/{groupId}`.
5. `special_groups/{groupId}/members/{memberId}` requires proving possession of a valid `passHash` whose `special_passes` doc points to `groupId`.
6. `special_groups/{groupId}/messages/{messageId}` strictly restricts reads/writes to verified group members, the group owner, or admin, with server-enforced `createdAt == request.time` and `senderUid == request.auth.uid`.

## 2. Adversarial "Dirty Dozen" Payloads Blocked by Rules
1. Unauthenticated `list` on `/special_passes` -> DENIED (`allow list: if false`).
2. Unauthenticated `list` on `/users` or `/special_groups` -> DENIED (`isSignedIn()` required).
3. Unverified email (`email_verified: false`) spoofing admin email -> DENIED (`isEmailVerified()` required).
4. Shadow field injection (`{ isAdmin: true }`) on `/users/{uid}` or `/special_groups/{id}` -> DENIED (`hasOnly` enforced).
5. Owner spoofing (`ownerUid: 'other_uid'`) during group or pass creation -> DENIED (`ownerUid == request.auth.uid`).
6. Cross-owner `ownerUid` hijack during group update -> DENIED (`incoming().ownerUid == existing().ownerUid`).
7. Forged `createdAt` or `updatedAt` client timestamp -> DENIED (`== request.time` required).
8. Oversized string/ID poisoning (1MB ID or >2000 char announcement) -> DENIED (`isValidId` + `.size()` checks).
9. Unbounded array flooding (`materi.size() > 100`) -> DENIED (`.size() <= 100`).
10. Joining `/special_groups/{groupId}/members/{uid}` with a `passHash` belonging to a different group -> DENIED (`get(.../special_passes/$(incoming().passHash)).data.groupId == groupId`).
11. Reading another user's `/users/{otherUid}` PII document -> DENIED (`isOwner(userId)`).
12. Modifying message text or `senderUid` as a regular member -> DENIED (`affectedKeys().hasOnly(['starred', 'downloaded', 'status'])`).

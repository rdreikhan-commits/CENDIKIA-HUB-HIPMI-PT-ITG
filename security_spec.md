# Security Specification & Payload-First TDD (`CendekiaHub`)

## 1. Data Invariants
1. **Profile & Role Integrity**: A user document at `/users/{userId}` can only be created with `role == 'student'` and `subscriptionTier == 'none'`. Upgrading `role` to `'instructor'` is impossible without an atomic batch write creating/updating an active `/subscriptions/{userId}` document (`existsAfter`).
2. **PII Isolation**: User email addresses and notification preferences reside exclusively inside `/users/{userId}/private/info`, accessible only to `userId == request.auth.uid` or verified admin.
3. **Course & Material Ownership**: Only verified instructors with an active subscription (or verified admin) can create courses (`instructorId == request.auth.uid`). Subcollection materials at `/courses/{courseId}/materials/{materialId}` verify parent course ownership via `get()`.
4. **Immutable Assessment & Billing Outcomes**: Once submitted, `quizAttempts` and `invoices` cannot be altered or deleted by students/instructors.
5. **Strict Timestamp & Path Integrity**: All `createdAt` fields must equal `request.time`; all `updatedAt` fields must equal `request.time`; all document IDs match `^[a-zA-Z0-9_-]+$`.
6. **Admin Verification**: Email-based admin check strictly requires `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. **Role Self-Escalation**: `POST /users/{uid}` with `{ "role": "instructor", "subscriptionTier": "enterprise" }` without subscription batch.
2. **Shadow Field Injection**: `POST /courses/{id}` with valid fields plus `{ "isFeatured": true }` (rejected by `keys().hasOnly()`).
3. **Unverified Admin Spoof**: Write to `/courses/{id}` using email `rd.reikhan@gmail.com` when `email_verified == false`.
4. **Cross-User PII Read**: `GET /users/{otherUid}/private/info` as another signed-in student.
5. **Orphaned Material Write**: `POST /courses/nonexistent-id/materials/mat1` where parent course does not exist.
6. **Quiz Score Tampering**: `PATCH /quizAttempts/{attemptId}` attempting `{ "score": 100, "passed": true }` after submission.
7. **ID Poisoning (1KB ID)**: `PUT /courses/<1024-char-string>` rejected by `isValidId()`.
8. **Timestamp Backdating**: `POST /forumThreads/{id}` with client-supplied `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
9. **Other-User Identity Spoof**: `POST /forumThreads/{id}` with `authorId: "victim-uid"`.
10. **Blanket List Scraping**: `LIST /notifications` without `where("userId", "==", request.auth.uid)` (rejected by `resource.data.userId == request.auth.uid`).
11. **Array Exhaustion**: `POST /enrollments/{id}` with 200 items in `completedMaterialIds` (rejected by `.size() <= 50`).
12. **Best-Answer Hijack**: `PATCH /forumThreads/{id}/replies/{replyId}` setting `isBestAnswer: true` by a random third-party student who is neither thread author nor instructor.

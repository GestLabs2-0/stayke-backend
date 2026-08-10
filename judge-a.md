# Judge A — Adversarial Code Review

## File: tests/unit/users/apis/users.stayke.service.test.ts

---

### Finding 1

- **Severity:** CRITICAL
- **File:** tests/unit/users/apis/users.stayke.service.test.ts (entire file)
- **Description:** This file is an exact duplicate combination of three existing test files: `users.stayke.createUser.test.ts`, `users.stayke.getUsers.test.ts`, and `users.stayke.editUser.test.ts`. The Vitest config (`create-vitest-test-config.ts`) uses `include: ["tests/unit/**/*.test.ts"]`, which matches ALL four files. Every test in this combined file runs alongside identical tests in the individual files, causing **double execution** of every test case. This inflates CI runtime, produces misleading pass counts, and creates a maintenance hazard — a fix or addition applied to one copy will silently drift from the other.
- **Suggested fix:** Remove this file and keep only the three individually-scoped test files, OR remove the three individual files and keep only this combined file. Do not keep both.

---

### Finding 2

- **Severity:** WARNING (real)
- **File:** tests/unit/users/apis/users.stayke.service.test.ts (lines 110–113, `editUser` "should throw if email already exists")
- **Description:** The mock for the email conflict scenario returns `existingUser` (which has `email: 'viejo@email.com'`) for the query `where: { email: 'jhondoe@gmail.com' }`. The mock disregards the query criteria entirely. While the test validates that the service throws when ANY result comes back from the email `findOne`, it **never verifies which query criteria were used**. A refactor that swaps the owner and email lookup order, or queries the wrong field, would still pass this test as long as the call count and exception message match. This is a systemic fragility: the `findOne` mock is a black box that always returns the stubbed value regardless of input.
- **Suggested fix:** Add assertions on the `where` clause of each `findOne` call (e.g., `expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { email: 'jhondoe@gmail.com' } })`), or use a library that matches on call arguments (vitest-mock-extended supports `mockRepository.findOne.calls`), or at minimum split the mocks so the second `findOne` returns a result only when called with the expected email criterion.

---

### Finding 3

- **Severity:** WARNING (real)
- **File:** tests/unit/users/apis/users.stayke.service.test.ts (lines 67–70, `createNewUser` — all three tests)
- **Description:** Tests assert call counts on `mockRepository.create` and `mockRepository.save` but never verify the **arguments** passed to them. The `create` call in the service receives `data as unknown as DeepPartial<User_stayke>`. The test mocks `create` to return a stubbed value regardless of input. If the service were to pass corrupted, partial, or wrong fields (e.g., accidentally passing `owner` when it should pass `identity`), the test would still pass because it only checks `calls.length === 1`. The same applies to `save`.
- **Suggested fix:** Verify the data argument at least for the `create` call: `expect(mockRepository.create).toHaveBeenCalledWith(expect.objectContaining({ owner: 'TestOwnerPubkey1' }))` or similar.

---

### Finding 4

- **Severity:** WARNING (real)
- **File:** tests/unit/users/apis/users.stayke.service.test.ts (lines 56–59, `existingUser`)
- **Description:** The `existingUser` mock object is incomplete — it defines only `owner`, `identity`, `name`, and `email`. It is missing required entity fields: `reputation`, `deposited`, `is_verified`, `listings`, `active_stay`, `lastName`, `dateOfBirth`, `lending`, `staked`. The object is cast via `as unknown as User_stayke`, bypassing compile-time checks. At runtime, the service calls `Object.assign(findUser, data)` and then `save(newData)`. Because `save` is mocked, undefined fields never surface, but any real ORM interaction would fail on NOT NULL constraints or produce unexpected mutations. The test offers zero protection against regressions in field handling.
- **Suggested fix:** Use a fully-populated mock entity that includes all entity columns with realistic values, or use a factory/fixture that matches the entity definition.

---

### Finding 5

- **Severity:** WARNING (real)
- **File:** tests/unit/users/apis/users.stayke.service.test.ts (lines 102–112, `editUser` — missing test case)
- **Description:** Missing test: **`editUser` when the update data keeps the same email as the existing user**. If `editUser` is called with `email: 'viejo@email.com'` (the user's current email), the service — as written — will perform `findOne({ where: { email: 'viejo@email.com' } })`, find the user's own record, and throw `"This email is already registered"`. This is a **false positive**: the user should be allowed to update other fields without changing their email. The service has a bug here (it doesn't exclude the current user's record from the email conflict check), and the test suite does not catch it.
- **Suggested fix:** Add a test case where `editUser` is called with the same email as the existing user and expect success, not an exception. Then the underlying service bug becomes visible and must be fixed.

---

### Finding 6

- **Severity:** WARNING (real)
- **File:** tests/unit/users/apis/users.stayke.service.test.ts (lines 102–"editUser" tests — missing test case)
- **Description:** Missing test: **`editUser` when `email` is omitted from the update data** (all fields are optional). The service calls `findOne({ where: { email: undefined } })`. TypeORM's behavior with `undefined` in `FindOptionsWhere` is to **ignore that condition** or emit a bare `WHERE` clause, potentially matching the first row in the table. If any user record exists, the service would throw a false `"This email is already registered"` error for a no-email-update operation. The test suite does not cover this scenario.
- **Suggested fix:** Add a test case calling `editUser` with only `name` (no email), expecting success. Also fix the service to only perform the email conflict check when `data.email` is present and differs from the current user's email.

---

### Finding 7

- **Severity:** WARNING (theoretical)
- **File:** tests/unit/users/apis/users.stayke.service.test.ts (lines 110–113, `editUser` email conflict test)
- **Description:** In the email conflict test, the mock returns `existingUser` for both `findOne` calls. The same object (`existingUser`) has `owner: 'TestOwnerPubkey1'`, which matches the `owner` passed to `editUser`. This means the mock accidentally represents the **same user** being found by email, not a **different user**. The test passes because the service throws on any non-null result, but the scenario doesn't match real-world semantics — the conflict should only happen when a _different_ user already has that email. The test is indifferent to _who_ was found.
- **Suggested fix:** Create a separate mock user with a different `owner` for the email-conflict `findOne` return, and assert that the service throws only when a _different_ user occupies the target email.

---

### Finding 8

- **Severity:** SUGGESTION
- **File:** tests/unit/users/apis/users.stayke.service.test.ts (lines 1–10)
- **Description:** The test file imports `z` and `userStaykeSchema` but only uses them for the `ValidUser` type alias via `z.infer`. No Zod validation is exercised at runtime. This import is dead code from a test-execution perspective.
- **Suggested fix:** Remove `z` and `userStaykeSchema` imports if `ValidUser` is only used for type inference (which is erased at runtime). If runtime validation is meant to be tested, add those test cases explicitly.

---

### Finding 9

- **Severity:** SUGGESTION
- **File:** tests/unit/users/apis/users.stayke.service.test.ts (lines 143–147, `getUsers` tests)
- **Description:** The `getUsers` tests only cover the happy path (users found) and empty-array path. They do not cover database/repository error scenarios (e.g., `repository.find` rejects with a connection error). While this may be by design (simple pass-through), it means error propagation through the service is untested.
- **Suggested fix:** Add a test for `getUsers` when the repository throws, validating that the error is re-thrown or wrapped appropriately.

---

### Finding 10

- **Severity:** SUGGESTION
- **File:** tests/unit/users/apis/users.stayke.service.test.ts (lines 78–79, `createNewUser` — "should throw if owner already exists")
- **Description:** The test calls `service.createNewUser(validUser)` without `await`, then chains `await expect(result).rejects.toThrow(...)`. This is acceptable because `result` is a Promise, but the pattern is inconsistent with the happy-path test (line 73) which uses `const result = await service.createNewUser(...)`. Both patterns work, but mixing them reduces readability and may confuse less experienced readers about test timing.
- **Suggested fix:** Use the same pattern throughout. Either consistently `await` the service call and wrap in `expect(...).rejects`, or consistently keep the promise as a variable if multi-step assertion is needed.

---

## Summary

| Severity              | Count                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| CRITICAL              | 1 (test duplication — tests run twice)                                                                     |
| WARNING (real)        | 5 (missing query assertions, incomplete mock data, 2 missing edge-case tests, missing argument assertions) |
| WARNING (theoretical) | 1 (same-user email conflict mock doesn't model real semantics)                                             |
| SUGGESTION            | 3 (dead import, missing error-path test, inconsistent pattern)                                             |

**Verdict:** NOT CLEAN — The file has significant issues. The most urgent is the complete test duplication with the three individual test files (Finding 1). Beyond that, the test suite is missing two critical `editUser` edge cases (Finding 5 & 6) that would expose real service bugs, and all `findOne` query criteria are unverified (Finding 2), making the tests fragile to refactoring. The incomplete mock data (Finding 4) adds additional regression risk.

---

Skill Resolution: none — No project-specific skills were loaded or available for this review; the analysis was based on the file contents, the service implementation, schemas, entity, and test configuration discovered directly from the repository.

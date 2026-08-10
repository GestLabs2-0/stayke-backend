# Judge B — Adversarial Review

**Target:** `tests/unit/users/apis/users.stayke.service.test.ts`
**Framework:** Vitest + NestJS + TypeORM + Zod
**Result:** 8 findings (2 CRITICAL, 3 WARNING real, 3 SUGGESTION)

---

## CRITICAL — Mock query-argument validation gap (systemic)

**File:** Lines 53–55, 57–58, 89–90, 91, 106, 114–115

The mocks return values unconditionally without ever verifying the actual query arguments passed to `findOne`/`create`/`save`. Every `mockResolvedValueOnce(value)` returns the same value regardless of the `where` clause.

**Why it matters:** The test suite cannot distinguish between correct and incorrect query logic. If the service were refactored to query `{ where: { wrongField: data.owner } }` instead of `{ where: { owner: data.owner } }`, every test would still pass because the mock never inspects arguments. This is a systemic false-confidence issue across all 8 tests.

**Examples:**

- `createNewUser` success (l.53–55): `mockResolvedValue(null)` returns null for _any_ query. If the service swapped the owner and email lookups, the test would not fail.
- `editUser` success (l.89–90): Second `findOne` is supposed to query `{ email: 'jhondoe@gmail.com' }`, but the mock returns null unconditionally. If the service queried `{ owner: data.email }` instead, the test would still pass.
- `editUser` email conflict (l.114–115): Mock returns `existingUser` for the second `findOne` unconditionally. `existingUser` has `email: 'viejo@email.com'`, not `'jhondoe@gmail.com'`. The mock doesn't enforce that the service actually looked for the new email.

**Suggested fix:** Use `mockResolvedValueOnce` in combination with `toHaveBeenCalledWith({ where: { owner: data.owner } })` and `toHaveBeenCalledWith({ where: { email: data.email } })` to verify query parameters, or use `expect(mockRepository.findOne).toHaveBeenCalledWith(...)` after each call.

---

## CRITICAL — `editUser` email conflict false-positive not tested (service bug masked by test gap)

**File:** Lines 108–117 (test exists for email conflict, but crucially missing the self-email scenario)

The source service has a structural bug in `editUser`:

```ts
const emailVerify = await this.userStaykeRepository.findOne({
	where: { email: data.email },
});
if (emailVerify) {
	throw new HttpException('This email is already registered', HttpStatus.CONFLICT);
}
```

When a user edits their profile and keeps the _same_ email, `findOne` returns the user themselves and the service throws CONFLICT — making it impossible to update any profile field without changing the email. The email-unchanged case is a real production scenario (e.g., updating `name` or `lastName` only).

The test at lines 108–117 only tests the _different-user-takes-your-email_ scenario, and even that is incomplete (see Finding 1 — mock doesn't verify the query argument). The _self-email_ case is entirely uncovered.

**Suggested fix:** Add a test case: call `editUser(owner, { name: 'NewName' })` (no email change) and verify it succeeds. The service-level fix (excluding current user from conflict check) is upstream, but the test must verify the expected behavior once fixed.

---

## WARNING (real) — `editUser` with `email: undefined` not tested

**File:** Missing test case (no coverage for partial updates without email)

The `userUpdateSchema` declares `email` as `.optional()`. When `data.email` is undefined, the service executes:

```ts
findOne({ where: { email: undefined } });
```

In TypeORM, passing `undefined` in a `where` clause is silently ignored or matches any row depending on the version — potentially causing a spurious conflict or an unexpected query result. There is no test for this path.

**Suggested fix:** Add a test calling `editUser(owner, { name: 'OnlyName' })` (omitting `email`, `lastName`, `dateOfBirth`) and verify it succeeds without throwing an email conflict.

---

## WARNING (real) — `createNewUser` success test only checks call count, not arguments

**File:** Lines 57–58

```ts
expect(mockRepository.findOne.mock.calls).toHaveLength(2);
expect(mockRepository.create.mock.calls).toHaveLength(1);
expect(mockRepository.save.mock.calls).toHaveLength(1);
```

These assertions only verify _how many times_ each method was called, not _what they were called with_. If the service passed `{}` to `create()` or queried `findOne` with the wrong field, the test would still pass.

**Suggested fix:** Add argument assertions:

```ts
expect(mockRepository.findOne).toHaveBeenNthCalledWith(1, {
	where: { owner: validUser.owner },
});
expect(mockRepository.findOne).toHaveBeenNthCalledWith(2, {
	where: { email: validUser.email },
});
expect(mockRepository.create).toHaveBeenCalledWith(validUser);
```

---

## WARNING (real) — Duplicate test file creates maintenance drift risk

**File:** Entire file

This file (`users.stayke.service.test.ts`) is a verbatim re-aggregation of three separate test files that already exist in the same directory:

| This file test        | Duplicates                                                        |
| --------------------- | ----------------------------------------------------------------- |
| `createNewUser` block | `tests/unit/users/apis/users.stayke.createUser.test.ts` (3 tests) |
| `editUser` block      | `tests/unit/users/apis/users.stayke.editUser.test.ts` (3 tests)   |
| `getUsers` block      | `tests/unit/users/apis/users.stayke.getUsers.test.ts` (2 tests)   |

Both sets execute the same assertions against the same service. Running `vitest run` executes all 8 tests here plus all 8 in the individual files — 16 tests for 8 unique behaviors. Worse, the individual files and the combined file can diverge silently. At time of writing, the individual files still use the typo `"sucsessfully"` while this file uses `"successfully"` — a sign drift has already begun.

**Suggested fix:** Delete this combined file and keep only the three per-method files, or delete the per-method files and keep this one. Do not maintain both.

---

## SUGGESTION — `mergedUser` fixture is an incomplete entity subset

**File:** Lines 31–33

```ts
const existingUser = {
	owner: 'TestOwnerPubkey1',
	identity: 'IdentityPubkey1',
	name: 'NombreViejo',
	email: 'viejo@email.com',
};

const mergedUser = { ...existingUser, ...validUpdateData };
```

`mergedUser` only contains 6 fields. The real entity has 13 columns. After `Object.assign(findUser, data)` in the service, the result includes all entity fields. But the test fixture is missing: `reputation`, `deposited`, `lending`, `staked`, `is_verified`, `listings`, `active_stay`, `dateOfBirth` (only present in `validUpdateData`).

The `toEqual(mergedUser)` assertion at line 93 passes because the mock's `save` also returns a partial object. But this doesn't verify that the service preserves other entity fields. A bug where the service accidentally zeroes out `deposited`, `staked`, or `reputation` on edit would go undetected.

**Suggested fix:** Make `existingUser` a minimal but representative entity fixture including all required columns (`reputation`, `deposited`, etc.), then have `mergedUser` derive from the full `existingUser` spread over `validUpdateData`. Or fetch the saved result and assert on critical preserved fields individually.

---

## SUGGESTION — No HTTP status code assertion on error tests

**File:** Lines 60–65, 70–76, 95–101, 111–117

Every error test follows this pattern:

```ts
await expect(result).rejects.toThrow(HttpException);
await expect(result).rejects.toThrow('User already exist');
```

This only checks the exception class and message string. It does not verify the HTTP status code. For example, if the source service changed `HttpStatus.CONFLICT` (409) to `HttpStatus.BAD_REQUEST` (400), the test would still pass. The status code is a critical part of the API contract.

**Suggested fix:** Assert the status code explicitly:

```ts
await expect(result).rejects.toThrow(expect.objectContaining({ status: 409 }));
```

Or use a helper that extracts the status from `HttpException`.

---

## SUGGESTION — `as unknown as User_stayke` bypasses compile-time type safety

**File:** Lines 28, 54, 55, 61, 71, 86, 87, 91, 106, 114, 115

Every mock return value and fixture uses:

```ts
validUser as unknown as User_stayke;
existingUser as unknown as User_stayke;
```

This double-cast suppresses all TypeScript structural type checks. If the `User_stayke` entity gains a required column, is renamed, or changes types, these fixtures will silently be accepted at compile time and fail only at test runtime (if at all). For the `mergedUser` fixture specifically (which is missing 7 of 13 entity fields), this cast prevents the compiler from catching the mismatch.

**Suggested fix:** Use `satisfies` or a factory function that validates the fixture against the entity type, or use `createMock<User_stayke>()` from `vitest-mock-extended` to produce properly shaped mock entities. At minimum, `as User_stayke` (single direction cast) would catch missing fields if the fixture matches the entity shape.

---

## Summary

| #   | Severity       | Category        | Summary                                                                    |
| --- | -------------- | --------------- | -------------------------------------------------------------------------- |
| 1   | **CRITICAL**   | Correctness     | Mocks never validate query arguments — systemic false confidence           |
| 2   | **CRITICAL**   | Edge case       | `editUser` self-email conflict not tested; service bug hidden              |
| 3   | WARNING (real) | Edge case       | `editUser` with `email: undefined` untested — TypeORM undefined-where risk |
| 4   | WARNING (real) | Correctness     | `createNewUser` success test checks call count only, not arguments         |
| 5   | WARNING (real) | Maintenance     | File duplicates three separate test files — drift already visible          |
| 6   | SUGGESTION     | Edge case       | `mergedUser` fixture is a 6-field subset of a 13-column entity             |
| 7   | SUGGESTION     | Correctness     | Error tests don't assert HTTP status codes                                 |
| 8   | SUGGESTION     | Maintainability | `as unknown as User_stayke` casts bypass all type safety                   |

**Skill Resolution:** none — No project-specific SKILL.md or registry was loaded; no `atl/skill-registry.md` read; review was conducted against code patterns and the source service logic alone.

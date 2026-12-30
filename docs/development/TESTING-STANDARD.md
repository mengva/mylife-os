# Testing standard

**Status:** Mandatory, except where a line says Planned or Known Issue. Compared with the code on 2026-12-29.
**Applies to:** every change in the code of this repository.

Which tests an API needs is in section 7 of `AGENTS.md`; that section wins. Extra tests for a security change are in
`docs/security/SECURITY-STANDARD.md`, section 11. How to run the browser tests is in `apps/mylife-os-e2e/README.md`.

---

## 1. The kinds of tests

| Kind | Where | Tool | Proves |
|---|---|---|---|
| Server | next to the file, `*.test.ts` in `apps/mylife-os-server/src` | `bun test` | Rules, permissions, answers in every language |
| Tables | `util.databaseRules.test.ts`, `media.tables.test.ts`, `trash.tables.test.ts` | `bun test` with PostgreSQL in memory | Every migration runs, the database refuses wrong values, and the trash brings everything back |
| Web | next to the file, `*.test.ts` in `apps/mylife-os-web` | `bun test` | Calculations, formats, state, translations |
| Browser | `apps/mylife-os-e2e/tests/*.spec.ts` | Playwright with Chrome | What a person does, from the page to the table |

There is no library that shows a React component in a unit test. So:

- Put a calculation or a decision in `<feature>.utils.ts` and test it there.
- Test what a person clicks and sees in the browser tests.

---

## 2. Which test for which change

| Change | Needed |
|---|---|
| New or changed API | Router and service tests (`AGENTS.md`, section 7) |
| New shared Zod schema | Its rules, with one Lao message, in the test of the server feature that uses it |
| New table, column or CHECK rule | Good and bad values in `util.databaseRules.test.ts` (`docs/architecture/DATABASE-STANDARD.md`) |
| New calculation or format in the web app | A test of the function |
| New page | Nothing: `pages.spec.ts` and `page-titles.test.ts` find it. Give it a heading, a title and texts in four languages |
| New step a person takes (save, delete, upload, sign in) | A browser test |
| New kind of data in the trash, or a new column or table that belongs to one | Delete, restore and permanent delete, and its row in `trash.tables.test.ts` |
| Fixed bug | A test that fails without the fix |
| Text, color or space only | No new test. Look at it: `docs/ui/DYNAMIC-PALETTE-THEME.md` |

---

## 3. Writing a test

- The name says what should happen, in simple English: `it("refuses a folder of another user", ...)`.
- One behavior in each test. Test what comes out, not how the code does it.
- Test the edges too: empty, zero, the maximum and one more, the last day of a month, a missing row.
- Test text in Lao, Thai or Chinese when the code cuts, sorts, searches or measures text.
- Use a fixed date. A test must give the same result tomorrow, in another time zone and in any order.
- Clean up what you replaced: `afterEach(restore)`.
- Values are made up. Never use a real person, password, token or file.

### In the server

Copy `src/modules/music/songs/`.

| Helper | For |
|---|---|
| `describeProcedures` (`trpc.test.utils.ts`) | Sign-in, invalid input, messages and hidden errors of a procedure. `role` says who calls, for a procedure that needs a permission |
| `createPatcher` (`util.testHelpers.ts`) | Replace a repository method, then put it back |
| `errorOf`, `money`, `fakeSockets` (`util.testHelpers.ts`) | Read an error, compare an amount, watch live events |
| `createTestDatabase` (`util.testDatabase.ts`) | A PostgreSQL in memory with every migration |
| `createTestPrisma` (`util.testDatabase.ts`) | Prisma on that database, to run a real service or repository. One transaction at a time |

- Import a service only after the settings: `await import("@/server/config/config.env")`, as `songs.services.test.ts` does.
- Compare money with `toEqual(money(...))`, not with a number.

### In the browser

- Import `test` and `expect` from `tests/helpers/test`.
- Find things by role, label or text, as a person does. When that is hard, the page is also hard for a screen reader.
- Every test registers its own person. Never use data of another test.
- Wait for something that can be seen. `waitForTimeout` is a last resort, with a comment that says why.

---

## 4. Tests never touch anything real

- `bun test` replaces every value of the real `.env` files before the first test: `config.testEnv.ts` in the server and
  `test-env-preload.ts` in the web app. The addresses in the server settings cannot be reached.
- `describeProcedures` also makes every `fetch` fail. Other tests do not: replace what would call a service.
- The browser tests have their own database, Redis, mail and storage, all in memory.
- Do not run `bun test` with other settings, and never point a test at a real database.

---

## 5. Running them

| Command | Where | Does |
|---|---|---|
| `bun test <file>` | in the app | One file, while you work |
| `bun run test` | root | Server and web |
| `bun run typecheck`, `bun run lint` | root | A warning of lint also fails |
| `bun run check:rules` | root | Reports broken references in documents and new fixed colors. Never fails; `--strict` makes it fail |
| `bun run e2e` | root | Builds the web app, then all browser tests |
| `bun run e2e:run <name>` | `apps/mylife-os-e2e` | One browser test, with the last build |

- Only one browser run at a time: the ports are fixed. Do not raise the number of workers (2).
- After a change in the web app, run `bun run e2e:build` before `bun run e2e:run`. Otherwise you test the old app.
- CI runs these checks for a push to `main` and for every pull request.

---

## 6. When a test fails

1. Read the message and the trace. Find the cause.
2. Decide which is wrong, the code or the test. Change a test only when the expected behavior changed, and say so.
3. Do not delete, skip or weaken a test, and do not raise a time limit to hide a problem.
4. A test that fails only sometimes is a bug. CI tries a browser test once more; that does not make it correct.
5. A failure that was there before your change: report it, with the proof.

---

## 7. Reporting

Give the real numbers of each command. Say what was **not** tested and why. These are never covered:

- a migration on a database with rows,
- real mail, and the checks and resizing by Cloudinary,
- Redis of Upstash itself,
- Safari, Firefox and a real phone.

---

## 8. Which test covers what

Compared with the test files on 2026-12-30. It says that a test exists, not that it covers everything.
Write "Pages only" when `pages.spec.ts` opens the page, but no browser test uses it, and "None" when there is no test.
A new feature, or the first test of a kind, changes this table in the same task.

| Feature | Router test | Service test | Browser test |
|---|---|---|---|
| Sign-in, registration, sessions | Yes (REST) | Yes | `account`, `email-code`, `session` |
| Password reset | Yes (REST) | Yes | `email-code` |
| Change password, list of devices | Yes | Yes | `account` |
| `admin/users` | Yes | Yes | `admin-users` |
| `chat/conversations` | Yes | Yes | `chat` |
| `chat/friends` | Yes | Yes | `friends`, `chat` |
| `daily-life/activities` | Yes | Yes | `daily-life`, `slow-list` |
| `daily-life/journal` | Yes | Yes | `daily-life`, `dashboard` |
| `dashboard` | Yes | Yes | `dashboard`, `session` |
| `finance`: accounts, transactions | Yes | Yes | `transactions`, `transfers` |
| `finance`: debts, savings | Yes | Yes | `debts-savings`, `two-currencies` |
| `finance`: receipts (`attachments`) | Yes | Yes | `receipts` |
| `finance`: budgets, categories | Yes | Yes | `budgets` |
| `finance`: recurring | Yes | Yes | `recurring`, `two-currencies` |
| `finance`: contacts | Yes | Yes | `contacts` |
| `finance`: overview | Yes | Yes | `reports` |
| `gallery` | Yes | Yes | `gallery`, `camera` |
| `media` (files, private links) | Yes, also REST | Yes, also tables | As a step of `chat`, `gallery`, `receipts` |
| `music`: folders, history, library, playlists, songs, upload | Yes | Yes | `music` |
| `music`: versions | Yes | Yes | `versions` |
| `personal-growth`: goals, habits | Yes | Yes | `personal-growth` |
| `personal-growth`: learning | Yes | Yes | `learning` |
| `reports` | Yes | Yes | `reports` (not the habits, goals, mood and songs parts) |
| `settings/trash` | Yes | Yes | A step of most delete tests |
| `settings`: backup, preferences, profile | Yes | Yes | `settings` |
| `settings/activity-history` | Yes | Yes | `settings` |

Rules for the whole project: values of the database (`util.databaseRules.test.ts`), a complete restore from the trash
(`trash.tables.test.ts`), four languages (`locales.test.ts`,
`resources.test.ts`), limits and headers (`middleware.http.rateLimit.test.ts`, `app.security.test.ts`, `app.longLists.test.ts`), permissions
(`trpc.permissions.test.ts`), every page on a phone (`pages.spec.ts`), errors that belong to their field
(`form-errors.spec.ts`, `empty-amounts.spec.ts`), names for screen readers (`screen-reader-texts.spec.ts`), the keyboard (`keyboard.spec.ts`), the chosen language (`language.spec.ts`),
the color of the browser bar (`browser-bar.spec.ts`), and text that can be read in every palette (`palettes.test.ts`, `text-contrast.spec.ts`).

---

## 9. Known issues (do not copy, do not fix without approval)

Checked on 2026-12-30.

- **Missing tests:** no row of section 8 is "None" or "Pages only" now.
- **How much is covered is not measured.** There is no coverage report and no goal for it.
- **Only Chrome.** Safari on the iPhone is not tested, and it differs in camera, sound and full height.
- **No test under load**, and no automatic accessibility check (`docs/ui/ACCESSIBILITY-STANDARD.md`).
- **Web unit tests** can still call the network when the code under test does. Replace `fetch` there.

**Planned:** no decision yet on any of these.

---

## 10. Checklist

- [ ] Every expected result of the task has a test, and the table of section 8 is still right.
- [ ] The new test fails when I take the change away.
- [ ] Nothing real is used, and everything replaced is put back.
- [ ] Typecheck, lint and tests pass, and the browser tests when a person sees the change.
- [ ] The report has the real numbers, and what was not tested.

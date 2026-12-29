# AGENTS.md: rules for every AI coding agent

**Status:** Mandatory. This is the main rule file and the entry point to all other documentation.
**Applies to:** every AI agent and developer who changes anything in this repository.

`CLAUDE.md`, `.clinerules/global-ui-rules.md` and `.github/copilot-instructions.md` only point here.
Change a rule in this file or in the document it names, never in those three.

---

## 1. Mandatory Pre-Change Instruction Verification

Before making ANY changes to the project, you MUST inspect and verify the project instructions.

First, report the following information to me:

1. Which project instruction files did you discover and read?
2. Did you read the root `AGENTS.md` file?
3. Which documents of the table in section 2 does this task need, and did you read them completely?
4. What are the mandatory UI color, palette, and theme rules? (For a task without UI: say that it has none.)
5. Which existing UI elements, functionality, logic, and API behavior must you preserve?
6. Are there any instruction files that you could not find or read? If yes, identify them.

### Strict Restrictions

- Do NOT modify, create, delete, or overwrite any files during this verification stage.
- Do NOT start implementation until I have reviewed your report and explicitly authorized the changes.
- Do NOT claim that you read an instruction file if you did not actually read it.
- Do NOT assume that one instruction file automatically loads another. Explicitly inspect the required files.
- If any required instruction file is missing or inaccessible, report it clearly instead of guessing its contents.

Wait for my approval before proceeding with any implementation.

---

## 2. Which document to read

Read every row that matches the task, completely, before you plan it.

| The task touches | Read |
|---|---|
| Anything (where things are) | `docs/architecture/PROJECT-STRUCTURE.md` |
| Any code | `docs/development/CODE-QUALITY-STANDARD.md` |
| `apps/mylife-os-web` | `docs/architecture/FRONTEND-STRUCTURE.md` |
| Anything a user sees | `docs/ui/DYNAMIC-PALETTE-THEME.md` and `docs/ui/ACCESSIBILITY-STANDARD.md` |
| `packages/shared/schema/`, `packages/shared/locale/` | `docs/development/SHARED-SCHEMA-LOCALE.md` |
| `apps/mylife-os-server`, or any API | `docs/architecture/BACKEND-ARCHITECTURE.md`, and section 7 of this file |
| `prisma/`, a migration, or a database query | `docs/architecture/DATABASE-STANDARD.md` |
| Sign-in, sessions, permissions, private files, secrets, security headers, a new package | `docs/security/SECURITY-STANDARD.md` |
| Lists, large files, images, a new package, or anything slow | `docs/development/PERFORMANCE-STANDARD.md` |
| A page for guests, titles, sitemap, crawlers | `docs/operations/SEO-STANDARD.md` |
| Docker, deployment, environment variables | `docs/operations/DOCKER.md` |
| Sign-in and sessions, accounts and transactions, or trash and files | Its specification in `docs/features/` |
| Something that other modules use, or a shared table | `docs/architecture/DEPENDENCY-MAP.md` |
| Replacing a technology, or asking "why is it like this?" | `docs/architecture/DECISIONS.md` |
| Tests | `docs/development/TESTING-STANDARD.md`, and `apps/mylife-os-e2e/README.md` for browser tests |

When no document covers something, follow the existing code of the nearest feature and the rules below. Do not invent
a standard.

**Deprecated, do not follow:** `docs/archive/GLOBAL-MONOREPO-ARCHITECTURE-ZOD-PROMPT.md`, `docs/archive/PAGE_METADATA_TABLE.md`,
`docs/archive/SEO_AUDIT_SUMMARY.md`.

### When sources disagree

1. What I ask for in the task.
2. This file.
3. The document for that area.
4. READMEs and comments.

When a document and the code disagree, do not guess and do not simply rewrite the document to match:
the code may be the mistake. Find out which one is wrong, report it, and wait for my decision when the
effect is large.

### Status words in the documents

| Status | Meaning |
|---|---|
| Mandatory / Implemented | True in the code today. Follow it. |
| Partially Implemented | True in some places. Follow it in new code; do not change old code for it without approval. |
| Planned | Not there yet. Do not assume that it exists. |
| Known Issue | Wrong today. Do not copy it, and do not fix it without approval. |
| Deprecated | Do not follow. |
| Unverified | Nobody has checked it. Check it before you rely on it. |

---

## 3. How to work on a task

1. **Understand.** Read the request and the documents of section 2. If a goal is unclear, ask.
2. **Analyze.** Find the cause, not only the symptom. Read the code that will change and everything that uses it: page, hook, procedure, service, repository, shared schema, tables, tests. Search for something that already does the job.
3. **Plan.** Report section 1 with the risk level, the files you will change, what stays the same, and the tests. Wait for approval.
4. **Implement.** Only what was approved. When you find that more is needed, or that the risk is higher, stop and ask.
5. **Verify.** Run the checks of section 6 and read your own diff. When the change makes a document wrong, correct the document in the same task.
6. **Report.** What changed and why, in which files, the real result of each check, what was not tested and why, and problems you found but did not fix. Say "done" only when nothing important is left.

Say what is a fact (with the file, test or commit that shows it), what you infer, and what is unknown. Never invent a
reason or a business rule.

Commit, push or open a pull request only when I ask. A pull request uses `.github/pull_request_template.md`.

### Risk levels

**Every level needs my approval before a file changes, also Low.** The level decides how much the plan must say.
When a change fits two levels, the higher one counts.

| Level | What | The plan also has |
|---|---|---|
| **Low** | Documents, a text or a typing mistake. No logic, data, API, design or settings | Nothing more: a few lines are enough |
| **Medium** | Logic or UI of one feature, with the same API and tables | What else uses it, and the tests |
| **High** | Sign-in, sessions, permissions, private files, API contract, database schema, shared packages, settings, packages, CI | Effect on data, security and other modules, the tests, and how to undo it |
| **Critical** | Can lose data, show a secret or private data, or sign everyone out. Every command of section 5 | All of High, and a backup. Approval of **exactly this step, every time** |

---

## 4. Strict rules

1. Do not change source code before you understand the part of the system it belongs to.
2. Do not delete or overwrite a file without a reason. Look at it first. Never undo changes you did not make.
3. Do not change the UI design or how the app is used without approval.
4. Do not change an API contract (procedure names, routes, inputs, answers) without approval.
5. Do not change the database schema or write a migration without approval. See section 5.
6. Do not change environment variables or secrets unless the task needs it. Never print, log, copy or commit a secret value; write only its name.
7. Do not add a package without a technical reason and approval.
8. Do not change the architecture because another way seems better.
9. Do not create a second component, helper or service for something that exists.
10. Do not hardcode a color or theme value: `docs/ui/DYNAMIC-PALETTE-THEME.md`.
11. Do not write validation again when a shared schema has it: `docs/development/SHARED-SCHEMA-LOCALE.md`.
12. Do not leave out error handling. A user sees a message in their language, never a raw error.
13. Do not leave out authorization. Every query on a user's data is limited to that user on the server.
14. Do not report success without evidence. Say "not tested" when you did not test it.
15. Do not change a document to match wrong code without finding the cause first.

### Rules for one area

- **Shared validation (Zod) and locale:** any change in `packages/shared/schema/` or `packages/shared/locale/` MUST follow `docs/development/SHARED-SCHEMA-LOCALE.md` exactly (folder structure, file names, text in all four languages, import paths). Read it before writing any validation code.
- **Frontend structure:** any change in `apps/mylife-os-web` MUST follow `docs/architecture/FRONTEND-STRUCTURE.md` exactly (routes only in `app/`, feature code in `features/<module>/<feature>/`, kebab-case names, translations in all four languages). Read it before writing frontend code.

### Four languages

Every text a user can see exists in **English (`en`), Lao (`lo`), Thai (`th`) and Simplified Chinese (`zh`)**:

| Text | Place |
|---|---|
| UI text | `apps/mylife-os-web/locales/<locale>/` |
| Validation messages | `packages/shared/locale/<module>/` |
| Server answers and emails | `apps/mylife-os-server/src/locales/` |

---

## 5. Commands that need approval every time

| Command | Why |
|---|---|
| `bun run db:reset` | Deletes **all data** of the database in `DATABASE_URL` |
| `bun run db:push` | Changes the database without a migration, and can drop columns with their data |
| `bun run db:migrate`, `bun run docker:migrate`, `prisma migrate deploy` | Change the database |
| `bun run seed:demo`, `media:private-contacts --apply` | Write to the real database or storage |

Never drop a table, rename a column or write a migration that can lose data without approval.
An approved plan to change code does not include running any of these.

---

## 6. Checks before you finish

```bash
bun run typecheck    # from the repository root
bun run lint         # a warning also fails
bun run test         # server and web
bun run e2e          # when something a user does in the browser changed
bun run check:rules  # when a document, a file name, a command or a color changed
```

- CI runs the same checks and builds the web app (`.github/workflows/ci.yml`).
- `bun run e2e` uses fixed ports: only one run at a time.
- `bun run check:rules` only reports: broken paths, links, commands and test names in documents, and new fixed colors.
  It never fails, so read what it says. For a change in documents only, this check is enough.

---

## 7. Backend API Test Rule

Every time you create a backend API (a new tRPC procedure or REST route in `apps/mylife-os-server`), you MUST create its test files and run them in the same task, without being asked. The tests must prove that the API does what I asked for. When you change an existing API, update its tests and run them too. An API without passing tests is not finished.

### 1. List the goals

Before writing the API, turn my request into a short list of expected results (for example: "a bank account without a channel is refused"). Each expected result needs at least one test. If a goal is unclear, ask me instead of guessing.

### 2. Create the test files

Create the test files below for every new feature. If the feature already has them, add the new tests there. Never leave a new API without tests in a file.

| Test | File | Covers |
|---|---|---|
| Router | `<feature>/trpc/<feature>.router.test.ts` | One `describeProcedures` case (`src/server/trpc/trpc.test.utils.ts`) per procedure, with an `invalid` input whenever it takes input |
| Service | `<feature>/<feature>.services.test.ts` | Every goal from step 1, not found, another user's data is refused, every business rule and edge case |
| REST route | next to the route | Status code and body for success, invalid input and a caller who is not signed in |

- `describeProcedures` already checks sign-in, invalid input, the user passed to the service, the messages in every language and hidden server errors. Do not write those again by hand.
- For an admin or role-limited API, also test that a user without the role is refused.
- For a new shared Zod schema, test its rules, including one Lao message.
- Copy the style of `src/modules/music/songs/` (`trpc/songs.router.test.ts` and `songs.services.test.ts`).
- Tests MUST NOT reach the real database, Redis, mail or storage. Replace repository methods with `createPatcher` (`src/utils/util.testHelpers.ts`).

### 3. Run the checks

In `apps/mylife-os-server`:

```bash
bun test <path-to-new-test-file>   # while working
bun test                           # all server tests, before finishing
bun run typecheck
bun run lint
```

If a test fails, fix the cause and run it again until everything passes. Do NOT delete, skip or weaken a test to make it pass.

### 4. Report the result

Tell me:

1. Each goal, the test that proves it, and whether it passed.
2. Which procedures or routes and which test files were created.
3. The real result of each command (passed and failed counts), and any problem found.
4. What was not tested and why (for example: saving to the real database, or a migration that has not been run).

Do NOT say that an API works or was tested if you did not run the tests.

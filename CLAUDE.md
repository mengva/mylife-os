@AGENTS.md
## Mandatory Pre-Change Instruction Verification

Before making ANY changes to the project, you MUST inspect and verify the project instructions.

First, report the following information to me:

1. Which project instruction files did you discover and read?
2. Did you read the root `AGENTS.md` file?
3. Did you read `docs/DYNAMIC-PALETTE-THEME.md` and `docs/GLOBAL-MONOREPO-ARCHITECTURE-ZOD-PROMPT.md` completely?
4. What are the mandatory UI color, palette, and theme rules?
5. Which existing UI elements, functionality, logic, and API behavior must you preserve?
6. Are there any instruction files that you could not find or read? If yes, identify them.

### Strict Restrictions

- Do NOT modify, create, delete, or overwrite any files during this verification stage.
- Do NOT start implementation until I have reviewed your report and explicitly authorized the changes.
- Do NOT claim that you read an instruction file if you did not actually read it.
- Do NOT assume that one instruction file automatically loads another. Explicitly inspect the required files.
- If any required instruction file is missing or inaccessible, report it clearly instead of guessing its contents.

Wait for my approval before proceeding with any implementation.

## Shared Validation (Zod) and Locale Rule

Any change in `packages/shared/schema/` or `packages/shared/locale/` MUST follow `docs/SHARED-SCHEMA-LOCALE.md` exactly (folder structure, file names, en + lo text, import paths). Read it before writing any validation code.

## Frontend Structure Rule

Any change in `apps/mylife-os-web` MUST follow `docs/FRONTEND-STRUCTURE.md` exactly (routes only in `app/`, feature code in `features/<module>/<feature>/`, kebab-case names, en + lo translations). Read it before writing frontend code.

## Backend API Test Rule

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

- `describeProcedures` already checks sign-in, invalid input, the user passed to the service, en + lo messages and hidden server errors. Do not write those again by hand.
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

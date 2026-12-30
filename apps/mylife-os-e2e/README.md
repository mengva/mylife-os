# End-to-end tests

The real web app and the real server, used in Chrome the way a person does (Playwright).

```bash
bun run e2e                             # from the repo root: build the web app, then all tests
cd apps/mylife-os-e2e
bun run e2e:build                       # build again after a change in the web app
bun run e2e:run                         # tests only, with the last build
bun run e2e:run receipts --headed       # one file, in a visible browser
```

It needs Google Chrome and `packages/.env`. The ports 3101, 8101, 5598 and 5599 must be free; the
development servers (3000 and 8001) can keep running.

## Nothing real is touched

| Real service | In the tests |
|---|---|
| PostgreSQL | in memory, with every migration (`src/fakes/database.ts`) |
| Upstash Redis | in memory (`src/fakes/redis.ts`) |
| Gmail | a mailbox the tests read the code from (`src/fakes/mailbox.ts`) |
| Cloudinary | in memory (`src/fakes/storage.ts`) |

- `src/env.ts` gives every setting of the real `.env` files a test value, and `src/api-preload.ts`
  stops the server if it would use another database or Redis.
- The browser cannot reach any address outside this computer (`tests/helpers/test.ts`).
- The app has no code for the tests. The replacements live in this folder only.
- The web app is built into `.next-e2e`, so your own `.next` stays as it is.

Not covered, because it is replaced: delivery of real mail, Cloudinary's resizing and its check of
the signature, Upstash itself.

## Writing a test

- Import `test` and `expect` from `tests/helpers/test`, not from `@playwright/test`.
- Every test registers its own person (`register(page, newUser())`), so tests never depend on each other.
- Find things by what a person sees: role, label or text.
- Everybody registers as a member. `giveRole(page, user, "ADMIN")` makes the person an administrator, straight in the
  database in memory (`src/fakes/roles.ts`).
- `refuseTrash(user)` makes the database refuse everything this person puts in the trash (`src/fakes/trash-failure.ts`).
- `tests/pages.spec.ts` finds the pages in the web app by itself and opens each one in every language on a
  phone, so a new page needs no change there. A new language does.
- Greeting boxes are closed for you; `test.use({ withoutGreetings: false })` keeps them.
- When a test fails, look in `test-results/`: a screenshot and a trace
  (`bunx playwright show-trace <trace.zip>`). CI runs the tests in two halves (`--shard=1/2`, `--shard=2/2`),
  and keeps these files as the artifacts `e2e-report-1` and `e2e-report-2`.
- When the **build** stops with "node process exited before we could connect to it", its cache is damaged. Delete
  `apps/mylife-os-web/.next-e2e/cache/turbopack` and build again; Next.js makes the folder new.

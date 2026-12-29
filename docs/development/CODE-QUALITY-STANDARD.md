# Code Quality Standard

**Status:** Mandatory for new and changed code
**Applies to:** all TypeScript in `apps/` and `packages/`

How to write code in this project. Where files go is not in here:

- Web app: `docs/architecture/FRONTEND-STRUCTURE.md`
- Shared validation and its messages: `docs/development/SHARED-SCHEMA-LOCALE.md`
- Everything else: `docs/architecture/PROJECT-STRUCTURE.md`

---

## 1. Main rules

- **Reuse first.** Search for a component, helper, schema or service before you write one (section 3).
- **Small changes.** Change what the task needs. Do not reformat, rename or tidy other code on the way.
- **One job.** A file, component or function has one reason to change.
- **Simple first.** Write what is needed today. No option, layer or helper for a case that does not exist.
- **Same style.** New code looks like the feature next to it, including its indentation and semicolons.
- **No leftovers.** No unused code, no commented-out code, no file that only exports from a new place, no empty file for later.

---

## 2. TypeScript

- `strict` is on everywhere. In web and `packages/`, a value from an index (`list[0]`) can also be `undefined`
  (`noUncheckedIndexedAccess`). The server and the e2e tests do not have that option, so check such values yourself there.
- Do not use `any`. For a value you do not know, use `unknown` and check it.
- Do not use `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck`. The code has none.
- Avoid `!` and `as` when a check can prove the type.
- Do not write a type by hand when it can come from its source:

| Type of | Comes from |
|---|---|
| Validated input | `z.infer` of the shared schema |
| An API answer, in the web app | `RouterOutputs` from `@/lib/trpc/types` |
| A database row | Prisma (`Prisma.<Model>GetPayload`) |
| A language | `Locale` from `@workspace/shared/locale/common` |

- Use `import type` for types. The web app may import **only** types from the server.

---

## 3. Look here before you write something new

| You need | Look in |
|---|---|
| A button, dialog, input or other basic component | `packages/ui/src/components` |
| A component that several features use | `apps/mylife-os-web/components` |
| Dates, money, toasts, uploads or private files in the web app | `apps/mylife-os-web/lib` |
| Validation of a field | `packages/shared/schema` |
| Helpers for both apps | `packages/shared/utils` |
| Server errors, success answers, Prisma errors | `apps/mylife-os-server/src/utils` |
| Shared code of one server module | `<module>.utils.ts`, for example `modules/music/music.utils.ts` |
| Test helpers | `util.testHelpers.ts` and `trpc.test.utils.ts` in the server, `tests/helpers/` in e2e |

Move code to a shared place when a second feature really needs it, not before.

---

## 4. Names

| Item | Rule | Example |
|---|---|---|
| Server files | `<feature>.<role>.ts` | `folders.services.ts`, `folders.repository.ts` |
| Server helpers | `util.<name>.ts`, `config.<name>.ts`, `middleware.<name>.ts` | `util.prismaErrors.ts` |
| Tests | the name of the file, then `.test.ts`, next to it | `folders.services.test.ts` |
| Classes, components, types | PascalCase | `MusicFoldersServices` |
| Functions, variables | camelCase that says what it does | `findByName` |
| Booleans | a question | `isPersistent`, `isUserOnline` |
| Fixed values | UPPER_SNAKE_CASE, with the unit | `SESSION_IDLE_SECONDS` |

- Names of web files: `docs/architecture/FRONTEND-STRUCTURE.md`, section 5.
- Give a number or text with a meaning a name. Do not repeat it in the code.

---

## 5. Errors

**Server**

- Raise an expected error with the helper of the module, which has a message in every language:
  `return musicError(actor, "folderNotFound", "NOT_FOUND")`.
- The controller wraps the service (`runMusic(actor, ...)`). An unexpected error is logged there, and the user
  gets a general message. Never send a database or service error to the user.
- Something of another user is `NOT_FOUND`, the same as something that does not exist.
- Two requests can arrive together. Let a unique rule in the database decide, and turn that error into a
  message (`isUniqueViolation`).
- Never leave a `catch` empty without a comment that says why nothing has to happen.

**Web app**

- Show the result of a save with `runWithToast` or the hook the feature already uses.
- Data that could not be loaded gets `LoadError` with a retry button, never an empty form.

---

## 6. Async code and data

- Run independent calls together with `Promise.all`; do not `await` them one after the other.
- Do not query the database in a loop. Load the rows with one query.
- Changes that belong together go in one transaction. Keep calls to mail and storage outside of it.
- Give a list a limit. Do not load all rows to count or add them up.

---

## 7. Settings and logs

- Web app: read settings from `config/env.ts`. Server: use `env(...)` from `config/config.env.ts`.
  Do not read `process.env` in a feature.
- Do not leave `console.log` for debugging. Log a server fault with `console.error` and the tag of the module.
- Never log a password, code, token, cookie, or the private content of a user.

---

## 8. Comments

- Write a comment for the **reason**, a limit or a danger that the code cannot show.
- Do not describe what the next line does.
- Write simple English. Change the comment when you change the code.
- An `eslint-disable` covers one line and says why.

---

## 9. What is checked automatically

| Rule | Checked by | In CI |
|---|---|---|
| Types | `bun run typecheck` | Yes |
| Unused code, React hooks, Next.js rules | `bun run lint` (a warning fails) | Yes |
| Borders between features, no server code in the browser | `bun run lint` (web) | Yes |
| Links to pages that do not exist | `bun run typecheck` (web, `typedRoutes`) | Yes |
| Missing translations and placeholders | `bun run test` | Yes |
| Values the database must refuse, an index for every foreign key | `bun run test` | Yes |
| What a user does in the browser | `bun run e2e` | Yes |
| Formatting (Prettier) | `bun run format` changes the web app and `packages/ui`; nothing checks it | **No** |
| Production build of the server | `bun run build:server` | **No** |
| Known security problems in packages | `bun audit` | **No** |

Everything else in this document is checked by reading the diff.

Do not run `bun run format` during another task: it changes many files that the task does not need.

---

## 10. Known issues (do not copy, do not fix without approval)

Checked on 2026-12-29.

- **Large file:** `modules/auth/auth.services.ts` has about 1,750 lines. Do not add a new topic to it.
- **`any`:** about 14 places in the server and `packages/shared` still use it.
- **Fixed colors:** `components/layout/app-topbar.tsx` and `components/common/not-found.tsx` in the web app.
- **Empty files:** 19 `*.schema.ts` and 39 other files in the server have no content, most of them in `rest/`
  folders. They are no pattern: do not create such files.
- **Missing tests:** `daily-life/activities` and `settings/activity-history` have no router and service tests,
  and `admin/users` has no router test.
- **Unused settings:** the server does not start without the Supabase, UploadThing and Resend variables, but no
  code uses them.
- **Unused package:** `jsonwebtoken` is installed, but sessions do not use JWT.
- **Broken script:** `bun run db:contract` calls a Prisma command that does not exist.
- **Old comment:** `TrashItem.entity` in `schema.prisma` names 3 kinds of data. The full list is `TRASH_ENTITIES`
  in `packages/shared/schema/settings/trash`.

---

## 11. Checklist

- [ ] I searched for something that already does this.
- [ ] The diff contains only what the task needs.
- [ ] No `any`, no `@ts-ignore`, no leftover code or logs.
- [ ] Expected errors have a message in every language; unexpected ones show nothing internal.
- [ ] Every query on a user's data is limited to that user.
- [ ] `bun run typecheck`, `bun run lint` and `bun run test` pass.

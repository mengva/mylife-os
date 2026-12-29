# Backend Architecture and API Standard (`apps/mylife-os-server`)

**Status:** Mandatory for new and changed code. Compared with the code on 2026-12-29.
**Applies to:** every AI agent and developer who changes the server or an API.

Related documents: tables and queries in `docs/architecture/DATABASE-STANDARD.md`, validation in
`docs/development/SHARED-SCHEMA-LOCALE.md`, code style and errors in `docs/development/CODE-QUALITY-STANDARD.md`, required tests in
`AGENTS.md` (section 7), all modules in `docs/architecture/PROJECT-STRUCTURE.md` (section 5).

---

## 1. The way of a request

```text
Browser → web app (Next.js rewrite) → API (Hono, src/server/app.ts)
   log → security headers, CORS → HTTPS → rate limit → body limit → context (IP, language, device)
      → tRPC procedure → controller → service → repository → PostgreSQL
```

The order in `app.ts` is on purpose: a request over the limit is refused before its body is read.
Do not change the order without approval.

---

## 2. Layers of a feature

| File | Does | Must not |
|---|---|---|
| `trpc/<feature>.router.ts` | Names the procedure, says who may call it, and gives the input schema | Contain logic |
| `trpc/<feature>.controller.ts` | Makes the actor, calls one service method, adds the success message | Query the database, contain business rules |
| `<feature>.services.ts` | Business rules, and turning rows into answers (DTO) | Know Hono, tRPC or cookies; send a Prisma row to the user as it is |
| `<feature>.repository.ts` | All Prisma queries | Contain business rules or messages |
| `<feature>.type.ts` | Types of the answers | |
| `<module>.utils.ts` | What the features of the module share: the actor, `runX`, `xError` and `xSuccess`, where X is the module (`runMusic`, `musicError`, `musicSuccess`) | |

- **Transactions:** a service may use `prisma.$transaction(...)` when several steps belong together. It gives `tx`
  to the repository methods, which take `db: DbClient = prisma` as their last parameter. The queries themselves
  stay in the repository.
- A service may call the service of another feature, for example `TrashServices`. It does not call the repository
  of another feature when that feature has a service method for it.
- ESLint (`eslint.config.mjs`) refuses the wrong imports: a router or controller that uses Prisma or a repository, and a
  service or repository that uses Hono, tRPC, a router or a controller. The other rules of the table are not checked.
- Do not add a layer, a base class or dependency injection. The project does not use them.

### Example (real: `modules/music/folders`)

```ts
// trpc/folders.router.ts
create: protectedProcedure
    .input(zodValidationCreateSongFolder)
    .mutation(({ ctx, input }) => Controller.create(ctx, input)),

// trpc/folders.controller.ts
static create(ctx: MyContext, input: ZodValidationCreateSongFolder) {
    const actor = toMusicActor(ctx);
    return runMusic(actor, async () => musicSuccess(actor, "folderCreated", await Services.create(actor, input)));
}

// folders.services.ts
const folder = await Repo.findById(actor.userId, id);
if (!folder) return musicError(actor, "folderNotFound", "NOT_FOUND");

// folders.repository.ts: always limited to the user
static findById(userId: string, id: string) {
    return prisma.songFolder.findFirst({ where: { id, userId }, select: FOLDER_SELECT });
}
```

Copy this feature when you make a new one.

### Modules that are different

- **`auth`** is older and has its own structure: one large service, `core/` for cookies, errors and the request
  context, and both REST and tRPC. Follow its own style inside it, and do not copy it for another module.
- **`media`** also has REST routes, because the browser loads files with a normal link.
- **`gallery`** uses the actor of `media`.

---

## 3. Who may call it

| Procedure | Caller |
|---|---|
| `protectedProcedure` | Signed in. **The default for everything.** |
| `permissionProcedure("user:read")` | Signed in, and the role has the permission (`ROLE_PERMISSIONS` in `packages/shared/schema/auth`) |
| `guestProcedure` | Not signed in (sign-in, register) |
| `publicProcedure` | Anyone. Needs a comment that says why. |

- REST has the same four from `createRouter()` in `server/rest/rest.procedures.ts`.
- Signing in is not enough: the service or query must also check that the data belongs to the user. Take the
  user id from the actor, **never from the input**.
- Data of someone else is `NOT_FOUND`, not `FORBIDDEN`, so nobody learns that it exists.
- Hiding a button in the web app is not a permission check.

---

## 4. API contract

tRPC is the API of the web app. Add a REST route only when a browser must load something with a plain link, or
when something that is not our web app must call it, and only with approval.

### Names

- The path is `app.<module>.<feature>.<action>`, in camelCase: `app.finance.accounts.create`.
- Usual actions: `list`, `get`, `create`, `update`, `remove`. Most finance features use `delete` instead of `remove`. Use the names
  of the feature next to it.
- A new router is added to `src/server/trpc/trpc.router.ts`.
- `query` only reads. Everything that changes data is a `mutation`.

### Input

- Every input has a shared schema with `.input(...)`. Never write a schema in the router.
- With `getXValidation()` the API answers a wrong input in English; the web app shows its own messages in the
  user's language before it sends. When the API must answer in the user's language, add
  `localizedInput(...)` before `.input(...)`, like `modules/admin/users`.
- A list has a `page` and a `limit` with a maximum, or a `cursor`.

### Answer

| Call | Answer |
|---|---|
| Query | The data as it is |
| Mutation | `{ success: true, message, data }` from `xSuccess`; `message` is in the user's language |
| List with pages | `{ items, total, page, limit }` |
| List that loads older rows | `{ items, hasMore, nextCursor }` |

- A moment is sent as ISO text (`toISOString()`), a day as `YYYY-MM-DD`, and money and file sizes as numbers
  (`toNumberAmount`, `toNumberBytes`). Never send a Prisma `Decimal` or `bigint`.
- Send only the fields the page needs. Never send a password hash, token, storage key or internal error.
- `admin/users` and `settings/activity-history` answer `{ meta, result }`. That is older; do not copy it.

### Errors

| Code | Use for |
|---|---|
| `BAD_REQUEST` | The input or the state does not allow it |
| `UNAUTHORIZED` | Not signed in |
| `FORBIDDEN` | Signed in, but the role has no permission |
| `NOT_FOUND` | Does not exist, or belongs to someone else |
| `CONFLICT` | Exists already, is in use, or was changed meanwhile |
| `TOO_MANY_REQUESTS` | Over a limit |

The full list with HTTP codes is `ERROR_MAP` in `utils/util.errorMapper.ts`.

### Changing a contract

Renaming or removing a procedure, field or error code, or making a field required, breaks pages that are open.
Get approval, change the web app in the same task, and update the tests. Adding an optional field is safe.

---

## 5. Limits

| Limit | Value | Set in |
|---|---|---|
| API calls | 100 a minute per client IP | `middleware/middleware.http.rateLimit.ts` |
| Sign-in calls | 15 in 15 minutes, then blocked for 5 minutes | same |
| `/media` | 300 a minute | same |
| Body of a request under `/api` | 1 MB | `server/app.ts` |

- A new procedure that sends a code, checks a code or creates an account must be added to
  `AUTH_LIMITED_PROCEDURES`. Otherwise it can be tried 100 times a minute.
- Files are not sent through the API: the server signs an upload, and the browser sends the file to storage.

---

## 6. Live updates (WebSocket)

- The browser gets a one-time ticket from a protected procedure and opens `/ws` with it.
- Send an event with `sendToUser` or `sendToUsers` **after** the change is saved, only to people who may see it.
- A message from a browser is not trusted: check who sent it and what is in it.

**Known limit:** open connections are kept in the memory of one server process. With more than one instance, users
on another instance do not get the event and their connections are not closed at sign-out. That needs a shared
channel first (Planned, not built).

---

## 7. Daily jobs

`server.ts` starts two clean-ups a minute after the start and then once a day: expired trash and unused files.

- A new job follows the same form: a `startDailyPurge()` that returns a stop function, called at shutdown.
- It must be safe to run twice, or in two instances at the same time.
- An error in a job is logged and does not stop the server.

---

## 8. Other services

| Service | Use only through |
|---|---|
| Cloudinary (files) | `modules/media` (`media.storage.ts`, `MediaServices`). Exception today: `toAudioStreamUrl` in `music.utils.ts` |
| Upstash Redis | `lib/redis.ts` |
| Mail | `lib/mail.ts` |

- Do not call them inside a database transaction.
- Each can be slow or down. Give the call a time limit, and decide what the user sees then.

---

## 9. Checklist for a new or changed API

- [ ] Goals are listed, and unclear ones are asked.
- [ ] Router, controller, service and repository each do only their own job.
- [ ] `protectedProcedure` or stricter, and every query is limited to the user.
- [ ] The input uses a shared schema; a list has a maximum.
- [ ] Every message exists in `en`, `lo`, `th` and `zh` (`src/locales/<module>/`).
- [ ] The answer has no internal field.
- [ ] The router is added to `trpc.router.ts`.
- [ ] Router and service tests are written and pass (`AGENTS.md`, section 7).

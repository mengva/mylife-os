# myLifeOS Project Structure

**Status:** Implemented (compared with the code on 2026-12-29)
**Contains:** where everything is. Rules are in `AGENTS.md` and in the document for each area.

myLifeOS is a full-stack personal life operating system, built as a monorepo
with one Next.js frontend, one Bun + Hono + tRPC backend, and shared packages.
The whole project supports four languages: **Lao (`lo`)**, **English (`en`)**, **Thai (`th`)**
and **Simplified Chinese (`zh`)**. Zod validation messages support all four.

> Before changing anything, read `AGENTS.md`. For UI work also read
> `docs/ui/DYNAMIC-PALETTE-THEME.md`. For any work in `packages/shared/schema` or
> `packages/shared/locale`, follow **`docs/development/SHARED-SCHEMA-LOCALE.md`** (the only
> guide for shared Zod validation and its translated text).

---

## 1. Monorepo layout

```text
mylife-os/
├── apps/
│   ├── mylife-os-web/            # Next.js 16 frontend (App Router)
│   ├── mylife-os-server/         # Bun + Hono + tRPC + Prisma backend
│   └── mylife-os-e2e/            # End-to-end tests of both in Chrome (Playwright)
├── packages/
│   ├── shared/                   # @workspace/shared: schema, locale, utils, env, ...
│   ├── ui/                       # @workspace/ui — shadcn/ui components
│   ├── eslint-config/            # @workspace/eslint-config
│   └── typescript-config/        # @workspace/typescript-config
├── docs/                         # Project documentation
│   ├── architecture/             # Structure, frontend, backend, database, dependencies, decisions
│   ├── features/                 # Specifications: sign-in, accounts and transactions, trash and files
│   ├── development/              # Code quality, shared schema, testing, performance
│   ├── security/                 # Security
│   ├── ui/                       # Palette and theme, accessibility
│   ├── operations/               # Docker, SEO
│   └── archive/                  # Deprecated: kept for history, do not follow
├── scripts/                      # check-rules.ts: broken references in documents, new fixed colors
├── AGENTS.md                     # Main rules for agents, and which document to read
├── CLAUDE.md, .clinerules/, .github/copilot-instructions.md   # Only point to AGENTS.md
├── .github/                      # CI (workflows/ci.yml, actions/setup)
├── docker-compose.yml, docker-compose.local.yml   # See docs/operations/DOCKER.md
├── package.json                  # Root scripts + workspaces
└── turbo.json                    # Turborepo task pipeline
```

### Tooling

| Item | Actual setup |
|---|---|
| Workspaces | Bun workspaces (`apps/*`, `packages/*`) — root `packageManager` is `bun@1.4.4`, lockfile `bun.lock` |
| Runtime / scripts | Bun runs the server and the root scripts |
| Task runner | Turborepo (`build`, `dev`, `lint`, `format`, `typecheck`, `test`) |
| Validation | Zod `3.25.x` (installed at the repo root) |
| TypeScript | `^5`, shared configs in `packages/typescript-config` |

### Root scripts (`package.json`)

```bash
bun run dev            # turbo dev
bun run build          # turbo build
bun run lint           # turbo lint
bun run typecheck      # turbo typecheck
bun run test           # turbo test (server and web)
bun run check:rules    # report broken references in documents and new fixed colors
bun run e2e            # build the web app, then the browser tests
bun run server         # run backend with hot reload (src/server/server.ts)
bun run dev:web        # run frontend
bun run build:server   # prisma generate + bun build backend
bun run build:web      # next build
bun run db:generate    # prisma generate
bun run db:status      # prisma migrate status (only reads)
bun run db:migrate     # prisma migrate dev: CHANGES the database
bun run db:push        # prisma db push: CHANGES the database without a migration, can lose data
bun run db:reset       # prisma migrate reset: DELETES ALL DATA
bun run db:studio      # prisma studio
```

The commands that change the database need approval every time (`AGENTS.md`, section 5).
The `docker:*` commands are in `docs/operations/DOCKER.md`.

---

## 2. Shared package: `packages/shared/`

`packages/shared` is the workspace package **`@workspace/shared`**. It owns its
dependencies (`zod`, `moment`, `@trpc/client`, `react-hot-toast`) and has its own
`typecheck` and `lint` tasks. Both apps list `"@workspace/shared": "*"` in their
`package.json`.

| Import | Resolves to | Defined in |
|---|---|---|
| `@workspace/shared/schema/<module>` | `packages/shared/schema/<module>/index.ts` | `exports` in `packages/shared/package.json`; path alias in web + server `tsconfig.json` |
| `@workspace/shared/locale/<module>` | `packages/shared/locale/<module>/index.ts` | same |
| `@workspace/shared/utils/<file>`, `emoji/<file>`, `env`, `fonts/<file>` | the matching file | same |
| `@/server/*` | `apps/mylife-os-server/src/*` | web + server `tsconfig.json` |

The `tsconfig.json` path alias works the same way as `@workspace/ui/*`: Next.js and
Bun compile the package from source. `bun build` bundles it into `dist/server.js`.
Code in `packages/shared` never imports from `apps/`.

**Convention:** apps import shared validation through the module folder:

```ts
import { zodValidationSignIn } from "@workspace/shared/schema/auth";
import type { Locale } from "@workspace/shared/locale/common";
```

### Contents

```text
packages/shared/
├── locale/<module>/        # ONLY validation text in lo, en, th, zh (no Zod)
├── schema/<module>/        # ONLY Zod validation (no translated text)
├── utils/                  # util.handleError, httpError, helper, secureFile, clientUploadFile, clientIp
├── env/env.ts              # requireEnv / envNumber / envList / envSignatures
├── emoji/mood.constants.ts # MOOD_TYPES, DEFAULT_MOOD
└── fonts/                  # Lao fonts (Phetsarath OT, Saysettha OT)
```

Modules in both `schema/` and `locale/`: `common`, `admin`, `auth`, `chat`, `daily-life`, `dashboard`,
`finance`, `gallery`, `media`, `music`, `personal-growth`, `reports`, `settings`. A module with several
features has one folder per feature in `schema/`. `schema/user`, `locale/user` and `locale/schema` are empty.

File roles, templates for new modules, and the checklist are in
**`docs/development/SHARED-SCHEMA-LOCALE.md`**.

### Current usage of shared schemas

The web app and the server both use every module. The server gives a schema to a procedure with
`.input(...)`; the web app uses it for forms, limits and types.

---

## 3. Zod validation flow (lo + en + th + zh)

```text
locale/<module>/        translated text  →  typed getters
        ↓
schema/<module>/        <module>.variables.ts (fields, per locale, cached)
                        <module>.validate.ts  (request schemas + types)
        ↓
Frontend: zodResolver(schema)        Backend: tRPC .input(schema) / REST parse
```

- Frontend validation is for user experience; the backend always validates again.
- The backend resolves the request locale in
  `apps/mylife-os-server/src/server/trpc/trpc.context.ts` (`getLocale`) and
  stores it on the context as `locale`.
- Full rules: **`docs/development/SHARED-SCHEMA-LOCALE.md`**.

## 4. Frontend: `apps/mylife-os-web`

**Stack:** Next.js 16.4.6 (App Router), React 19, TypeScript, Tailwind CSS v4,
shadcn/ui via `@workspace/ui`, tRPC v11 + @tanstack/react-query,
react-hook-form + `@hookform/resolvers/zod`, next-i18next. The light and dark mode is our own `ThemeProvider`.

```text
apps/mylife-os-web/
├── app/                   # ROUTES ONLY: page.tsx (thin), loading.tsx, layout.tsx, error.tsx
│   ├── (auth)/            # login, login-email-code, login-otp, register, reset-password
│   └── (protected)/       # admin, chat, daily-life, dashboard, finance, gallery, music,
│                          # personal-growth, reports, settings (+ layout.tsx, error.tsx)
├── features/<module>/<feature>/   # components/, hooks/, <feature>.constants|types|utils.ts, index.ts
│                          # other features import only from its index.ts (ESLint checks it)
├── components/            # common/, finance/, music/, layout/, theme/, language/
├── lib/                   # trpc/, auth/, dates/, toast/, i18n/, realtime/, media/, device/, ...
├── config/                # navigation.tsx, constants.ts
├── types/                 # common.types.ts (inferred from shared Zod)
├── locales/<lo|en|th|zh>/ # namespace = path, e.g. daily-life/activities.json
├── theme/palettes.ts
├── hooks/                 # shared hooks
├── proxy.ts               # Addresses with a language (/lo/...), auth route protection, visitor IP, CSP
├── i18n.json
└── tsconfig.json          # aliases: @/*, @workspace/ui/*, @/server/*, @workspace/shared/*
```

Full rules (structure, naming, imports, translations, checklist):
**`docs/architecture/FRONTEND-STRUCTURE.md`**.

- **tRPC client** (`lib/trpc/`): typed by the server `AppRouter`; the provider
  adds device fingerprint, locale, canonical request signing, and SuperJSON.
- **UI translations** live in `apps/mylife-os-web/locales/{lo,en,th,zh}/` (JSON).
  **Validation messages** live in `packages/shared/locale/`. Do not mix them.
- **UI theme:** follow `docs/ui/DYNAMIC-PALETTE-THEME.md` (palette tokens
  `--p-*`, semantic Tailwind classes, light/dark mode).

Commands (inside `apps/mylife-os-web`): `bun run dev`, `bun run build`,
`bun run lint`, `bun run typecheck`, `bun run format`.

Add a shadcn component:

```bash
bunx shadcn@latest add <component-name> -c apps/mylife-os-web
```

---

## 5. Backend: `apps/mylife-os-server`

**Stack:** Bun, Hono 4, tRPC v11 via `@hono/trpc-server`, Prisma 7 +
PostgreSQL (`@prisma/adapter-pg`), `@hono/node-ws`, Upstash Redis,
rate-limiter-flexible.

```text
apps/mylife-os-server/
├── prisma/                # schema.prisma, migrations/
└── src/
    ├── server/
    │   ├── server.ts, app.ts, api.constants.ts
    │   ├── trpc/          # trpc.context.ts (getLocale), trpc.procedures.ts, trpc.router.ts
    │   └── rest/          # rest.procedures.ts, rest.router.ts
    ├── config/            # config.db, config.env, config.origins, config.secureEnv, config.secureHeader
    ├── middleware/        # middleware.http.rateLimit, middleware.rest.auth (tRPC sign-in is in trpc.procedures.ts)
    ├── modules/           # feature modules (below)
    ├── locales/           # server RESPONSE messages (lo/en/th/zh), e.g. auth/, daily-life/
    ├── generated/         # Prisma client output
    ├── interfaces/, lib/, utils/, script/
```

### tRPC procedures (`server/trpc/trpc.procedures.ts`)

- `publicProcedure` — no auth check
- `protectedProcedure` — requires an authenticated session (`isAuthenticated`)
- `guestProcedure` — only for unauthenticated users (`isUnauthenticatedOnly`)
- `permissionProcedure("user:read")` — signed in **and** the role has the permission (`ROLE_PERMISSIONS` in `packages/shared/schema/auth`)

### Feature modules (`src/modules/`)

Most modules follow this shape:

```text
modules/<module>/[<feature>/]
├── trpc/<feature>.router.ts       # procedures: who may call it, and the input schema
├── trpc/<feature>.controller.ts   # calls the service, builds the answer in the user's language
├── <feature>.services.ts          # business rules
├── <feature>.repository.ts        # Prisma / Redis access
├── <feature>.type.ts              # types of the feature
└── *.test.ts                      # next to the file they test
modules/<module>/<module>.utils.ts   # what the features of a module share
```

| Module | Features |
|---|---|
| `admin` | `users` |
| `auth` | one module: `core/`, `rest/`, `trpc/` |
| `chat` | `conversations`, `friends` |
| `daily-life` | `activities`, `journal` |
| `dashboard`, `gallery`, `reports` | one module each |
| `finance` | `accounts`, `attachments` (under `transactions` in the API), `budgets`, `categories`, `contacts`, `debts`, `overview`, `recurring`, `savings`, `transactions` |
| `media` | one module: uploads, private files, downloads |
| `music` | `folders`, `history`, `library`, `playlists`, `songs`, `upload`, `versions` |
| `personal-growth` | `goals`, `habits`, `learning` |
| `settings` | `activity-history`, `backup`, `preferences`, `profile`, `trash` |

### Ways into the server

| Way | Used for |
|---|---|
| tRPC, `<API_PREFIX>/trpc` | Everything the web app does (`server/trpc/trpc.router.ts`) |
| REST, `<API_PREFIX>/auth` | The sign-in operations, the same as in tRPC |
| REST, `/media` | Private photos, videos and songs |
| WebSocket, `/ws` | Live updates and chat, with a one-time ticket |
| `/health`, `/ready` | Checks of the hosting platform |

Only `auth` and `media` have REST routes. The files in the `rest/` folders of other modules are empty.
Do not convert tRPC into REST or the other way round.

### Server locales vs shared locales

- `apps/mylife-os-server/src/locales/` — server response/status messages
  (e.g. "Activity created successfully."). Server-specific.
- `packages/shared/locale/` — Zod validation messages and labels shared with the frontend.

---

## 6. Shared UI: `packages/ui` (`@workspace/ui`)

- shadcn/ui components in `packages/ui/src/components`, hooks in `src/hooks`,
  utils in `src/lib`, global styles in `src/styles`.
- Import: `import { Button } from "@workspace/ui/components/button";`
- Theme tokens and palette rules: `docs/ui/DYNAMIC-PALETTE-THEME.md`.
  Do not modify `globals.css` or `PaletteProvider` without approval.

---

## 7. Environment variables

- Backend: `apps/mylife-os-server/.env`; frontend: `apps/mylife-os-web/.env`.
- Path and version of the API (tRPC and REST): `API_PREFIX` (backend) and `NEXT_PUBLIC_API_PREFIX`
  (frontend). The backend does not start without `API_PREFIX`; the frontend uses `/api/v1` when unset.
  Both must be the same, or nobody can sign in.
- Shared settings that are not secret: `packages/.env`, read by both apps.
- Shared constants in `packages/shared/schema/common/common.constants.ts` read env values
  through `packages/shared/env/env.ts` (file limits, allowed types, Cloudinary
  folder, project name).
- **Never copy secret values into documentation or commits.** Only document
  variable names.

---

## 8. Conventions summary

- Validation: one shared Zod contract in `packages/shared/schema/<module>/`,
  messages in `packages/shared/locale/<module>/`, in `en`, `lo`, `th` and `zh`.
- Types: derived from Zod (`z.infer`); Prisma types stay for database models.
- Imports from shared code: `@workspace/shared/...`.
- Backend always re-validates; authorization and business rules stay in services.
- UI: dynamic palette + light/dark compliance per `docs/ui/DYNAMIC-PALETTE-THEME.md`.
- Preserve existing behavior, exports, API routes, and procedure names unless
  a change is explicitly approved.

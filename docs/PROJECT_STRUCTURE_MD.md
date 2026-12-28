# myLifeOS Project Structure

myLifeOS is a full-stack personal life operating system, built as a monorepo
with one Next.js frontend, one Bun + Hono + tRPC backend, and shared packages.
The whole project supports four languages: **Lao (`lo`)**, **English (`en`)**, **Thai (`th`)**
and **Simplified Chinese (`zh`)**. Zod validation messages support all four.

> Before changing anything, read `AGENTS.md`. For UI work also read
> `docs/DYNAMIC-PALETTE-THEME.md`. For any work in `packages/shared/schema` or
> `packages/shared/locale`, follow **`docs/SHARED-SCHEMA-LOCALE.md`** (the only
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
├── docs/                         # Project documentation and agent prompts
├── AGENTS.md / CLAUDE.md         # Mandatory agent instructions
├── package.json                  # Root scripts + workspaces
└── turbo.json                    # Turborepo task pipeline
```

### Tooling

| Item | Actual setup |
|---|---|
| Workspaces | Bun workspaces (`apps/*`, `packages/*`) — root `packageManager` is `bun@1.4.4`, lockfile `bun.lock` |
| Runtime / scripts | Bun runs the server and the root scripts |
| Task runner | Turborepo (`build`, `dev`, `lint`, `format`, `typecheck`) |
| Validation | Zod `3.25.x` (installed at the repo root) |
| TypeScript | `^5`, shared configs in `packages/typescript-config` |

### Root scripts (`package.json`)

```bash
bun run dev            # turbo dev
bun run build          # turbo build
bun run lint           # turbo lint
bun run typecheck      # turbo typecheck
bun run server         # run backend with hot reload (src/server/server.ts)
bun run dev:web        # run frontend
bun run build:server   # prisma generate + bun build backend
bun run build:web      # next build
bun run db:generate    # prisma generate
bun run db:migrate     # prisma migrate dev
bun run db:push        # prisma db push
bun run db:studio      # prisma studio
```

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
├── locale/                 # ONLY validation text in lo, en, th, zh (no Zod)
│   ├── common/             # Locale type, getter helpers, uuid / sanitize / file text
│   ├── auth/               # auth.locale.validate.ts, index.ts
│   └── daily-life/         # daily-life.locale.activities.ts, daily-life.locale.journal.ts, index.ts
├── schema/                 # ONLY Zod validation (no translated text)
│   ├── common/             # common.constants.ts, common.variables.ts, common.validate.ts, index.ts
│   ├── auth/               # auth.constants.ts, auth.variables.ts, auth.validate.ts, index.ts
│   └── daily-life/
│       ├── activities/     # activities.constants.ts, .variables.ts, .validate.ts, index.ts
│       ├── journal/        # journal.constants.ts, .variables.ts, .validate.ts, index.ts
│       ├── daily-life.variables.ts
│       └── index.ts
├── utils/                  # handleError, httpError, helper, secureFile, clientUploadFile
├── env/env.ts              # requireEnv / envNumber / envList / envSignatures
├── emoji/mood.constants.ts # MOOD_TYPES, DEFAULT_MOOD
└── fonts/                  # Lao fonts (Phetsarath OT, Saysettha OT)
```

File roles, templates for new modules, and the checklist are in
**`docs/SHARED-SCHEMA-LOCALE.md`**.

### Current usage of shared schemas

| Shared schema | Backend | Frontend |
|---|---|---|
| `schema/auth` | tRPC `modules/auth/trpc/auth.router.ts` (`.input(...)`), `auth.controller.ts`, `auth.services.ts`, REST `modules/auth/rest/*` | `features/auth/login/hooks/use-login-form.ts`, `features/auth/login-otp/components/login-otp-form.tsx` |
| `schema/daily-life` | not used yet | not used yet |
| `schema/common` | used by auth / daily-life; `utils/util.secureFile.ts` uses `common.constants` | — |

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
- Full rules: **`docs/SHARED-SCHEMA-LOCALE.md`**.

## 4. Frontend: `apps/mylife-os-web`

**Stack:** Next.js 16.4.6 (App Router), React 19, TypeScript, Tailwind CSS v4,
shadcn/ui via `@workspace/ui`, tRPC v11 + @tanstack/react-query,
react-hook-form + `@hookform/resolvers/zod`, next-themes, next-i18next.

```text
apps/mylife-os-web/
├── app/                   # ROUTES ONLY: page.tsx (thin), loading.tsx, layout.tsx, error.tsx
│   ├── (auth)/            # login, login-email-code, login-otp, register, reset-password
│   └── (protected)/       # admin, chat, daily-life, dashboard, finance, music, personal-growth,
│                          # reports, settings (+ layout.tsx, error.tsx)
├── features/<module>/<feature>/   # components/, hooks/, <feature>.constants|types|utils.ts, index.ts
│                          # other features import only from its index.ts (ESLint checks it)
├── components/            # common/, finance/, music/, layout/, theme/, language/
├── lib/                   # trpc/, auth/, dates/, toast/, i18n/, realtime/, media/, device/, ...
├── config/                # navigation.tsx, constants.ts
├── types/                 # common.types.ts (inferred from shared Zod)
├── locales/<lo|en|th|zh>/ # namespace = path, e.g. daily-life/activities.json
├── theme/palettes.ts
├── hooks/                 # shared hooks
├── proxy.ts               # Locale cookie (NEXT_LOCALE) + auth route protection
├── i18n.json
└── tsconfig.json          # aliases: @/*, @workspace/ui/*, @/server/*, @workspace/shared/*
```

Full rules (structure, naming, imports, translations, checklist):
**`docs/FRONTEND-STRUCTURE.md`**.

- **tRPC client** (`lib/trpc/`): typed by the server `AppRouter`; the provider
  adds device fingerprint, locale, canonical request signing, and SuperJSON.
- **UI translations** live in `apps/mylife-os-web/locales/{lo,en,th,zh}/` (JSON).
  **Validation messages** live in `packages/shared/locale/`. Do not mix them.
- **UI theme:** follow `docs/DYNAMIC-PALETTE-THEME.md` (palette tokens
  `--p-*`, semantic Tailwind classes, light/dark mode).

Commands (inside `apps/mylife-os-web`): `bun run dev`, `bun run build`,
`bun run lint`, `bun run typecheck`, `bun run format`.

Add a shadcn component:

```bash
npx shadcn@latest add <component-name> -c apps/mylife-os-web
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
    │   ├── server.ts, app.ts
    │   ├── trpc/          # trpc.context.ts (getLocale), trpc.procedures.ts, trpc.router.ts
    │   └── rest/          # rest.procedures.ts, rest.router.ts
    ├── config/            # config.db, config.env, config.origins, config.secureEnv, config.secureHeader
    ├── middleware/        # authREST, authtRPC, rateLimiter, refreshToken
    ├── modules/           # feature modules (below)
    ├── locales/           # server RESPONSE messages (lo/en/th/zh), e.g. auth/, daily-life/
    ├── generated/         # Prisma client output
    ├── interfaces/, lib/, utils/, script/
```

### tRPC procedures (`server/trpc/trpc.procedures.ts`)

- `publicProcedure` — no auth check
- `protectedProcedure` — requires an authenticated session (`isAuthenticated`)
- `guestProcedure` — only for unauthenticated users (`isUnauthenticatedOnly`)

### Feature modules (`src/modules/`)

Each module follows the same shape:

```text
modules/<module>/[<sub-module>/]
├── <name>.services.ts     # business logic
├── <name>.repository.ts   # Prisma / Redis access
├── <name>.type.ts         # module types / constants
├── <name>.schema.ts       # currently empty — use packages/shared/schema/<module>/ instead
├── trpc/                  # <name>.router.ts, <name>.controller.ts
└── rest/                  # <name>.router.ts, <name>.controller.ts
```

| Module | Sub-modules |
|---|---|
| `auth` | `core/`, `rest/`, `trpc/`, `auth.lifecycle.test.ts` |
| `daily-life` | `activities`, `journal` |
| `finance` | `accounts`, `budgets`, `categories`, `contacts`, `debts`, `overview`, `savings`, `transactions` |
| `personal-growth` | `goals`, `habits`, `learning` |
| `settings` | `activity-history`, `backup`, `preferences`, `profile` |
| `dashboard`, `reports`, `user` | single module |

REST and tRPC expose the same operations. Do not convert one transport into the other.

### Server locales vs shared locales

- `apps/mylife-os-server/src/locales/` — server response/status messages
  (e.g. "Activity created successfully."). Server-specific.
- `packages/shared/locale/` — Zod validation messages and labels shared with the frontend.

---

## 6. Shared UI: `packages/ui` (`@workspace/ui`)

- shadcn/ui components in `packages/ui/src/components`, hooks in `src/hooks`,
  utils in `src/lib`, global styles in `src/styles`.
- Import: `import { Button } from "@workspace/ui/components/button";`
- Theme tokens and palette rules: `docs/DYNAMIC-PALETTE-THEME.md`.
  Do not modify `globals.css` or `PaletteProvider` without approval.

---

## 7. Environment variables

- Backend: `apps/mylife-os-server/.env`; frontend: `apps/mylife-os-web/.env`.
- Path and version of the API (tRPC and REST): `API_PREFIX` (backend) and `NEXT_PUBLIC_API_PREFIX`
  (frontend). The backend does not start without `API_PREFIX`; the frontend uses `/api/v1` when unset.
  Both must be the same, or nobody can sign in.
- Shared constants in `packages/shared/schema/common/common.constants.ts` read env values
  through `packages/shared/env/env.ts` (file limits, allowed types, Cloudinary
  folder, project name).
- **Never copy secret values into documentation or commits.** Only document
  variable names.

---

## 8. Conventions summary

- Validation: one shared Zod contract in `packages/shared/schema/<module>/`,
  messages in `packages/shared/locale/<module>/`, both `en` and `lo`.
- Types: derived from Zod (`z.infer`); Prisma types stay for database models.
- Imports from shared code: `@workspace/shared/...`.
- Backend always re-validates; authorization and business rules stay in services.
- UI: dynamic palette + light/dark compliance per `docs/DYNAMIC-PALETTE-THEME.md`.
- Preserve existing behavior, exports, API routes, and procedure names unless
  a change is explicitly approved.

# myLifeOS

A personal life operating system: daily life, finances, music, photos, goals and chat in one app.
It works in English, Lao, Thai and Simplified Chinese.

## What is in this repository

| Folder | What it is |
|---|---|
| `apps/mylife-os-web` | The web app (Next.js, tRPC client, Tailwind CSS) |
| `apps/mylife-os-server` | The API (Bun, Hono, tRPC, Prisma, PostgreSQL, WebSocket) |
| `apps/mylife-os-e2e` | Tests of both in a real browser (Playwright) |
| `packages/shared` | Validation (Zod), its messages, and helpers that both apps use |
| `packages/ui` | UI components (shadcn/ui) |
| `packages/eslint-config`, `packages/typescript-config` | Shared configuration |

## Getting started

You need [Bun](https://bun.sh/) 1.4.4, Node.js 20.9 or newer, a PostgreSQL database and an Upstash Redis database.

1. Install the packages: `bun install`
2. Create the env files `packages/.env`, `apps/mylife-os-server/.env` and `apps/mylife-os-web/.env`.
   They are not in Git, and there is no example file. The names are in:
   - `packages/.env`: `.github/actions/setup/action.yml`, with values that work
   - server: `REQUIRED_VARS` in `apps/mylife-os-server/src/config/config.secureEnv.ts`. The server stops and lists what is missing.
   - web: `apps/mylife-os-web/config/env.ts`
3. Create the Prisma client: `bun run db:generate`
4. Create the tables: `bun run db:migrate`. This **changes** the database in `DATABASE_URL`, so check that value first.
5. Start the API with `bun run server` (port from `PORT`), and the web app with `bun run dev:web` (http://localhost:3000).

## Common commands

| Command | Does |
|---|---|
| `bun run typecheck`, `bun run lint`, `bun run test` | The checks of all apps and packages |
| `bun run e2e` | Builds the web app and runs the browser tests |
| `bun run build:server`, `bun run build:web` | Production builds |
| `bun run docker:local:up` | Runs both in Docker on this computer |

`bun run db:reset` deletes all data, and `bun run db:push` can. Do not use them on a database you want to keep.

## Documentation

| Document | About |
|---|---|
| [AGENTS.md](AGENTS.md) | **Start here before you change anything.** Rules, workflow, and which document to read |
| [Project structure](docs/architecture/PROJECT-STRUCTURE.md) | Where everything is |
| [Code quality](docs/development/CODE-QUALITY-STANDARD.md) | How to write code here |
| [Frontend structure](docs/architecture/FRONTEND-STRUCTURE.md) | Folders, names and state of the web app |
| [Backend architecture](docs/architecture/BACKEND-ARCHITECTURE.md) | How the server is built, and how to add an API |
| [Database](docs/architecture/DATABASE-STANDARD.md) | Tables, queries and migrations |
| [Dependency map](docs/architecture/DEPENDENCY-MAP.md) | What else a change can break |
| [Decisions](docs/architecture/DECISIONS.md) | What was decided, and why |
| [Feature specifications](docs/features/README.md) | Rules of sign-in, money, trash and files, each with its test |
| [Security](docs/security/SECURITY-STANDARD.md) | Sign-in, permissions, private files, secrets |
| [Shared schema and locale](docs/development/SHARED-SCHEMA-LOCALE.md) | Validation in four languages |
| [Palette and theme](docs/ui/DYNAMIC-PALETTE-THEME.md) | Colors, light and dark mode |
| [Accessibility and small screens](docs/ui/ACCESSIBILITY-STANDARD.md) | Keyboard, screen readers, contrast, phones |
| [Performance](docs/development/PERFORMANCE-STANDARD.md) | Loading data, lists, images, how to measure |
| [Testing](docs/development/TESTING-STANDARD.md) | Which test for which change |
| [SEO](docs/operations/SEO-STANDARD.md) | Pages for guests, titles, sitemap, crawlers |
| [Docker](docs/operations/DOCKER.md) | Production and local containers, every environment variable |
| [Browser tests](apps/mylife-os-e2e/README.md) | How to run and write them |

## License

Private project - myLifeOS

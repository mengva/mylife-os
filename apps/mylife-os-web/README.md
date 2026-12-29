# mylife-os-web

The web app of myLifeOS: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, tRPC,
TanStack Query, Zustand and next-i18next.

## Documentation

| Document | About |
|---|---|
| [AGENTS.md](../../AGENTS.md) | Rules and workflow. Read it first |
| [Frontend structure](../../docs/architecture/FRONTEND-STRUCTURE.md) | Folders, names, imports, translations, state |
| [Palette and theme](../../docs/ui/DYNAMIC-PALETTE-THEME.md) | Colors, light and dark mode |
| [Shared schema and locale](../../docs/development/SHARED-SCHEMA-LOCALE.md) | Validation of forms |
| [Browser tests](../mylife-os-e2e/README.md) | Tests in a real browser |

## Structure

```text
app/                         routes only (page.tsx renders a feature component)
features/<module>/<feature>/ components/, hooks/, <feature>.constants|types|utils.ts, index.ts
components/                  shared components
lib/                         tRPC, sign-in, dates, translations, media, live updates, ...
config/                      menu, constants, env.ts
locales/<lo|en|th|zh>/       translations
theme/palettes.ts            palettes
proxy.ts                     language, protected pages, visitor IP, Content-Security-Policy
```

## Run it

You need Bun 1.4.4, Node.js 20.9 or newer, a running API, and the env files: see "Getting started" in the
[root README](../../README.md).

| Command (in this folder) | Does |
|---|---|
| `bun run dev` | Development server on http://localhost:3000 |
| `bun run build`, `bun run start` | Production build, and running it |
| `bun run typecheck`, `bun run lint` | Checks |
| `bun test` | Unit tests of helpers and stores. Components are tested in the browser (`bun run e2e` in the root) |
| `bun run format` | Prettier. It changes many files: do not run it during another task |

## Settings

`apps/mylife-os-web/.env` holds the settings, and `config/env.ts` lists and explains them:

| Name | For |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Address of the API |
| `NEXT_PUBLIC_API_URL` | The same; it comes first when both are set |
| `NEXT_PUBLIC_API_PREFIX` | Path of the API. The same value as `API_PREFIX` of the server |
| `NEXT_PUBLIC_SITE_URL` | Address of this site, for search engines |
| `WEB_PROXY_SECRET`, `WEB_TRUST_PROXY` | The visitor's IP in production (`docs/operations/DOCKER.md`) |
| `WEB_CSP_REPORT_ONLY` | Finding a problem with the Content-Security-Policy (`docs/operations/DOCKER.md`) |

Everyone can read a `NEXT_PUBLIC_` value: never put a secret in one. A change needs a new build.

## UI components

They live in `packages/ui/src/components` and are imported from `@workspace/ui`:

```tsx
import { Button } from "@workspace/ui/components/button"
```

Look there first: most components exist. To add one from shadcn/ui, run this in the repository root. It can
overwrite a component that was changed for this project, so check the diff:

```bash
bunx shadcn@latest add <component-name> -c apps/mylife-os-web
```

## License

Private project - myLifeOS

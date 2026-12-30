# Frontend Structure Guide (`apps/mylife-os-web`)

**Status:** Mandatory
**Applies to:** every AI agent and developer who creates or changes code in
`apps/mylife-os-web`.

This is the **only** guide for frontend folder structure and file naming.
Follow it exactly. For UI colors and theme also follow
`docs/ui/DYNAMIC-PALETTE-THEME.md`. For shared Zod validation follow
`docs/development/SHARED-SCHEMA-LOCALE.md`.

---

## 1. Main idea

- `app/` contains **routes only**.
- Feature code lives in `features/<module>/<feature>/`, using the **same module
  and feature names** as `packages/shared/schema/<module>/<feature>` and the
  backend `apps/mylife-os-server/src/modules/<module>/<feature>`.
- Shared, non-feature code lives in `components/`, `lib/`, `config/`, `types/`.

One name = one feature everywhere: `daily-life/activities` is the route
`/daily-life/activities`, the folder `features/daily-life/activities`, the
schema `packages/shared/schema/daily-life/activities`, the server module
`modules/daily-life/activities`, and the translation file
`locales/<locale>/daily-life/activities.json`.

Exceptions today: `gallery/items`, `reports/overview` and `dashboard/overview` belong to the server modules `gallery`,
`reports` and `dashboard`, which have no features. `dashboard/greetings`, `marketing/landing` and `music/player`
exist only in the web app.

---

## 2. Structure

```text
apps/mylife-os-web/
├── app/                              # ROUTES ONLY
│   ├── layout.tsx, page.tsx, error.tsx, not-found.tsx
│   ├── robots.ts, sitemap.ts, manifest.ts, icon.tsx, apple-icon.tsx, opengraph-image.tsx, llms.txt/   # search engines
│   ├── (auth)/<route>/               # page.tsx, loading.tsx
│   └── (protected)/<module>/<feature>/   # page.tsx, loading.tsx (+ layout.tsx)
├── features/                         # feature code (same names as packages/shared/schema)
│   ├── auth/
│   │   ├── login/                    # components/, hooks/, index.ts
│   │   ├── login-email-code/
│   │   ├── login-otp/
│   │   ├── register/
│   │   └── reset-password/
│   ├── admin/                        # users/
│   ├── chat/                         # conversations/, friends/
│   ├── daily-life/                   # activities/, journal/
│   ├── dashboard/                    # greetings/, overview/
│   ├── finance/                      # accounts/, budgets/, categories/, contacts/, debts/, overview/, recurring/, savings/, transactions/
│   ├── gallery/                      # items/
│   ├── marketing/                    # landing/
│   ├── music/                        # folders/ (no page of its own, used by songs and library), history/, library/, player/ (the one music player, mounted by components/layout), playlists/, songs/, upload/, versions/
│   ├── personal-growth/              # goals/, habits/, learning/
│   ├── reports/                      # overview/
│   └── settings/                     # activity-history/, backup/, preferences/, profile/, trash/
├── components/                       # shared components (not tied to one feature)
│   ├── common/                       # page-header, stat-card, empty-state, form-field, loading, load-error, not-found, error-page, section-error, ...
│   ├── finance/                      # everything that shows money: money-text, currency-select, category-color, ...
│   ├── music/                        # shared by the music features: music-cover, music-chip, favorite-button, ...
│   ├── layout/                       # dashboard-layout, guest-layout, auth-shell, app-shell, app-sidebar, app-topbar, mobile-menu, skip-link, module-hub-page
│   ├── theme/                        # palette-provider, theme-provider, palette-picker, theme-switch, appearance-controls
│   └── language/                     # language-select (used by AppearanceControls and the landing page)
├── lib/                              # technical infrastructure
│   ├── trpc/                         # client.ts, provider.tsx, query-client.ts (loading again after a save), use-refresh.ts, types.ts (RouterOutputs), index.ts
│   ├── device/                       # device-crypto.ts, fingerprint.ts
│   ├── auth/                         # use-can.ts (permissions), user-auth-context.ts, session-state.ts, use-start-session.ts (after every sign-in), saved-appearance.ts, remember-me.ts, password-strength.ts
│   ├── store/                        # user-store.ts: Zustand stores that are emptied at sign-in (see section 8)
│   ├── theme/                        # theme-values.ts (theme in the account <-> ThemeProvider)
│   ├── layout/                       # sidebar-store.ts (collapsed or open, saved in the browser)
│   ├── emoji/                        # insert-emoji.ts
│   ├── realtime/                     # realtime-client.ts, use-realtime.ts (live updates)
│   ├── toast/                        # run-with-toast.ts, action-toast.tsx
│   ├── finance/                      # finance-format.ts, exchange-rate.ts, money-input.ts, ...
│   ├── music/                        # music-format.ts, use-favorite-song.ts
│   ├── seo/                          # metadata.ts, site.ts, json-ld.tsx, brand-image.tsx
│   ├── dev/                          # dev-server.ts
│   ├── api-url/                      # api-url.js (+ .d.ts, test) — also used by next.config.js
│   ├── client-ip/                    # client-ip.ts: sends the visitor's IP to the API, used by proxy.ts
│   ├── security-headers/             # content-security-policy.ts (used by proxy.ts), static-headers.js (+ .d.ts, used by next.config.js)
│   ├── media/                        # upload-to-storage.ts (send a file to the URL the API signed), use-image-upload.ts (sign + upload), visual-files.ts (rules for photos and videos), use-expiring-link.ts (private links), use-download.ts (save a private file on the device)
│   ├── test-env/                     # test-env-preload.ts: `bun test` never sees the real .env (bunfig.toml)
│   ├── dates/                        # date-settings.ts, dates.ts (days, clock and texts for the user), use-date-settings.ts
│   └── i18n/                         # resources.ts, languages.ts (names, cookie), use-app-locale.ts, intl-format.ts (dates, numbers), format-minutes.ts ("3h 20m")
├── config/
│   ├── navigation.tsx                # sidebar/topbar menu definition
│   ├── constants.ts                  # app constants (AUTH_TOKEN_NAME, ...)
│   └── env.ts                        # settings from .env (read them here, not from process.env)
├── types/
│   └── common.types.ts               # shared frontend types (inferred from shared Zod where possible)
├── locales/<lo|en|th|zh>/            # UI translation JSON (see section 6)
├── theme/palettes.ts                 # palette definitions (do not change without approval)
├── hooks/                            # shared hooks (@/hooks): use-countdown, use-debounced-value, use-error-id, use-mounted
└── proxy.ts                          # locale + auth route protection, visitor IP, Content-Security-Policy
```

---

## 3. A feature folder

```text
features/<module>/<feature>/
├── components/
│   ├── <feature>-page.tsx        # the page body ("use client" if needed)
│   └── <thing>.tsx               # other components, kebab-case
├── hooks/
│   └── use-<thing>.ts            # state and API calls (tRPC, see section 8)
├── data/                         # optional: large static data (e.g. mood catalog)
├── <feature>.constants.ts        # constants, translation namespace
├── <feature>.types.ts            # types for this feature
├── <feature>.utils.ts            # pure helpers
├── <feature>.store.ts            # optional: Zustand store (see section 8)
└── index.ts                      # public API of the feature
```

Example (real): `features/daily-life/activities/`

```text
components/activities-page.tsx, activity-card.tsx, activity-category-dialog.tsx,
           activity-dialog.tsx, activity-filters.tsx, activity-summary.tsx, week-strip.tsx
hooks/use-activities.ts
activities.constants.ts, activities.types.ts, activities.utils.ts
index.ts
```

Only create files that have real content.

---

## 4. Routes stay thin

`page.tsx` only names the page and renders the feature page. No state, no data fetching, no UI
logic in `app/`. The title comes from the menu (`config/navigation.tsx`): `docs/operations/SEO-STANDARD.md`, section 4.

```tsx
// app/(protected)/daily-life/activities/page.tsx
import { ActivitiesPage } from "@/features/daily-life/activities"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/daily-life/activities")

export default function Page() {
  return <ActivitiesPage />
}
```

```ts
// features/daily-life/activities/index.ts
export { default as ActivitiesPage } from "./components/activities-page"
export * from "./activities.types"
```

Other files of `app/`:

- **The page of a menu group** (`/finance`, `/music`, ...) is
  `<ModuleHubPage href="/finance" />`. Its cards come from `config/navigation.tsx`, so a new
  page appears there and in the sidebar at once.
- **`error.tsx`** gets `{ error, retry }` from Next.js and passes both on. `app/(protected)/error.tsx`
  replaces only the page, so the menu stays; `app/error.tsx` replaces the whole screen.
- **Data that could not be loaded** is `<LoadError message={t("error.load")} onRetry={...} />` from
  `components/common/load-error.tsx`, or `EmptyState` with a retry button: never a message alone, and never
  an empty form that would replace what is saved.
- **Links are typed** (`typedRoutes`): `<Link href>` and `router.push()` to a page that does not
  exist fail the typecheck. Give a variable or property with a link the type `Route` from `next`.
- Do not add empty placeholder pages.

---

## 5. Naming rules

| Item | Rule | Example |
|---|---|---|
| Files and folders | kebab-case | `journal-editor-card.tsx` |
| Hooks folder | always `hooks/` (plural) | `hooks/use-goals.ts` |
| Hook files | `use-<name>.ts` | `use-login-form.ts` |
| Feature files | `<feature>.<role>.ts` | `goals.constants.ts`, `goals.types.ts` |
| Zustand stores | `<feature>.store.ts` in a feature, `lib/<topic>/<name>-store.ts` when shared; the hook is `use<Name>Store` | `lib/layout/sidebar-store.ts` → `useSidebarStore` |
| Page component file | `<feature>-page.tsx` | `goals-page.tsx` |
| Components (exports) | PascalCase | `export function GoalCard()` |

Do not use `interface.ts`, `lib/` inside a feature, `hook/`, PascalCase file
names, or double extensions (`.ts.ts`).

---

## 6. Imports

| From | Use |
|---|---|
| Inside the same feature | relative: `../goals.types`, `./goal-card` |
| Shared code | alias `@/`: `@/components/common/loading`, `@/lib/trpc/client` |
| A feature from a route or from another feature | the feature barrel: `@/features/<module>/<feature>` |
| Shared validation / locale | `@workspace/shared/schema/<module>`, `@workspace/shared/locale/common` |
| Root config files (`next.config.js`, `proxy.ts`) | relative paths (Node does not know `@/`) |

ESLint (`eslint.config.js`) refuses:

- a file inside another feature (`@/features/chat/conversations/conversations.links`): export it from
  the `index.ts` of that feature;
- a feature in `lib/`, `hooks/`, `config/` or `components/` (only `components/layout` may use features):
  move what both need to `lib/` or `components/`;
- anything from `app/`, and anything but types from the server (`@/server/...`).

Code for one module (`components/finance`, `lib/finance`) is for what belongs to that module. Something
every module can use goes to `components/common` or to `lib/` under its own name. Do not leave a file
behind that only exports from the new place.

`package.json` says that no file of the app does something just by being imported (`sideEffects`). The
build relies on it to leave out what a page does not use of a barrel, so do not write such files.

---

## 7. Translations (lo + en + th + zh)

- The namespace name is the JSON path under `locales/<locale>/` (matches `i18n.json`).
  Examples (the full list is in `lib/i18n/resources.ts`):

| Namespace | File |
|---|---|
| `translation` (default) | `locales/<locale>/translation.json` |
| `layout/sidebar` | `locales/<locale>/layout/sidebar.json` |
| `layout/topbar` | `locales/<locale>/layout/topbar.json` |
| `auth/login` | `locales/<locale>/auth/login.json` |
| `auth/login-otp` | `locales/<locale>/auth/login-otp.json` |
| `daily-life/activities` | `locales/<locale>/daily-life/activities.json` |
| `daily-life/journal` | `locales/<locale>/daily-life/journal.json` |
| `personal-growth/goals` | `locales/<locale>/personal-growth/goals.json` |

- Adding a namespace: create the file in **all four** of `lo/`, `en/`, `th/` and `zh/`
  (Simplified Chinese) with the same keys, then register it in `lib/i18n/resources.ts`.
  `lib/i18n/resources.test.ts` fails when a file, key or placeholder is missing.
- A page carries only the texts of the current language (`app/layout.tsx`). To change the
  language use `useChangeLanguage(LOCALE_COOKIE)`, never `i18n.changeLanguage` alone: it
  also loads the texts of the new language.
- Use it: `const { t } = useT("daily-life/activities")`. Keep the namespace in
  `<feature>.constants.ts` (e.g. `export const NS = "daily-life/activities"`).
- Never keep `copy = { en: {...}, lo: {...} }` objects or `language === "lo" ? ... : ...`
  ternaries in components; put the text in `locales/` and use `t()`.
  Interpolate values with `{{name}}`, e.g. `"resendWait": "Resend in {{seconds}}s"`.
- UI text goes in `locales/`. **Validation messages** go in
  `packages/shared/locale/` (see `docs/development/SHARED-SCHEMA-LOCALE.md`). Do not mix them.
- For a locale type use `Locale` from `@workspace/shared/locale/common`; do not
  write `"lo" | "en"` again. The current one is `useAppLocale()`; the Intl name for
  dates and numbers is `intlLocale(locale)` from `@/lib/i18n/intl-format`.
- Dates follow the user's **time zone, date format and first day of the week**
  (Settings > Preferences). Always use `@/lib/dates/dates`: `todayDateOnly()` for today,
  `dayKey()` / `clockTime()` for a moment, `momentOf()` for a picked day and time,
  `startOfWeek()` for weeks, `formatDateOnly()` / `formatDateTime()` for texts. Never read the
  device clock with `getDate()`, `getHours()` or `getTimezoneOffset()`, and never cut a
  timestamp with `slice(0, 10)`: that is the day in UTC, not the user's.

---

## 8. Types, validation, data

- Types that match a shared Zod schema are inferred from it
  (`types/common.types.ts`: `UserRoleDto`, `FilterDto`, `FileDto`).
- Forms validate with the shared schema:
  `zodResolver(get<Feature>Validation(locale).zodValidation<Action>)` from
  `@workspace/shared/schema/<module>`.
- Types of API answers: `RouterOutputs["app"]["finance"]["accounts"]["list"]` from `@/lib/trpc/types`.
- After a save, use `useRefresh()` from `@/lib/trpc/use-refresh`:
  `const { finance: onSuccess } = useRefresh()`. It also refreshes the dashboard and the reports, which
  add up the other modules. A module without an entry there refreshes itself, and those two when they show it.
- Every way to sign in calls `useStartSession()` with the device id of the answer, before it opens the
  dashboard. It saves that id, makes sure that the next person in the same tab never sees the data of the one
  before, and uses the saved language and theme on a browser that is new to this user.
- API calls go through tRPC (`@/lib/trpc/client`), which adds the device
  signature, locale and SuperJSON. Do not call `fetch` directly in new code.

### Where state lives

| State | Use |
|---|---|
| Data from the API | tRPC / TanStack Query. Never copy it into a store. |
| A form | react-hook-form with the shared schema |
| A filter or tab that a link must keep | the URL (`useSearchParams`) |
| One component, or a parent and its children | `useState` |
| UI state that distant components share, or that must outlive a page | a **Zustand** store |

Rules for Zustand (the only state library; do not add Recoil, which does not work with React 19, Redux or Jotai):

- Something of the signed-in user in it: make it with `createUserStore()` from `@/lib/store/user-store`.
  It is emptied at every sign-in. Do not save such a store in the browser.
- A setting of the screen or the browser: `create()` with `persist`, like `lib/layout/sidebar-store.ts`.
  Save only the values (`partialize`) and check what comes back (`merge`).
- Read one value at a time: `useSidebarStore((state) => state.collapsed)`, never the whole store.
- Change a store only in the browser (events, effects), never while rendering: on the server one store
  serves every visitor.
- The palette, light/dark mode, language and session keep their own providers. Do not move them to a store.

---

## 9. UI

Follow `docs/ui/DYNAMIC-PALETTE-THEME.md`: semantic Tailwind classes and `--p-*`
variables, light/dark mode, palette switching, Lao/English fonts
(Thai and Chinese use the fonts of the device). Ask before a delete with `ConfirmDialog` from
`@workspace/ui/components/confirm-dialog`, never with `window.confirm`. Do not change
`globals.css`, `PaletteProvider` or `theme/palettes.ts` without approval.

---

## 10. Known issues (not fixed yet — do not copy these patterns)

- `features/daily-life/journal/data/mood-catalog.ts` still exports old, hand-written
  `MoodType` (8 values) and `JournalEntry` types. Use the ones in `journal.types.ts`,
  which follow the shared `MOOD_TYPES` and the tRPC output.

---

## 11. Checklist

- [ ] New route: only `page.tsx` / `loading.tsx` in `app/`, page has its title and renders a feature component.
- [ ] Feature code in `features/<module>/<feature>/` with the same names as `packages/shared/schema`.
- [ ] kebab-case files, `hooks/` plural, `<feature>.<role>.ts` names.
- [ ] Imports: relative inside the feature, `@/` across folders, barrel from routes and other features.
- [ ] After a save: `useRefresh()`.
- [ ] Zustand only for shared UI state; `createUserStore()` when it holds something of the user.
- [ ] Translations in `lo`, `en`, `th` and `zh`, namespace = file path, registered in `lib/i18n/resources.ts`.
- [ ] Types inferred from shared Zod / tRPC where possible; `Locale` from shared locale.
- [ ] Dynamic palette + light/dark compliance.
- [ ] `bun run typecheck`, `bun run lint`, `bun test`, `bun run build` pass in `apps/mylife-os-web`.

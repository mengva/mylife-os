# Frontend Structure Guide (`apps/mylife-os-web`)

**Status:** Mandatory
**Applies to:** every AI agent and developer who creates or changes code in
`apps/mylife-os-web`.

This is the **only** guide for frontend folder structure and file naming.
Follow it exactly. For UI colors and theme also follow
`docs/DYNAMIC-PALETTE-THEME.md`. For shared Zod validation follow
`docs/SHARED-SCHEMA-LOCALE.md`.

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

---

## 2. Structure

```text
apps/mylife-os-web/
├── app/                              # ROUTES ONLY
│   ├── layout.tsx, page.tsx, error.tsx, not-found.tsx
│   ├── (auth)/<route>/               # page.tsx, loading.tsx
│   └── (protected)/<module>/<feature>/   # page.tsx, loading.tsx (+ layout.tsx)
├── features/                         # feature code (same names as packages/shared/schema)
│   ├── auth/
│   │   ├── login/                    # components/, hooks/, index.ts
│   │   ├── login-otp/
│   │   ├── register/                 # hooks/ (placeholder)
│   │   ├── reset-password/           # hooks/ (placeholder)
│   │   └── verify-otp/               # hooks/ (placeholder)
│   ├── daily-life/
│   │   ├── activities/
│   │   └── journal/
│   ├── personal-growth/
│   │   └── goals/
│   └── settings/
│       └── activity-history/
├── components/                       # shared components (not tied to one feature)
│   ├── common/                       # loading, my-life-os-logo, not-found
│   ├── layout/                       # dashboard-layout, app-shell, app-sidebar, app-topbar
│   ├── theme/                        # palette-provider, theme-provider, palette-picker, theme-switch
│   └── language/                     # language-select (used by AppearanceControls and the landing page)
├── lib/                              # technical infrastructure
│   ├── trpc/                         # client.ts, provider.tsx, query-client.ts (loading again after a save), index.ts
│   ├── device/                       # device-crypto.ts, fingerprint.ts
│   ├── api-url/                      # api-url.js (+ .d.ts, test) — also used by next.config.js
│   ├── client-ip/                    # client-ip.ts: sends the visitor's IP to the API, used by proxy.ts
│   ├── security-headers/             # content-security-policy.ts (used by proxy.ts), static-headers.js (+ .d.ts, used by next.config.js)
│   ├── media/                        # upload-to-storage.ts (send a file to the URL the API signed), use-image-upload.ts (sign + upload)
│   ├── test-env/                     # test-env-preload.ts: `bun test` never sees the real .env (bunfig.toml)
│   ├── dates/                        # date-settings.ts, dates.ts (days, clock and texts for the user), use-date-settings.ts
│   └── i18n/                         # resources.ts, languages.ts (names, cookie), use-app-locale.ts, intl-format.ts (dates, numbers), format-minutes.ts ("3h 20m")
├── config/
│   ├── navigation.tsx                # sidebar/topbar menu definition
│   └── constants.ts                  # app constants (AUTH_TOKEN_NAME, ...)
├── types/
│   └── common.types.ts               # shared frontend types (inferred from shared Zod where possible)
├── locales/<lo|en|th|zh>/            # UI translation JSON (see section 6)
├── theme/palettes.ts                 # palette definitions (do not change without approval)
├── hooks/                            # shadcn hooks alias (@/hooks)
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
│   └── use-<thing>.ts
├── data/                         # optional: large static data (e.g. mood catalog)
├── <feature>.api.ts              # API calls for this feature
├── <feature>.constants.ts        # constants, translation namespace
├── <feature>.types.ts            # types for this feature
├── <feature>.utils.ts            # pure helpers
└── index.ts                      # public API of the feature
```

Example (real): `features/daily-life/activities/`

```text
components/activities-page.tsx, activity-card.tsx, activity-dialog.tsx,
           activity-filters.tsx, activity-summary.tsx, week-strip.tsx
hooks/use-activities.ts
activities.api.ts, activities.constants.ts, activities.types.ts, activities.utils.ts
index.ts
```

Only create files that have real content.

---

## 4. Routes stay thin

`page.tsx` only renders the feature page. No state, no data fetching, no UI
logic in `app/`.

```tsx
// app/(protected)/daily-life/activities/page.tsx
import { ActivitiesPage } from "@/features/daily-life/activities"

export default function Page() {
  return <ActivitiesPage />
}
```

```ts
// features/daily-life/activities/index.ts
export { default as ActivitiesPage } from "./components/activities-page"
export * from "./activities.types"
```

Small placeholder pages (e.g. finance stubs) may stay in `app/` until the
feature gets real components; when it does, move it to `features/`.

---

## 5. Naming rules

| Item | Rule | Example |
|---|---|---|
| Files and folders | kebab-case | `journal-editor-card.tsx` |
| Hooks folder | always `hooks/` (plural) | `hooks/use-goals.ts` |
| Hook files | `use-<name>.ts` | `use-login-form.ts` |
| Feature files | `<feature>.<role>.ts` | `goals.api.ts`, `goals.types.ts` |
| Page component file | `<feature>-page.tsx` | `goals-page.tsx` |
| Components (exports) | PascalCase | `export function GoalCard()` |

Do not use `interface.ts`, `lib/` inside a feature, `hook/`, PascalCase file
names, or double extensions (`.ts.ts`).

---

## 6. Imports

| From | Use |
|---|---|
| Inside the same feature | relative: `../goals.types`, `./goal-card` |
| Another feature / shared code | alias `@/`: `@/components/common/loading`, `@/lib/trpc/client` |
| A feature from a route | the feature barrel: `@/features/<module>/<feature>` |
| Shared validation / locale | `@workspace/shared/schema/<module>`, `@workspace/shared/locale/common` |
| Root config files (`next.config.js`, `proxy.ts`) | relative paths (Node does not know `@/`) |

---

## 7. Translations (lo + en + th + zh)

- The namespace name is the JSON path under `locales/<locale>/` (matches `i18n.json`):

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
  `packages/shared/locale/` (see `docs/SHARED-SCHEMA-LOCALE.md`). Do not mix them.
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
- API calls go through tRPC (`@/lib/trpc/client`), which adds the device
  signature, locale and SuperJSON. Do not call `fetch` directly in new code.

---

## 9. UI

Follow `docs/DYNAMIC-PALETTE-THEME.md`: semantic Tailwind classes and `--p-*`
variables, light/dark mode, palette switching, Lao/English fonts
(Thai and Chinese use the fonts of the device). Do not change
`globals.css`, `PaletteProvider` or `theme/palettes.ts` without approval.

---

## 10. Known issues (not fixed yet — do not copy these patterns)

- `features/daily-life/activities/activities.api.ts` and
  `features/personal-growth/goals/goals.api.ts` use `fetch` directly (TODO),
  bypassing the tRPC client (device signature, locale, SuperJSON).
- `features/daily-life/journal/journal.types.ts` `MoodType` has 25 values, but
  21 of them do not exist in the shared `MOOD_TYPES` / Prisma `MoodType` enum.
  The backend will reject those moods.
- `Activity`, `Goal`, `JournalEntry` types are written by hand; they should be
  inferred from tRPC router outputs once the backend procedures exist.
- Activities / journal / goals forms do not use the shared daily-life schemas yet.
- `features/auth/register`, `reset-password`, `verify-otp` only contain empty hook
  placeholders; their pages are stubs.

---

## 11. Checklist

- [ ] New route: only `page.tsx` / `loading.tsx` in `app/`, page renders a feature component.
- [ ] Feature code in `features/<module>/<feature>/` with the same names as `packages/shared/schema`.
- [ ] kebab-case files, `hooks/` plural, `<feature>.<role>.ts` names.
- [ ] Imports: relative inside the feature, `@/` across folders, barrel from routes.
- [ ] Translations in `lo`, `en`, `th` and `zh`, namespace = file path, registered in `lib/i18n/resources.ts`.
- [ ] Types inferred from shared Zod / tRPC where possible; `Locale` from shared locale.
- [ ] Dynamic palette + light/dark compliance.
- [ ] `npx tsc --noEmit`, `npx eslint .`, `npx next build` pass in `apps/mylife-os-web`.

# Shared Schema & Locale Guide (Zod, en + lo + th + zh)

**Status:** Mandatory
**Applies to:** every AI agent and developer who creates or changes anything in
`packages/shared/schema/` or `packages/shared/locale/`.

This is the **only** guide for shared validation. Follow it exactly. Do not
invent a different structure, file name, or localization mechanism.

---

## 1. Goal

Write each validation contract **once** in `packages/shared/schema/<module>/` and
use the **same** schema in:

- **Frontend** (`apps/mylife-os-web`): form validation with `zodResolver`, for user experience.
- **Backend** (`apps/mylife-os-server`): tRPC `.input(...)` / REST parsing, the real security boundary.

All user-facing validation text exists in **English (`en`), Lao (`lo`), Thai (`th`)
and Simplified Chinese (`zh`)** in `packages/shared/locale/<module>/`. The same four
languages are used for the server messages and emails in `apps/mylife-os-server/src/locales/`.

The backend always validates again. Authorization, ownership and business rules
stay in backend services; Zod does not replace them.

---

## 2. Two folders, two jobs

| Folder | Contains ONLY | Must NEVER contain |
|---|---|---|
| `packages/shared/locale/` | en + lo + th + zh messages and labels, typed getters | Zod, validation logic, business logic |
| `packages/shared/schema/` | Zod schemas, plain validation constants, inferred types | translated text tables, React, Next.js, Hono, Prisma, DB access, auth logic |

Every module folder in `schema/` has a folder **with the same name** in `locale/`.

---

## 3. Current structure

Modules in both folders: `common`, `admin`, `auth`, `chat`, `daily-life`, `dashboard`, `finance`, `gallery`,
`media`, `music`, `personal-growth`, `reports`, `settings`.

```text
packages/shared/
├── locale/
│   ├── common/
│   │   ├── common.locale.type.ts        # Locale = "lo" | "en" | "th" | "zh"  (the only locale type)
│   │   ├── common.locale.constants.ts   # LOCALES, resolveLocale, createValidationLocale, createMessageGetter,
│   │   │                                # createLabelGetter, interpolateValidationMessage
│   │   ├── common.locale.uuid.ts        # UUID_LABEL_KEYS + UUID labels/messages
│   │   ├── common.locale.sanitize.ts    # no-HTML / no-link messages
│   │   ├── common.locale.file.ts        # file upload messages
│   │   └── index.ts
│   └── <module>/                        # <module>.locale.validate.ts, or one file per feature, + index.ts
└── schema/
    ├── common/
    │   ├── common.constants.ts          # regex, file limits/types, Cloudinary, PROJECT_NAME, MAX_TZ_OFFSET_MS
    │   ├── common.variables.ts          # zodSanitizeInput, zodForbidHtml, zodLimitedList, isValidMagicBytes,
    │   │                                # buildPastOrTodayDateSchema, zodValidationUserEnum, UUID schemas
    │   ├── common.validate.ts           # file, files, filter (page/limit), orderBy
    │   └── index.ts
    └── <module>/                        # the shape depends on its features:
```

| Shape of `schema/<module>/` | Modules |
|---|---|
| Four files directly in the folder | `auth`, `dashboard`, `gallery`, `media`, `reports` |
| One folder per feature, each with the four files | `admin`, `chat`, `music` |
| The same, plus `<module>.constants.ts` / `<module>.variables.ts` for what the features share | `finance`, `personal-growth`, `settings`, `daily-life` (only `.variables.ts`) |

`finance/overview` has only a `.validate.ts`. Leave out a file that would be empty.

`schema/user`, `locale/user` and `locale/schema` are empty folders. Do not use them: the fields of a user are in
`auth` and `settings/profile`.

---

## 4. File roles (mandatory naming)

File names always start with the module (or feature) name. Only `index.ts` has
no prefix.

### `schema/<module>/`

| File | Contains | Example |
|---|---|---|
| `<module>.constants.ts` | Plain values and helpers. **No Zod, no translated text.** | `PASSWORD_MIN_LENGTH = 12`, `ACTIVITY_NAME_MAX_LENGTH = 120`, `normalizeLaoMobile()` |
| `<module>.variables.ts` | **Field** schemas, one rule per field, built per locale and cached, plus English exports | `zodValidationEmail`, `zodValidationActivityName` |
| `<module>.validate.ts` | **Request** schemas (`z.object`) that combine field schemas, cross-field refinements, `z.infer` types | `zodValidationSignIn`, `ZodValidationSignIn` |
| `index.ts` | `export *` from the three files above | — |

### `locale/<module>/`

| File | Contains |
|---|---|
| `<module>.locale.validate.ts` | en + lo + th + zh messages and labels for the whole module, plus getters |
| `<module>.locale.<feature>.ts` | Same, one file per feature when a module has features (e.g. `daily-life.locale.journal.ts`) |
| `index.ts` | re-exports; alias getter names when several files export the same name |

### Modules with features

When a module has several features (like `daily-life` → `activities`, `journal`):

- `schema/<module>/<feature>/` gets the four files: `<feature>.constants.ts`,
  `<feature>.variables.ts`, `<feature>.validate.ts`, `index.ts`.
- `locale/<module>/` gets one file per feature: `<module>.locale.<feature>.ts`.
- `schema/<module>/index.ts` re-exports every feature folder.

---

## 5. How to import

Apps import shared code **only through the module folder** (its `index.ts`),
through the workspace package `@workspace/shared`:

```ts
import { zodValidationSignIn } from "@workspace/shared/schema/auth";
import { getDailyLifeJournalValidation } from "@workspace/shared/schema/daily-life";
import { zodValidationFilter, zodValidationUuid } from "@workspace/shared/schema/common";
import type { Locale } from "@workspace/shared/locale/common";
```

- Do not import inner files (`.../auth/auth.validate`) from the apps.
- Do not create a new alias or package name.
- Inside `packages/shared`, use relative imports to the exact file (e.g.
  `../common/common.variables`) to avoid circular imports through `index.ts`.
- Code in `packages/shared` never imports from `apps/`: the apps depend on the
  package, not the other way round.
- A new dependency of shared code goes in `packages/shared/package.json`.

---

## 6. Adding validation for a new module (step by step)

Example: module `finance`, feature `accounts`. Use a feature folder only if the
module has more than one feature; otherwise put the four files directly in
`schema/<module>/`.

### Step 0 — Search first

Search `packages/shared/schema` and `packages/shared/locale` for the field name,
label key and message key. Reuse what exists:

- IDs → UUID schemas in `schema/common/common.variables.ts`. If the ID key is
  missing, add it to `UUID_LABEL_KEYS` in `locale/common/common.locale.uuid.ts`
  (plus its Lao, Thai and Chinese names) and its English export in `common.variables.ts`.
- Files, pagination, sort order → `schema/common/common.validate.ts`.
- HTML/link sanitizing → `zodSanitizeInput` from `schema/common/common.variables.ts`. It refuses
  `<`, `>` and links, and is the default for every text input.
- Text where links are allowed → `zodForbidHtml` from the same file. It refuses only `<` and `>`.
  Use it only when users are meant to share links (today: chat messages).
- A list → `zodLimitedList(z.array(item), MAX, message)` from the same file, not `.max()` on the array. It checks the
  length before the items. `app.longLists.test.ts` in the server fails when a list of the API does not use it.
- Date "not in the future" → `buildPastOrTodayDateSchema` from `schema/common/common.variables.ts`.
- Email, password, phone, OTP, names → `schema/auth/auth.variables.ts`.

Never copy a validation chain or a translation table.

### Step 1 — Locale text: `locale/finance/finance.locale.accounts.ts`

```ts
import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

const en = {
    required: "{label} is required",
    tooLong: "{label} is too long",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຍາວເກີນໄປ",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    tooLong: "{label}ยาวเกินไป",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    tooLong: "{label}过长",
};

const enLabels = {
    accountName: "Account name",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    accountName: "ຊື່ບັນຊີ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    accountName: "ชื่อบัญชี",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    accountName: "账户名称",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
```

Then `locale/finance/index.ts`:

```ts
export {
    getValidationMessage as getAccountsValidationMessage,
    getValidationLabel as getAccountsValidationLabel,
    type ValidationMessageKey as AccountsValidationMessageKey,
    type ValidationLabelKey as AccountsValidationLabelKey,
} from "./finance.locale.accounts";
```

Rules:
- `en` is the source table. `lo`, `th` and `zh` are typed `Record<Key, string>`, so a missing key is a type error.
- Placeholders (`{label}`, `{min}`, `{max}`, `{types}`) must be identical in every language.
  `apps/mylife-os-server/src/locales/locales.test.ts` checks keys, placeholders and scripts of all tables.
- Chinese is Simplified (zh-CN). Thai and Chinese put no space between `{label}` and the text around it.
- Always use `createValidationLocale` (or `createMessageGetter` / `createLabelGetter`). Do not hand-write getters.

### Step 2 — Constants: `schema/finance/accounts/accounts.constants.ts`

```ts
// Plain values for finance accounts validation (no Zod, no translated text).
export const ACCOUNT_NAME_MAX_LENGTH = 120;
```

### Step 3 — Field schemas: `schema/finance/accounts/accounts.variables.ts`

```ts
import { z } from "zod";
import {
    getAccountsValidationLabel,
    getAccountsValidationMessage,
    type AccountsValidationLabelKey,
    type AccountsValidationMessageKey,
} from "../../../locale/finance";
import type { Locale } from "../../../locale/common/common.locale.type";
import { zodSanitizeInput } from "../../common/common.variables";
import { ACCOUNT_NAME_MAX_LENGTH } from "./accounts.constants";

const buildAccountsValidation = (locale: Locale) => {
    const msg = (key: AccountsValidationMessageKey, params?: Record<string, string | number>) =>
        getAccountsValidationMessage(locale, key, params);
    const lbl = (key: AccountsValidationLabelKey) => getAccountsValidationLabel(locale, key);

    const zodValidationAccountName = zodSanitizeInput(lbl("accountName"), locale)(
        z.string()
            .trim()
            .min(1, msg("required", { label: lbl("accountName") }))
            .max(ACCOUNT_NAME_MAX_LENGTH, msg("tooLong", { label: lbl("accountName") }))
    );

    return { zodValidationAccountName };
};

export type AccountsValidation = ReturnType<typeof buildAccountsValidation>;

const accountsValidationCache = new Map<Locale, AccountsValidation>();

/** Returns the account field schemas for a locale. Built once per locale, then cached. */
export const getAccountsValidation = (locale?: Locale): AccountsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = accountsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildAccountsValidation(resolved);
        accountsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// Backward-compatible exports (English)
const defaultSchemas = getAccountsValidation("en");
export const zodValidationAccountName = defaultSchemas.zodValidationAccountName;
```

Rules:
- One base rule per field. Derive variants (`.optional()`, `.default()`) from it; never copy the chain.
- Always pass `locale` to `zodSanitizeInput` / `zodForbidHtml` so the message is translated.

### Step 4 — Request schemas: `schema/finance/accounts/accounts.validate.ts`

```ts
import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getAccountsValidation } from "./accounts.variables";
import { zodValidationFinanceAccountId } from "../../common/common.variables";

export const getFinanceAccountsValidation = (locale?: Locale) => {
    const { zodValidationAccountName } = getAccountsValidation(locale);

    return {
        zodValidationCreateAccount: z.object({
            name: zodValidationAccountName,
        }),
        zodValidationUpdateAccount: z.object({
            name: zodValidationAccountName.optional(),
        }).strict(),
        zodValidationDeleteAccount: z.object({
            accountId: zodValidationFinanceAccountId,
        }),
    };
};

const defaults = getFinanceAccountsValidation("en");

export const zodValidationCreateAccount = defaults.zodValidationCreateAccount;
export const zodValidationUpdateAccount = defaults.zodValidationUpdateAccount;
export const zodValidationDeleteAccount = defaults.zodValidationDeleteAccount;

export type ZodValidationCreateAccount = z.infer<typeof zodValidationCreateAccount>;
export type ZodValidationUpdateAccount = z.infer<typeof zodValidationUpdateAccount>;
export type ZodValidationDeleteAccount = z.infer<typeof zodValidationDeleteAccount>;
```

Rules:
- Use separate create / update / delete / filter schemas when the rules differ.
- Cross-field rules (e.g. password confirmation) go here; their message comes from the locale file.
- Use `z.input` / `z.output` when transforms or defaults make them differ.
- Do not replace Prisma model types with Zod types.

### Step 5 — Indexes

```ts
// schema/finance/accounts/index.ts
export * from "./accounts.constants";
export * from "./accounts.variables";
export * from "./accounts.validate";

// schema/finance/index.ts
export * from "./accounts";
```

### Step 6 — Use the same schema in both apps

```ts
// Backend: apps/mylife-os-server/src/modules/finance/accounts/trpc/accounts.router.ts
import { zodValidationCreateAccount } from "@workspace/shared/schema/finance";

create: protectedProcedure
    .input(zodValidationCreateAccount)
    .mutation(({ ctx, input }) => /* call the service */),
```

```ts
// Frontend: apps/mylife-os-web/features/finance/accounts/hooks/use-account-form.ts
import { zodResolver } from "@hookform/resolvers/zod";
import { getFinanceAccountsValidation } from "@workspace/shared/schema/finance";

const { zodValidationCreateAccount } = getFinanceAccountsValidation(locale); // Locale
useForm({ resolver: zodResolver(zodValidationCreateAccount) });
```

The backend gets the request locale from `getLocale` in
`apps/mylife-os-server/src/server/trpc/trpc.context.ts` (`ctx.locale`). It reads `x-locale`, then `Accept-Language`, with `resolveLocale` from
`@workspace/shared/locale/common`.

---

## 7. Do not change by accident

When refactoring shared validation, keep exactly:

- required / optional / nullable / default behavior
- trim, transform, regex, refine and sanitize behavior
- existing export names and inferred type names
- en, lo, th and zh text, keys and placeholders
- API request shapes, tRPC procedure names, REST routes
- authentication, authorization, business logic and database behavior

---

## 8. Known gaps (not fixed yet — do not copy these patterns)

- In `schema/auth/auth.validate.ts`, only sign-in (`getAuthSignInValidation`),
  the email-code forms (`getAuthOtpValidation`), register
  (`getAuthRegisterValidation`) and change password (`getAuthChangePasswordValidation`) have a `locale` factory. The other request
  schemas are English only, and `withMatchingPasswords` uses a hardcoded English
  message instead of the `confirmMismatch` locale key. (Checked on 2026-12-29.)
- `locale/auth/auth.locale.validate.ts` uses hand-written getters instead of
  `createValidationLocale`.
- `zodSanitizeInput` uses the `noHtmlTags` message for both the HTML and the link check.
- `schema/common/common.constants.ts` reads environment variables through
  `env/env.ts`; check browser compatibility before importing it in client components.

---

## 9. Checklist

- [ ] Searched for an existing schema / locale key first.
- [ ] Text only in `locale/<module>/`, in `en`, `lo`, `th` and `zh`, with matching keys and placeholders.
- [ ] Zod only in `schema/<module>/`; no translated text in schema files.
- [ ] File names: `<module>.constants.ts`, `<module>.variables.ts`, `<module>.validate.ts`, `index.ts`.
- [ ] Field schemas built per locale, cached, with English exports.
- [ ] Request schemas combine imported field schemas (no copied chains).
- [ ] Types come from `z.infer` / `z.input` / `z.output`.
- [ ] Apps import through `@workspace/shared/schema/<module>` and `@workspace/shared/locale/<module>`.
- [ ] Frontend and backend use the **same** schema.
- [ ] No React, Next.js, Hono, Prisma or server-only code in shared schema files.
- [ ] Typecheck run for `apps/mylife-os-web` and `apps/mylife-os-server`.

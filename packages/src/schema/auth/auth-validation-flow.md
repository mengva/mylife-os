# Shared Schema and Locale Architecture

## Purpose

This document is the implementation guide for reusable validation in
`packages/src/schema` and localized validation text in `packages/src/locale`.
Read it before changing any schema, validation, locale, label, or validation
message file.

The core rule is:

> Schema rules and locale content are separate responsibilities. Define each
> reusable rule once, keep it in the correct shared schema module, and import
> it everywhere else. Never copy the same validation chain or translation
> table into another file.

The shared package supports both `en` and `lo`.

## Folder responsibilities

### `packages/src/schema/`

This folder stores reusable Zod validation contracts and schema helpers:

- Field validation rules.
- Request/input object schemas.
- File, filter, UUID, enum, and auth schemas.
- Sanitization and validation helper functions.
- Inferred TypeScript types for validated data.
- Locale-aware schema factories that receive a locale and consume locale
  getters.

Schema files must not contain translation tables, Lao/English message copies,
React/UI code, database queries, authorization logic, or server-only runtime
dependencies.

### `packages/src/locale/`

This folder stores localization infrastructure and locale content:

- The supported locale type (`"lo" | "en"`).
- Locale table/getter utilities.
- English and Lao validation messages.
- English and Lao validation labels.
- Locale-specific text used by schemas and applications.

Locale files must not define Zod schemas, validation chains, request objects,
database behavior, or business logic. They provide text; schema files consume
that text through typed getters.

### Separation rule

Do not put schema logic and locale content in the same responsibility layer.
The correct flow is:

```text
locale tables (en/lo)
        ↓
typed locale getters
        ↓
schema factory receives locale
        ↓
reusable Zod schema
        ↓
request/object schema imports and composes it
```

It is acceptable for one locale module to contain its related English/Lao
message and label tables together. It is not acceptable for that locale module
to contain Zod validation, or for a schema module to copy user-facing
translations.

## Actual structure

```text
packages/src/
├── locale/
│   ├── index.ts                         # Locale table/getter infrastructure
│   ├── locale.type.ts                   # Locale = "lo" | "en"
│   └── schema/
│       ├── auth/auth.locale.validate.ts # Auth messages and labels, en + lo
│       ├── schema.uuid.ts               # UUID messages and labels, en + lo
│       └── schema.variable.ts           # Generic sanitization messages, en + lo
└── schema/
    ├── auth/
    │   ├── auth.constants.ts
    │   ├── auth.validate.ts              # Auth request/object composition
    │   ├── auth.variables.ts             # Reusable auth field schemas
    │   └── auth-validation-flow.md       # This guide
    ├── schema.enum.ts                    # Shared enum schemas
    ├── schema.filter.ts                  # File/filter schemas
    ├── schema.uuid.ts                    # Locale-aware UUID schemas
    └── schema.variables.ts               # Generic constants/helpers/sanitizer
```

## Locale flow

### Supported locales

`packages/src/locale/locale.type.ts` is the single type source for supported
locales:

```ts
export type Locale = "lo" | "en";
```

Do not create another locale union or a second localization system.

### Locale infrastructure

`packages/src/locale/index.ts` provides reusable infrastructure:

- `LocaleTable` requires a table for every supported locale.
- `createMessageGetter` resolves a message by locale and key.
- `createLabelGetter` resolves a label by locale and key.
- `createValidationLocale` creates typed message and label getters.
- Unknown/missing locale values fall back to English.
- `interpolateValidationMessage` replaces `{label}`, `{min}`, `{max}`, and
  other named parameters.

Use these helpers instead of manually selecting `en` or `lo` at each call
site.

### Locale module pattern

Each locale domain defines both English and Lao entries with the same key set:

```ts
const en = {
    required: "{label} is required",
};

type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
};
```

When adding a message or label:

1. Add the key to the English source table.
2. Add the same key to the Lao table.
3. Keep placeholders identical in both languages.
4. Export typed getters through the existing locale helper.
5. Do not hardcode that text in a schema or application component.

## Schema flow

### Reuse before creation

Before writing any validation:

1. Search the whole `packages/src/schema` and `packages/src/locale` folders
   for the field name, label key, message key, and existing export.
2. If a shared schema already exists, import and use it.
3. If a locale getter/table already exists, import and use it.
4. Do not create a second schema or a second translation key with a different
   name for the same contract.
5. Only create a new global schema when no suitable shared schema exists.

### Creating a new reusable schema

When a rule does not exist and is shared or likely to be reused:

1. Put the rule in the correct domain schema module.
2. If messages or labels are user-facing, add them to the matching locale
   module in both `en` and `lo`.
3. Build the schema with the typed locale getter when messages depend on
   locale.
4. Cache locale-specific schema sets when the module already follows the
   `build...Validation(locale)` plus `Map<Locale, ...>` pattern.
5. Add the schema to the returned validation object.
6. Add the established backward-compatible export if that module provides one.
7. Import the schema from consumers; do not recreate it inline.
8. Add `z.infer`, `z.input`, or `z.output` types near the schema when the type
   is part of the shared contract.

### Shared field and request schemas

Keep the layers separate:

- **Field schema:** one reusable rule, such as email, device name, UUID, or
  public key.
- **Request schema:** an object that composes imported field schemas for one
  request or procedure.
- **Cross-field refinement:** a rule involving multiple fields, such as
  password/confirm-password matching, belongs with the request composition or
  a clearly shared refinement helper.

Do not repeat a field chain in multiple request objects:

```ts
// Correct
deviceName: zodValidationDeviceName,
clientNonce: zodValidationClientNonce,

// Incorrect when the same rule is reusable
deviceName: z.string().trim().min(1).max(120).optional(),
```

For required/optional/default variants, define one base rule and derive named
variants from it. Do not maintain independent copies:

```ts
const zodValidationPublicKey = z.string().min(32).max(2048);
const zodValidationOptionalPublicKey = zodValidationPublicKey.optional();
```

## Current module responsibilities

### `schema/auth/auth.variables.ts`

This is the reusable auth field-schema source. It currently uses
`buildCommonValidation(locale)`, `getCommonValidation(locale)`, a locale cache,
and backward-compatible English exports.

Reusable auth fields include:

- Generic strings, email, password, confirm password, gender, birthday.
- OTP, phone number, WhatsApp phone number, and search query.
- Full name, first name, last name, village, district, and province.
- Device name, client timestamp, client nonce, and device signature.
- Required/optional public key and public-key algorithm variants.

If an auth field is reused, define it here once and export it through the
existing pattern.

### `schema/auth/auth.validate.ts`

This file composes auth request schemas from imported fields, including sign-in,
OTP verification, sign-up, phone/email verification, revoke-device, and reset
password flows.

It may contain request-level object shape and cross-field refinements. It must
not duplicate reusable field validation chains.

### `schema/schema.uuid.ts`

This file creates the UUID validation set from `UUID_LABEL_KEYS`. It receives a
locale, obtains labels/messages from `locale/schema/schema.uuid.ts`, caches the
result per locale, and exposes backward-compatible English schema exports.

Do not manually create another UUID rule or hardcode a UUID label in a consumer.
Also preserve the documented distinction between Prisma UUID fields and plain
string/provider IDs.

### `schema/schema.filter.ts`

This file owns reusable file, file-array, pagination/filter, and order schemas.
It receives a locale for file validation messages and caches the locale-specific
schema set. File constants and security helpers come from
`schema/schema.variables.ts`.

Do not move file validation messages into this schema file; use locale getters.

### `schema/schema.variables.ts`

This file owns generic constants and non-domain helpers, including file limits,
allowed types, forbidden-input regular expressions, `zodSanitizeInput`, and
magic-byte checks. It may call locale getters, but it must not own English/Lao
translation tables.

### `schema/schema.enum.ts`

This file owns shared enum schemas. Add a new enum here only when it is a
reusable validation contract. User-facing labels/messages still belong in the
locale layer when needed.

### `locale/schema/auth/auth.locale.validate.ts`

This file owns auth validation message and label text in English and Lao. It
must not define Zod schemas.

### `locale/schema/schema.uuid.ts`

This file owns UUID label and message tables in English and Lao, including the
UUID label-key list used by the UUID schema factory. It must not define Zod
schemas.

### `locale/schema/schema.variable.ts`

This file owns generic sanitizer-related locale text in English and Lao. It
must not define the sanitizer or any Zod schema; the sanitizer implementation
belongs in `schema/schema.variables.ts`.

## Sanitization and messages

- Reuse `zodSanitizeInput` from `schema/schema.variables.ts`.
- Use the appropriate locale label getter for the input name.
- Keep HTML/link rejection behavior centralized in the sanitizer/helper layer.
- Keep user-facing messages in locale modules.
- If a locale message key is missing, add it to both `en` and `lo`; do not use a
  hardcoded fallback in the schema.

## Do not change accidentally

Refactoring schemas for reuse must preserve:

- Required, optional, nullable, and default behavior.
- Trim, transform, regex, refine, and sanitization behavior.
- Existing exported schema names and inferred type names.
- English/Lao locale switching and placeholders.
- Auth/API request shapes and procedure behavior.
- Authentication, authorization, business logic, and database behavior.

This architecture is for one source of truth and clean separation. It is not
permission to redesign unrelated APIs or change validation semantics.

## Final checklist

- [ ] Searched for an existing schema before creating one.
- [ ] Searched for an existing locale key/getter before creating one.
- [ ] Schema logic is in `packages/src/schema`.
- [ ] English/Lao text is in `packages/src/locale`.
- [ ] No Zod schema was added to a locale file.
- [ ] No translation table was added to a schema file.
- [ ] Reused schemas are imported instead of copied.
- [ ] New reusable schemas are exported through the existing module pattern.
- [ ] Both `en` and `lo` are supported with matching keys/placeholders.
- [ ] Required/optional/default variants preserve their original contracts.
- [ ] Duplicate inline validation definitions were searched for and removed.
- [ ] TypeScript Problems/typecheck was checked for changed files.

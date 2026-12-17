# myLifeOS Project Structure Documentation

## Overview
myLifeOS is a full-stack personal life operating system.

---


## 1. MONOREPO PACKAGES STRUCTURE

The `packages/` directory contains shared configuration and reusable libraries:

### `packages/src/` - Shared Core Libraries

This package contains the core shared logic used by both frontend and backend:

#### Schema Files (`packages/src/schema/`)

- **`auth.schema.ts`** - Zod validation schemas for authentication (sign in, sign up, OTP verification, password reset)

---

## 2. FRONTEND: apps/mylife-os-web (Next.js 16)

### Technology Stack

- **Framework**: Next.js 16.4.6 with App Router
- **Language**: TypeScript
- **UI Framework**: shadcn/ui (via `@workspace/ui` package)
- **Styling**: Tailwind CSS v4
- **Authentication**: next-themes, lucide-react icons
- **Internationalization**: next-i18next (locales: en, lo)
- **API**: tRPC type-safe procedures
- **State Management**: @tanstack/react-query

### Key Files and Directories

#### `app/` - App Router Pages

- **`app/layout.tsx`** - Root layout with i18n locale support
- **`app/page.tsx`** - Home page
- **`app/(auth)/`** - Authentication routes (login, register)
- **`app/(protected)/`** - Protected routes dashboard
  - **`dashboard/page.tsx`** - Main dashboard
  - **`finance/`** - Finance module (accounts, transactions, budgets, categories)
  - **`personal-growth/`** - Goals, habits tracking
  - **`daily-life/`** - Activities, journals, moods
  - **`settings/`** - User settings, profile, backup
  - **`trpc/`** - tRPC API integration page
- **`app/settings/`** - Settings pages (profile, preferences, backup, activity-history)

#### `components/` - UI Components

- **`ui/`** - shadcn/ui components (imported from `@workspace/ui/components`)
- **`layout/`** - Page layouts
- **`theme/`** - Theme configuration (light/dark mode)
- **`language/`** - Localization files

#### `lib/` - Utility Libraries

- Custom utilities for the frontend application

#### `hooks/` - Custom React Hooks

- **`use-mobile.ts`** - Mobile device detection (from `@workspace/ui`)

#### `interfaces/` - TypeScript Interfaces

- Type definitions for the frontend

#### `middleware.ts` - Next.js Middleware

- **Locale detection and routing** - Redirects based on locale cookie
- **Authentication protection** - Protects dashboard routes when not logged in
- **Supports both `/en/` and `/lo/` locale prefixes**
- **Handles root route `/`** - Redirects to `/dashboard` or `/login` based on auth status
- **Protected prefixes**: `/dashboard`, `/daily-life`, `/finance`, `/personal-growth`, `/reports`, `/settings`, `/user`

#### `locales/` - Internationalization

- **`i18n.json`** - Routing strategy (`prefix_except_default`), locale detection (`path`)
- **`locales/resources.ts`** - Locale resources
- **`locales/index.ts`** - Locale index

#### `package.json` - Dependencies

```json
{
  "dependencies": {
    "@workspace/ui": "*",  // UI component library
    "lucide-react": "^1.84.0",
    "next": "16.4.6",
    "next-i18next": "^16.5.2",
    "next-themes": "^0.4.6",
    "react": "19.3.1",
    "react-dom": "19.3.1"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@workspace/eslint-config": "*",
    "@workspace/typescript-config": "*",
    "eslint": "^10",
    "typescript": "^5"
  }
}
```

#### Key Features

##### tRPC Integration (`app/trpc/`)

- **`client.ts`** - Creates TRPCReact instance with AppRouter type safety
- **`provider.tsx`** - TRPC QueryClient provider with:
  - Browser fingerprint generation for device authentication
  - Locale detection from cookie
  - Canonical request signing for security
  - SuperJSON transformation for complex types
- **`index.ts`** - Exports client and provider

##### Internationalization

- Locales: English (`en`) and Lao (`lo`)
- Routing strategy: `prefix_except_default` (e.g., `/en/...`, `/lo/...`)
- Default locale: English
- Cookie-based locale persistence (`NEXT_LOCALE`)

##### Environment Variables (`.env`)

```
NODE_ENV=development
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_API_BASE_URL=http://localhost:8001
AUTH_SECRET=80e4e5b50b83c0306e96cd1834e9af413458538fdae2c31a67f687c28b7b223b
```

##### Zod Validation Usage

The frontend uses Zod for type-safe validation, typically integrated with tRPC procedures. Examples include:
- Form validation for sign in, sign up, OTP verification
- File upload validation (Base64 format, magic bytes, MIME types, size limits)
- Schema-based type inference for API responses

##### Component Library Usage

```tsx
import { Button } from "@workspace/ui/components/button";
import { Card } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";

// Example from README.md
export default function Example() {
  return <Button>Click me</Button>;
}
```

##### Getting Started

```bash
# Install dependencies
bun install
# or: npm install

# Run development server
bun run dev
# or: npm run dev

# Build for production
bun run build

# Start production server
bun run start

# Lint code
bun run lint

# Format with Prettier
bun run format

# Type check
bun run typecheck
```

##### Adding New shadcn/ui Components

```bash
pnpm dlx shadcn@latest add <component-name> -c apps/mylife-os-web
```

This places components in `packages/ui/src/components` and updates imports automatically.

---

## 3. BACKEND

Technology Stack
- Runtime: Bun
- Web Framework: Hono v4.13.16
- API Framework: tRPC via @hono/trpc-server
- ORM: Prisma v7 with PostgreSQL
- WebSockets: hono/node-ws
- Server Framework: @hono/node-server
- Database Driver: pg (PostgreSQL)


#### Key Features

##### tRPC Integration (`app/trpc/`)

- **`client.ts`** - Creates TRPCReact instance with AppRouter type safety
- **`provider.tsx`** - TRPC QueryClient provider with:
  - Browser fingerprint generation for device authentication
  - Locale detection from cookie
  - Canonical request signing for security
  - SuperJSON transformation for complex types
- **`index.ts`** - Exports client and provider

##### Internationalization

- Locales: English (`en`) and Lao (`lo`)
- Routing strategy: `prefix_except_default` (e.g., `/en/...`, `/lo/...`)
- Default locale: English
- Cookie-based locale persistence (`NEXT_LOCALE`)

##### Environment Variables (`.env`)

```
NODE_ENV=development
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_API_BASE_URL=http://localhost:8001
AUTH_SECRET=80e4e5b50b83c0306e96cd1834e9af413458538fdae2c31a67f687c28b7b223b
```

##### Zod Validation Usage

The frontend uses Zod for type-safe validation, typically integrated with tRPC procedures. Examples include:
- Form validation for sign in, sign up, OTP verification
- File upload validation (Base64 format, magic bytes, MIME types, size limits)
- Schema-based type inference for API responses

##### Component Library Usage

```tsx
import { Button } from "@workspace/ui/components/button";
import { Card } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";

// Example from README.md
export default function Example() {
  return <Button>Click me</Button>;
}
```

##### Getting Started

```bash
# Install dependencies
bun install
# or: npm install

# Run development server
bun run dev
# or: npm run dev

# Build for production
bun run build

# Start production server
bun run start

# Lint code
bun run lint

# Format with Prettier
bun run format

# Type check
bun run typecheck
```

##### Adding New shadcn/ui Components

```bash
pnpm dlx shadcn@latest add <component-name> -c apps/mylife-os-web
```

This places components in `packages/ui/src/components` and updates imports automatically.
- **`schema.uuid.ts`** - UUID validation with locale-aware error messages
- **`schema.enum.ts`** - Enum validations (UserRoleDto: SUPER_ADMIN, ADMIN, EDITOR, VIEWER)
- **`schema.variables.ts`** - Validation constants, regex rules, file type configs, Cloudinary settings, project name
- **`schema.filter.ts`** - File validation schemas and pagination filters (page, limit, orderBy)

#### Key Features in `packages/src/schema/`:

- **Zod-based validation** with locale-aware error messages (English `en` and Lao `lo`)
- **File upload validation** - Base64 format, magic bytes verification, MIME type checking, size limits (5MB max)
- **Reusable validation patterns** - `zodSanitizeInput` for HTML/link sanitization
- **CLOUDINARY_FOLDER** = "mylife-OS" - Cloudinary storage folder configuration
- **PROJECT_NAME** = "mylife-OS" - Project identifier

---

## 2. FRONTEND: apps/mylife-os-web (Next.js 16)

### Technology Stack

- **Framework**: Next.js 16.4.6 with App Router
- **Language**: TypeScript
- **UI Framework**: shadcn/ui (via `@workspace/ui` package)
- **Styling**: Tailwind CSS v4
- **Authentication**: next-themes, lucide-react icons
- **Internationalization**: next-i18next (locales: en, lo)
- **API**: tRPC type-safe procedures
- **State Management**: @tanstack/react-query

### Key Files and Directories

#### `app/` - App Router Pages

- **`app/layout.tsx`** - Root layout with i18n locale support
- **`app/page.tsx`** - Home page
- **`app/(auth)/`** - Authentication routes (login, register)
- **`app/(protected)/`** - Protected routes dashboard
  - **`dashboard/page.tsx`** - Main dashboard
  - **`finance/`** - Finance module (accounts, transactions, budgets, categories)
  - **`personal-growth/`** - Goals, habits tracking
  - **`daily-life/`** - Activities, journals, moods
  - **`settings/`** - User settings, profile, backup
  - **`trpc/`** - tRPC API integration page
- **`app/settings/`** - Settings pages (profile, preferences, backup, activity-history)

#### `components/` - UI Components

- **`ui/`** - shadcn/ui components (imported from `@workspace/ui/components`)
- **`layout/`** - Page layouts
- **`theme/`** - Theme configuration (light/dark mode)
- **`language/`** - Localization files

#### `lib/` - Utility Libraries

- Custom utilities for the frontend application

#### `hooks/` - Custom React Hooks

- **`use-mobile.ts`** - Mobile device detection (from `@workspace/ui`)

#### `interfaces/` - TypeScript Interfaces

- Type definitions for the frontend

#### `middleware.ts` - Next.js Middleware

- **Locale detection and routing** - Redirects based on locale cookie
- **Authentication protection** - Protects dashboard routes when not logged in
- **Supports both `/en/` and `/lo/` locale prefixes**
- **Handles root route `/`** - Redirects to `/dashboard` or `/login` based on auth status
- **Protected prefixes**: `/dashboard`, `/daily-life`, `/finance`, `/personal-growth`, `/reports`, `/settings`, `/user`

#### `locales/` - Internationalization

- **`i18n.json`** - Routing strategy (`prefix_except_default`), locale detection (`path`)
- **`locales/resources.ts`** - Locale resources
- **`locales/index.ts`** - Locale index

#### `package.json` - Dependencies

```json
{
  "dependencies": {
    "@workspace/ui": "*",  // UI component library
    "lucide-react": "^1.84.0",
    "next": "16.4.6",
    "next-i18next": "^16.5.2",
    "next-themes": "^0.4.6",
    "react": "19.3.1",
    "react-dom": "19.3.1"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@workspace/eslint-config": "*",
    "@workspace/typescript-config": "*",
    "eslint": "^10",
    "typescript": "^5"
  }
}


#### Key Features

##### tRPC Integration (`app/trpc/`)

- **`client.ts`** - Creates TRPCReact instance with AppRouter type safety
- **`provider.tsx`** - TRPC QueryClient provider with:
  - Browser fingerprint generation for device authentication
  - Locale detection from cookie
  - Canonical request signing for security
  - SuperJSON transformation for complex types
- **`index.ts`** - Exports client and provider

##### Internationalization

- Locales: English (`en`) and Lao (`lo`)
- Routing strategy: `prefix_except_default` (e.g., `/en/...`, `/lo/...`)
- Default locale: English
- Cookie-based locale persistence (`NEXT_LOCALE`)

##### Environment Variables (`.env`)

```
NODE_ENV=development
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_API_BASE_URL=http://localhost:8001
AUTH_SECRET=80e4e5b50b83c0306e96cd1834e9af413458538fdae2c31a67f687c28b7b223b
```

##### Zod Validation Usage

The frontend uses Zod for type-safe validation, typically integrated with tRPC procedures. Examples include:
- Form validation for sign in, sign up, OTP verification
- File upload validation (Base64 format, magic bytes, MIME types, size limits)
- Schema-based type inference for API responses

##### Component Library Usage

```tsx
import { Button } from "@workspace/ui/components/button";
import { Card } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";

// Example from README.md
export default function Example() {
  return <Button>Click me</Button>;
}
```

##### Getting Started

```bash
# Install dependencies
bun install
# or: npm install

# Run development server
bun run dev
# or: npm run dev

# Build for production
bun run build

# Start production server
bun run start

# Lint code
bun run lint

# Format with Prettier
bun run format

# Type check
bun run typecheck
```

##### Adding New shadcn/ui Components

```bash
pnpm dlx shadcn@latest add <component-name> -c apps/mylife-os-web
```

This places components in `packages/ui/src/components` and updates imports automatically.
- **`schema.uuid.ts`** - UUID validation with locale-aware error messages
- **`schema.enum.ts`** - Enum validations (UserRoleDto: SUPER_ADMIN, ADMIN, EDITOR, VIEWER)
- **`schema.variables.ts`** - Validation constants, regex rules, file type configs, Cloudinary settings, project name
- **`schema.filter.ts`** - File validation schemas and pagination filters (page, limit, orderBy)

#### Key Features in `packages/src/schema/`:

- **Zod-based validation** with locale-aware error messages (English `en` and Lao `lo`)
- **File upload validation** - Base64 format, magic bytes verification, MIME type checking, size limits (5MB max)
- **Reusable validation patterns** - `zodSanitizeInput` for HTML/link sanitization
- **CLOUDINARY_FOLDER** = "mylife-OS" - Cloudinary storage folder configuration
- **PROJECT_NAME** = "mylife-OS" - Project identifier

---

## 2. FRONTEND: apps/mylife-os-web (Next.js 16)

### Technology Stack

- **Framework**: Next.js 16.4.6 with App Router
- **Language**: TypeScript
- **UI Framework**: shadcn/ui (via `@workspace/ui` package)
- **Styling**: Tailwind CSS v4
- **Authentication**: next-themes, lucide-react icons
- **Internationalization**: next-i18next (locales: en, lo)
- **API**: tRPC type-safe procedures
- **State Management**: @tanstack/react-query

### Key Files and Directories

#### `app/` - App Router Pages

- **`app/layout.tsx`** - Root layout with i18n locale support
- **`app/page.tsx`** - Home page
- **`app/(auth)/`** - Authentication routes (login, register)
- **`app/(protected)/`** - Protected routes dashboard
  - **`dashboard/page.tsx`** - Main dashboard
  - **`finance/`** - Finance module (accounts, transactions, budgets, categories)
  - **`personal-growth/`** - Goals, habits tracking
  - **`daily-life/`** - Activities, journals, moods
  - **`settings/`** - User settings, profile, backup
  - **`trpc/`** - tRPC API integration page
- **`app/settings/`** - Settings pages (profile, preferences, backup, activity-history)

#### `components/` - UI Components

- **`ui/`** - shadcn/ui components (imported from `@workspace/ui/components`)
- **`layout/`** - Page layouts
- **`theme/`** - Theme configuration (light/dark mode)
- **`language/`** - Localization files

#### `lib/` - Utility Libraries

- Custom utilities for the frontend application

#### `hooks/` - Custom React Hooks

- **`use-mobile.ts`** - Mobile device detection (from `@workspace/ui`)

#### `interfaces/` - TypeScript Interfaces

- Type definitions for the frontend

#### `middleware.ts` - Next.js Middleware

- **Locale detection and routing** - Redirects based on locale cookie
- **Authentication protection** - Protects dashboard routes when not logged in
- **Supports both `/en/` and `/lo/` locale prefixes**
- **Handles root route `/`** - Redirects to `/dashboard` or `/login` based on auth status
- **Protected prefixes**: `/dashboard`, `/daily-life`, `/finance`, `/personal-growth`, `/reports`, `/settings`, `/user`

#### `locales/` - Internationalization

- **`i18n.json`** - Routing strategy (`prefix_except_default`), locale detection (`path`)
- **`locales/resources.ts`** - Locale resources
- **`locales/index.ts`** - Locale index

#### `package.json` - Dependencies

```json
{
  "dependencies": {
    "@workspace/ui": "*",  // UI component library
    "lucide-react": "^1.84.0",
    "next": "16.4.6",
    "next-i18next": "^16.5.2",
    "next-themes": "^0.4.6",
    "react": "19.3.1",
    "react-dom": "19.3.1"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@workspace/eslint-config": "*",
    "@workspace/typescript-config": "*",
    "eslint": "^10",
    "typescript": "^5"
  }
}
"


---

## 4. BACKEND MODULE STRUCTURE

### `apps/mylife-os-server/src/modules/` - Feature Modules

The backend is organized into feature modules, each following a consistent structure with services, repositories, types, and transport adapters.

#### `auth/` - Authentication Module (Most Complex)

**Files and Their Responsibilities:**

- **`auth.services.ts`** - Main authentication service containing:
  - `signIn()` - Password sign-in with device trust or email OTP flow
  - `signOut()` - Session revocation and cookie clearing
  - `verifyOtp()` - OTP verification and device trust
  - `resendOtp()` - OTP resend with cooldown enforcement
  - `revokeDevice()` - Device revocation with session cleanup
  - `sendCodeSignInOTP()` - Email-code sign-in flow initiation
  - `resendCodeSignInOTP()` - Email-code OTP resend
  - `signInOTP()` - OTP code verification for email-flow
  - `session()` - Session validation and user info

- **`auth.repository.ts`** - Data layer with:
  - Redis operations: OTP challenges, sign-in sessions, rate limiting
  - Prisma operations: User queries, device management, session revocation
  - `incrementWithTtl()` - Atomic counter with TTL
  - `upsertTrustedDevice()` - Device creation/refresh logic
  - `createOtpChallenge()`, `consumeChallengeAndTrustDevice()`
  - `findChallengeWithUser()`, `claimOtpAttempt()`

- **`auth.schema.ts`** - Zod validation schemas (currently minimal, may be expanded)

- **`auth.type.ts`** - Type definitions:
  - `AUTH_CONSTANTS` - TTL values, rate limits, cookie names
  - `SignInResponseDto`, `SignInOtpSession`, `SignInOtpRecord`
  - `TrustedDeviceParams`, `ChallengeWithUser` types

- **`auth.lifecycle.test.ts`** - Comprehensive test covering:
  - Password sign-in device trust lifecycle
  - Device trust preservation on logout
  - OTP verification and device trust
  - Trusted device sign-in without OTP on subsequent attempts

- **`auth.transport.test.ts`** - REST and tRPC transport contract tests:
  - Ensures same auth operations through both transports
  - Validates input rejection consistency
  - Verifies API origin usage for signatures
  - Tests sign-in/sign-out cookie operations matching

- **`core/`** - Core functionality:
  - Error types (`auth.error`)
  - Cookie operations and auth token management
  - Session context type definitions

- **`rest/`** - REST API routes (auth.router.ts)
- **`trpc/`** - tRPC procedures (auth.router.ts)

#### `daily-life/` - Daily Life Module

**Files:**

- **`index.ts`** - Module entry point
- **`activities/`** - Activity-related functionality
- **`journal/`** - Journal-related functionality

#### `dashboard/` - Dashboard Module

- Dashboard-related routes, services, and types

#### `finance/` - Finance Module

- Finance-related routes, services, types for accounts, transactions, budgets, categories

#### `personal-growth/` - Personal Growth Module

- Goals, habits, learning tracking functionality

#### `reports/` - Reports Module

- Report generation and analytics functionality

#### `settings/` - Settings Module

- User settings, profile, backup, activity history functionality

#### `user/` - User Module

- User profile and management functionality

## 5. ZOD VALIDATION THROUGHOUT THE PROJECT

### Frontend Zod Usage (`apps/mylife-os-web`)

#### tRPC Integration

- Procedures use Zod schemas for input validation
- Type-safe inference of inputs and outputs
- Automatic error formatting via `zodError` in TRPC error data

#### Example Patterns

```typescript
// From packages/src/schema/auth/auth.schema.ts
export const zodValidationSignIn = z.object({
  email: zodValidationEmail,
  password: zodValidationPassword,
  deviceId: z.string().uuid().optional(),
  deviceName: z.string().trim().min(1).max(120).optional(),
  clientTimestamp: z.number().int().positive().optional(),
  clientNonce: z.string().min(8).max(128).optional(),
  deviceSignature: z.string().min(16).max(512).optional();
});

// Type inference
export type ZodValidationSignIn = z.infer<typeof zodValidationSignIn>;
```

#### Validation with Locale

```typescript
// From packages/src/utils/util.handleError.ts
if (error instanceof ZodError) {
  message = this.handleZodError(error);
}
// Formats user-friendly messages with field paths
```

### Backend Zod Usage (`apps/mylife-os-server`)

#### Schema Files (`packages/src/schema/`)

1. **Authentication** (`auth.schema.ts`)
   - Sign in, verify OTP, resend OTP, sign in OTP, sign up
   - Password matching validation (`withMatchingPasswords` higher-order function)

2. **File Upload** (`schema.filter.ts`)
   - Base64 format validation
   - Magic bytes verification (file header signatures)
   - MIME type checking against allowed types
   - Size limits (max 5MB)

3. **Enum Validations** (`schema.enum.ts`)
   - `zodValidationUserEnum` = `z.enum(['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'VIEWER'])`
   - Various enum types for audit, budget, transaction, category, etc.

4. **Filter & Pagination** (`schema.filter.ts`)
   - `zodValidationFilter` = `{ page: number.int.positive.default(1), limit: number.int.min(1).max(100).default(20) }`
   - `zodValidationOrderBy` = `z.enum(['desc', 'asc']).default('desc')`

#### Validation Middleware

```typescript
// From middleware.rateLimiter.ts
public static rateLimitAuthAndApi(c: HonoContext, locale?: Locale) {
  // Checks if request is auth mutation
  // Applies appropriate rate limiter (15 auth/100 API per minute)
  // Returns 429 with localized error message if exceeded
}
```

#### Error Handling

```typescript
// From util.handleError.ts (server side)
if (error instanceof ZodError) {
  message = this.handleZodError(error);
}

---

## 6. SHADCNUI INTEGRATION DETAILS

### Component Library (`packages/ui/`)

#### Design System

- **Style**: `base-nova` - Modern neutral color palette
- **Icons**: `lucide` - Comprehensive icon set
- **Tailwind CSS**: CSS Variables enabled for theming
- **RSC**: React Server Components enabled

#### Component Aliases (from `components.json`)

```json
{
  "aliases": {
    "components": "@/components",
    "hooks": "@/hooks",
    "lib": "@/lib",
    "utils": "@workspace/ui/lib/utils",
    "ui": "@workspace/ui/components"
  }
}
```

#### Usage in Frontend

```tsx
// Import from @workspace/ui components
import { Button } from "@workspace/ui/components/button";
import { Card } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
// Or from local @/components (aliased to packages/ui/src/components)
import { Button } from "@/components/button";
```

#### Adding New Components

```bash
pnpm dlx shadcn@latest add <component-name> -c apps/mylife-os-web
```

This command:
1. Downloads the component from shadcn/ui
2. Places it in `packages/ui/src/components/`
3. Updates `components.json` aliases if needed
4. Automatically imports the component

#### Common shadcn/ui Components Used

- **Buttons**: `Button`, `Badge`, `Toggle`, `ToggleGroup`
- **Inputs**: `Input`, `Select`, `Textarea`, `Combobox`, `NativeSelect`
- **Displays**: `Card`, `Avatar`, `Badge`, `Progress`, `Separator`
- **Forms**: `Form`, `FormField`, `FormItem`
- **Navigation**: `Navigation`, `DropdownMenu`
- **Dialogs**: `Dialog`, `Sheet`, `Toast`
- **Data Display**: `Table`, `Tabs`, `Pagination`

---

## 7. PROJECT CONVENTIONS AND BEST PRACTICES

### Type Safety

- Full TypeScript support throughout
- tRPC provides end-to-end type safety
- Zod schemas infer types automatically
- Shared types between frontend and backend via Prisma-generated client

### Authentication Flow

1. **Device-bound authentication** - Cookie alone is insufficient
2. **ECDSA P-256 signature** over canonical request
3. **Device fingerprint** matching
4. **Replay protection** with unique request IDs
5. **Session validation** via Redis/Database

### File Upload Security

- Base64 format verification
- Magic bytes checking (file header signatures)
- MIME type validation
- Size limits (5MB maximum)
- HTML/link sanitization via `zodSanitizeInput`

### Internationalization

- Locales: English (`en`) and Lao (`lo`)
- Cookie-based locale persistence (`NEXT_LOCALE`)
- Routing prefix strategy (`prefix_except_default`)
- All validation messages translated

### Error Handling

- **Client-side**: `ErrorHandler.handleClientError()` with toast notifications
- **Server-side**: Structured `ServerResponseDto` with success/message/data
- **TRPC errors**: Detailed error context with Zod validation errors
- **Graceful shutdown** on SIGINT/SIGTERM

### Database Patterns

- Prisma ORM with PostgreSQL
- Comprehensive audit logging (`AuditLog` model)
- Soft deletes via `deletedAt` fields
- Cascading deletes for related entities
- Enum types for roles, actions, categories, etc.

### Rate Limiting

- Auth endpoints: 15 attempts per 15 minutes
- API endpoints: 100 requests per minute
- Configurable per-route via middleware

### WebSockets

- hono/node-ws integration
- `/ws` endpoint for real-time communication

---

## 8. GETTING STARTED QUICK REFERENCE

### Backend Development

```bash
# From project root
cd mylife-os-server

# Install dependencies
bun install

# Run Prisma migrations
bun run postinstall  # or: prisma migrate deploy

# Start development server
bun run dev

# Validate environment
bun run typecheck  # or: check SecureEnv.validate()
```

### Frontend Development

```bash
# From mylife-os-web directory
cd mylife-os-web

# Install dependencies
bun install

# Run development server
bun run dev

# Build for production
bun run build

# Lint code
bun run lint

# Format with Prettier
bun run format

# Type check
bun run typecheck
```

### Adding New Modules

#### Backend (tRPC Procedure)

```typescript
// src/modules/{module}/trpc/{procedure}.ts
import { procedure, router } from '@/trpc/server';
import { z } from 'zog';

export const example = router({
  hello: procedure

---

## 9. FILE SUMMARY

**Total Files Explored**: ~200+ TypeScript/JSON files

**Key Packages**:
- `packages/src` - 15+ schema/utility/locale files
- `packages/ui` - 80+ components, 1 hook, 1 style file
- `packages/typescript-config` - 4 TS config files
- `packages/eslint-config` - 5 ESLint config files

**Key Apps**:
- `apps/mylife-os-web` - Next.js 16, shadcn/ui, tRPC, 50+ pages
- `apps/mylife-os-server` - Hono, tRPC, Prisma, 40+ modules

**Core Technologies**:

- **Monorepo**: pnpm workspaces (implied by `*`: version pattern)
- **ORM**: Prisma v7 + PostgreSQL
- **API**: Hono + tRPC integration
- **UI**: shadcn/ui + Tailwind CSS v4
- **Validation**: Zod (extensive use throughout)
- **Authentication**: ECDSA P-256 device-bound with JWT
- **Internationalization**: en + lo locales
- **Database**: PostgreSQL with comprehensive schema (50+ models)
- **File Storage**: Cloudinary + Uploadthing
- **Email**: SMTP + Resend API
- **Redis**: Upstash for sessions/rate limiting
- **WebSockets**: hono/node-ws

This documentation provides a comprehensive overview of the myLifeOS monorepo structure, enabling developers to understand the architecture, add new features, and maintain the codebase effectively.
"
    .input(z.object({ name: z.string() }))
    .query(async ({ input }) => {
      return { message: `Hello, ${input.name}!` };
    }),
});
```

#### Backend (REST Endpoint)

```typescript
// src/modules/{module}/controller/{name}.ts
import { Hono } from 'hono';
import { db } from '@/db';

const router = new Hono();
router.post('/', async (c) => {
  const body = await c.req.json();
  const result = await db.expense.create({ data: body });
  return c.json(result);
});
```

#### Frontend (New Page/Component)

```bash
# Add shadcn/ui component
pnpm dlx shadcn@latest add <component-name> -c apps/mylife-os-web

# Create new page in app/(protected)/ or app/(auth)/
# Add tRPC procedure usage
import { trpc } from '@/trpc/client';
```
- Can broadcast to connected clients

### Logging

- Hono logger middleware (`app.use('/*', logger())`)
- Development-only detailed error stacks
- Production: sanitized error messages

---
- **Feedback**: `Alert`, `ConfirmDialog`, `Toast`, `Snackbar`

---
// Handles Zod validation errors with field-specific messages
```

#### Key Zod Features Used

- **`.refine()`** - Custom validation rules (password matching, file magic bytes, etc.)
- **`.enum()`** - Enumeration validation
- **`.string().uuid()`** - UUID format validation
- **`.string().trim()`** - Trim whitespace
- **`.min()` / `.max()`** - Length/range validation
- **`.regex()`** - Custom regex validation (Base64 format, forbidden characters)
- **`.strict()`** - Strict mode (no extra properties)
- **Locale-aware error messages** via `getValidationMessage()`

---

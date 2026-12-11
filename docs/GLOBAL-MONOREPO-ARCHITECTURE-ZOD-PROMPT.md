Prompt: Global Monorepo Architecture & Shared Zod Validation
Objective
Understand and document the existing myLifeOS monorepo architecture, then design a consistent shared validation and type strategy for both frontend and backend.

The goal is to make packages/src/schema/ the single shared source of truth for reusable Zod schemas used by:
- Frontend: apps/mylife-os-web
- Backend: apps/mylife-os-server
- Shared packages: packages/src
The project must avoid duplicated validation rules and duplicated TypeScript types between frontend and backend.
Important: This Is a Planning-First Task
Before changing anything:
1. Inspect the actual repository structure and package configuration.
2. Read all applicable project instruction files:
   - AGENTS.md
   - CLAUDE.md, if present
   - .clinerules/, if present
   - .github/copilot-instructions.md, if present
   - docs/DYNAMIC-PALETTE-THEME.md, if present (for any UI work)
3. Inspect the existing shared schema files, frontend usage, backend usage, package exports, TypeScript path aliases, and build configuration.
4. Report what exists, what is duplicated, what can safely be shared, and what should remain application-specific.
5. Do not create, modify, move, rename, or delete files during this inspection stage.
6. Present a proposed implementation plan and wait for my explicit approval.
Do not claim to have read files that you did not actually inspect. If a file is missing or inaccessible, report that clearly.
Repository Context
The repository is a monorepo. The screenshots and current project structure indicate these important areas:
myLifeOS/
├── apps/
│   ├── mylife-os-web/          # Next.js frontend
│   └── mylife-os-server/       # Hono + tRPC backend
├── packages/
│   ├── src/
│   │   ├── schema/             # Shared validation schemas
│   │   │   ├── auth/
│   │   │   ├── schema.enum.ts
│   │   │   ├── schema.filter.ts
│   │   │   ├── schema.uuid.ts
│   │   │   └── schema.variables.ts
│   │   ├── locales/
│   │   │   └── schema/
│   │   └── ...
│   └── ui/
└── docs/
This is a starting reference, not permission to assume every path or file exists exactly as shown. Verify the real repository before implementation.

The frontend currently uses Next.js, TypeScript, shadcn/ui, Tailwind CSS, and tRPC. The backend currently uses Bun, Hono, tRPC, Prisma, and PostgreSQL. Verify the actual package versions and configuration rather than relying only on this description.
1. Shared Zod Schema Architecture
Use packages/src/schema/ for reusable, cross-application Zod schemas.

Organize schemas by domain or feature. Follow the existing repository conventions where possible. For example:
packages/src/schema/
├── auth/
│   ├── auth.schema.ts
│   ├── auth.type.ts             # Only if a separate type file is genuinely needed
│   └── index.ts
├── user/
│   ├── user.schema.ts
│   └── index.ts
├── finance/
│   ├── account.schema.ts
│   ├── transaction.schema.ts
│   ├── budget.schema.ts
│   └── index.ts
├── common/
│   ├── pagination.schema.ts
│   ├── date.schema.ts
│   └── index.ts
├── schema.enum.ts
├── schema.filter.ts
├── schema.uuid.ts
├── schema.variables.ts
└── index.ts
The structure above is illustrative. Do not create empty folders or files just to match the example. Create domain folders only when there are real schemas for those domains.
Rules
- Reuse existing shared schemas before creating new ones.
- Put a schema in packages/src/schema/ when both frontend and backend need the same validation contract.
- Keep application-specific schemas inside the application when they are genuinely specific to that application.
- Do not put React, Next.js, Hono, Prisma runtime dependencies, database clients, or server-only code in shared schema modules.
- Shared schema modules must be safe to import from both browser and server environments.
- Do not create circular imports between schema modules.
- Use clear, consistent names such as user.schema.ts, transaction.schema.ts, and pagination.schema.ts.
- Preserve existing public exports and imports where practical. If imports must change, update all affected usages and verify them.
- Do not move or delete existing schema files until all usages and package export behavior have been checked.
2. Frontend and Backend Validation Flow
Use the same shared schema wherever both applications validate the same data contract.
Frontend flow
User input
   ↓
Frontend form
   ↓
Shared Zod schema from packages/src/schema/
   ↓
Form-level validation and localized error display
   ↓
tRPC client request
Frontend validation improves user experience. It is not a security boundary and must not replace backend validation.
Backend flow
Incoming request
   ↓
Hono / tRPC procedure boundary
   ↓
Shared Zod input schema from packages/src/schema/
   ↓
Authenticated and authorized business logic
   ↓
Service / repository
   ↓
Prisma / PostgreSQL
   ↓
Validated response contract where appropriate
The backend must validate untrusted input independently, even when the frontend already validated it.
Important
- Reuse the same schema for the same input contract instead of writing a second frontend or backend version.
- Backend authorization, ownership checks, business rules, and database constraints remain backend responsibilities. Zod validation does not replace them.
- Do not trust client-provided role, permission, ownership, price, balance, or other security-sensitive values.
- Use separate schemas for create, update, filter, and response contracts when their requirements differ.
- Do not force one schema to serve different purposes if that makes validation unclear or unsafe.
3. TypeScript Types
Derive TypeScript types from Zod schemas whenever possible.

Example:
import { z } from "zod";

export const zodValidationSignIn = z.object({
    email: zodValidationEmail,
    password: zodValidationPassword,
});


export type ZodValidationSignIn = z.infer<typeof zodValidationSignIn>;
Rules:
- Prefer z.infer<typeof schema> for types representing validated schema input/output when appropriate.
- Use z.input<typeof schema> and z.output<typeof schema> when transforms or defaults make input and output types different.
- Avoid manually maintaining a duplicate interface for the exact same schema contract.
- Do not replace Prisma-generated database model types with Zod-inferred types. Database model types and API validation types serve different purposes.
- Do not expose internal database models directly as public API contracts without review.
- Keep shared DTO/input/output types in the shared package only when they are truly shared.
- Use explicit names that communicate intent, such as CreateUserInput, UpdateUserInput, and UserResponse.
4. Schema Responsibilities and Boundaries
Keep these responsibilities separate:
Concern	Expected location
Reusable Zod schemas shared by frontend and backend	packages/src/schema/
Shared inferred DTO/input/output types	Near the relevant shared schema, or the established shared type location
Frontend form state and UI-only validation behavior	apps/mylife-os-web
Hono routes and tRPC procedures	apps/mylife-os-server
Authentication, authorization, and business rules	Backend application
Database models and migrations	Backend Prisma/database area
Locale translation resources	Existing shared locale structure
UI components	Existing packages/ui/ structure


Do not move business logic into the shared schema package. Shared schemas describe and validate data; they should not perform database queries or authorization.
5. Localization and Error Messages
The project supports English (en) and Lao (lo). Preserve the existing localization architecture.
- Inspect how current Zod errors are translated and displayed.
- Reuse existing locale-aware validation helpers and message conventions.
- Do not hardcode user-facing English or Lao messages in shared schemas if the project already uses a centralized localization mechanism.
- Do not introduce a second localization system.
- Ensure frontend and backend validation errors remain understandable and consistent.
- Avoid changing existing translations unless explicitly approved.
6. tRPC and Hono Integration
Inspect the current tRPC setup before proposing changes.
- Use the project's existing tRPC procedure patterns.
- Attach the appropriate shared Zod schema at the procedure input boundary.
- Preserve existing middleware order, authentication, authorization, rate limiting, error formatting, and response conventions.
- Do not convert REST endpoints to tRPC or tRPC endpoints to REST.
- Do not redesign the API architecture as part of schema centralization unless explicitly approved.
- Confirm how shared package exports are consumed by both apps.
7. Package Exports and Monorepo Configuration
Before changing shared schemas, inspect:
- packages/src/package.json or the actual package manifest
- Root package.json
- Workspace configuration
- TypeScript tsconfig files and path aliases
- Build/transpile configuration
- Existing barrel files (index.ts)
- Import conventions used by both applications
Requirements:
- Make shared schemas importable by both frontend and backend through the project's established package import convention.
- Do not invent a new alias or package name.
- Do not expose internal files unintentionally.
- Avoid importing source files through fragile relative paths across package boundaries if the repository already has a package export convention.
- Verify that the frontend build and backend runtime can resolve the shared package correctly.
- Check for browser/server compatibility and avoid server-only dependencies in shared modules.
8. Existing Code and Functionality Protection
This task must not become an excuse to refactor unrelated code.

Unless I explicitly authorize it, do NOT:
- Redesign frontend pages or components.
- Change existing UI, styling, palette, or theme behavior.
- Change API routes, endpoint names, tRPC procedure names, or response shapes.
- Change authentication or authorization behavior.
- Change database schemas, Prisma models, migrations, or stored data.
- Change business logic.
- Replace existing validation rules with weaker rules.
- Remove existing schema fields, defaults, refinements, transformations, or error messages.
- Perform broad renaming or unrelated cleanup.
- Delete files simply because they appear unused; verify references first.
When centralizing a duplicated schema, preserve its validation semantics unless I explicitly approve a behavior change.
9. Required Inspection Report
Before implementation, provide a report with these sections:
1. Monorepo structure discovered — actual paths and package responsibilities.
2. Frontend flow — where forms, validation, tRPC client calls, and shared imports currently live.
3. Backend flow — where Hono routes, tRPC procedures, middleware, services, repositories, Prisma, and validation currently live.
4. Existing Zod schemas — list the real files and their responsibilities.
5. Duplicated schemas or types — identify confirmed duplication with file paths; do not guess.
6. Shared package configuration — package name, exports, workspace setup, and TypeScript aliases.
7. Recommended schema folder structure — based on actual existing code.
8. Migration plan — exact files to create, update, or leave unchanged.
9. Risk assessment — potential breaking changes and how they will be prevented.
10. Verification plan — typecheck, lint, tests, and build commands available in this repository.
Do not start implementation until I review the report and explicitly approve the plan.
10. Implementation Rules After Approval
Only after I explicitly approve the proposed plan:
1. Implement the approved shared schema structure.
2. Move or consolidate only the schemas specifically included in the approved plan.
3. Update imports and package exports carefully.
4. Preserve current validation behavior.
5. Remove duplicate definitions only after confirming all usages have been migrated.
6. Do not change unrelated frontend, backend, database, or UI behavior.
7. Run the relevant checks supported by the repository:
   - TypeScript typecheck
   - ESLint
   - Unit tests
   - Frontend build
   - Backend build or runtime validation
8. Fix errors caused by the approved changes.
9. Report changed files, migration details, checks run, results, and any remaining issues.
If a check cannot be run, state why. Never claim a check passed if it was not executed.
Final Principle
One shared schema contract where appropriate. Frontend validation for user experience. Backend validation for trust and security. Types inferred from schemas where appropriate. Business logic and database responsibilities remain in the backend.

Inspect first. Report the plan. Wait for approval. Then implement only the approved scope.
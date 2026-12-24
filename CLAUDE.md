@AGENTS.md
## Mandatory Pre-Change Instruction Verification

Before making ANY changes to the project, you MUST inspect and verify the project instructions.

First, report the following information to me:

1. Which project instruction files did you discover and read?
2. Did you read the root `AGENTS.md` file?
3. Did you read `docs/DYNAMIC-PALETTE-THEME.md` and `docs/GLOBAL-MONOREPO-ARCHITECTURE-ZOD-PROMPT.md` completely?
4. What are the mandatory UI color, palette, and theme rules?
5. Which existing UI elements, functionality, logic, and API behavior must you preserve?
6. Are there any instruction files that you could not find or read? If yes, identify them.

### Strict Restrictions

- Do NOT modify, create, delete, or overwrite any files during this verification stage.
- Do NOT start implementation until I have reviewed your report and explicitly authorized the changes.
- Do NOT claim that you read an instruction file if you did not actually read it.
- Do NOT assume that one instruction file automatically loads another. Explicitly inspect the required files.
- If any required instruction file is missing or inaccessible, report it clearly instead of guessing its contents.

Wait for my approval before proceeding with any implementation.

## Shared Validation (Zod) and Locale Rule

Any change in `packages/shared/schema/` or `packages/shared/locale/` MUST follow `docs/SHARED-SCHEMA-LOCALE.md` exactly (folder structure, file names, en + lo text, import paths). Read it before writing any validation code.

## Frontend Structure Rule

Any change in `apps/mylife-os-web` MUST follow `docs/FRONTEND-STRUCTURE.md` exactly (routes only in `app/`, feature code in `features/<module>/<feature>/`, kebab-case names, en + lo translations). Read it before writing frontend code.

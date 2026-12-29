# Database Standard (PostgreSQL and Prisma)

**Status:** Mandatory for new and changed code. Compared with the code on 2026-12-29.
**Applies to:** `apps/mylife-os-server/prisma/` and every query in the server.

---

## 1. Rules that protect the data

1. **Ask before every change to the schema**, and before running any command that changes a database (section 7).
2. Never drop a table or column, rename one, change its type or make it required without approval of exactly that.
3. Never edit or delete a migration that is already in Git. Write a new one.
4. Never run `db:push` or `db:reset` on a database with data you want to keep.
5. An approved plan to write a migration does not include running it.

---

## 2. Tables and columns

`prisma/schema.prisma` holds all tables. New ones follow the ones that exist:

| Item | Rule | Example |
|---|---|---|
| Model | PascalCase, one row | `SongFolder` |
| Table | snake_case, plural, with `@@map` | `@@map("song_folders")` |
| Field and column | camelCase, snake_case column with `@map` | `folderId @map("folder_id")` |
| Id | `String @id @default(uuid()) @db.Uuid` | |
| Owner | `userId` with a relation to `user`, `onDelete: Cascade` | |
| Times | `createdAt @default(now())`, `updatedAt @updatedAt` | |
| Enum | PascalCase, values in UPPER_CASE, with `@@map` | `SongStatus` |
| Meaning that the name does not show | a `///` comment | |

**Easy to mix up:** `Account` is a sign-in account (`auth_accounts`). An account with money is `FinanceAccount`
(`finance_accounts`). The table of users is the model `user`, in lower case.

### Types

| Value | Type | Rule |
|---|---|---|
| Money | `Decimal @db.Decimal(18, 2)` | Never `Float`. Always know its currency |
| Exchange rate | `Decimal @db.Decimal(20, 8)` | |
| A day (birthday, due date) | `DateTime @db.Date` | A day in the user's calendar, without a time |
| A moment | `DateTime` | Stored in UTC, shown in the time zone of the user |
| Long text | `String @db.Text` | |
| File size | `BigInt` | |

Calculate with `Decimal` methods (`.plus`, `.gt`), never with `+` or `<`: those compare the text, so
`"9" >= "10"` is true. The helpers are in `modules/finance/finance.utils.ts`.

### When the parent is deleted

| `onDelete` | Use when |
|---|---|
| `Cascade` | The row means nothing without its parent |
| `Restrict` | The parent must not disappear while it is used (an account with transactions, a file in use) |
| `SetNull` | The row stays useful without it (a song without its folder) |

---

## 3. Rules inside the database

Validation in the API can be passed by two requests at once or by a script. A rule that must always hold is also in
the database:

- **Unique:** `@@unique([userId, name])`. Turn the error into a message with `isUniqueViolation`.
- **Values:** a `CHECK` rule in the migration. Prisma does not show it in the schema.
  - Write each on **one line**: `ALTER TABLE "x" ADD CONSTRAINT "x_amount_check" CHECK ("amount" > 0);`.
    Another form is not found by `db:check-rules`.
  - Add an example of good and bad values in `src/utils/util.databaseRules.test.ts`. The test fails without it.
- **Foreign keys:** each needs an index that starts with it. A test checks this.

Add an index for a query that a page really runs, usually `[userId, <sort or filter>]`. Do not add an index that is
the first part of another one.

---

## 4. Queries

- Every query on a user's data has `userId` in its `where`. A table without `userId` (for example `SongVersion`) is
  limited through its parent, or its parent is checked first.
- `findUnique({ where: { id } })` does not check the owner. Use `findFirst({ where: { id, userId } })`.
- To change or delete, use `updateMany` or `deleteMany` with `{ id, userId }` and check `count`. Use `update` by
  `id` only after the owner was checked in the same service method.
- Use `select` with the fields you need, in a constant such as `FOLDER_SELECT`.
- Sort by a second field too (`[{ createdAt: "desc" }, { id: "desc" }]`), so that pages do not repeat rows.
- No query in a loop, and no list without a limit.
- Do not use `$queryRawUnsafe` or `$executeRawUnsafe`. Only the script `check-database-rules.ts` does, with SQL
  from the migration files. If raw SQL is really needed, use the tagged form `` $queryRaw`...` ``.

### Two requests at the same time

Do not read a value, decide, and then write without protection. The project uses:

| Problem | Way | Example |
|---|---|---|
| The same name twice | Unique rule and `isUniqueViolation` | `modules/music/folders` |
| A step that may happen only once | `updateMany` with the old value in `where`, then check `count` | `moveDue` in `recurring.repository.ts` |
| A limit on the number of rows | Lock the parent row first, then count | `lockTransaction` in `attachments.repository.ts` |

---

## 5. Deleting

| Kind | How it works |
|---|---|
| Data of the user | `TrashServices.moveToTrash(tx, userId, entity, ref)` copies the rows to `trash_items` and deletes them. Restorable for 30 days |
| Files | The row in `media_assets` is marked `DELETED`, and a clean-up removes the file from storage later |
| Gallery items, messages, users | They have a `deletedAt`. Every query must leave out the deleted ones |

Do not add `deletedAt` to a new table. Use the trash.

### A new table with data of a user also needs

- [ ] A handler in `modules/settings/trash/` and an entry in `TRASH_ENTITIES`, when the user can delete it
- [ ] Its rows in the data export (`modules/settings/backup/backup.repository.ts`)
- [ ] A link in `UNLINKED_ASSET` and `ASSET_SELECT` (`modules/media/media.repository.ts`), when it uses files.
      **Without it the clean-up deletes files that are still in use.**

---

## 6. Writing a migration

1. Explain what changes, which rows are touched and what can go wrong. Wait for approval.
2. Change `schema.prisma`.
3. Add `prisma/migrations/<YYYYMMDDHHMMSS>_<what_it_does>/migration.sql`. To let Prisma write it without applying
   it, run `bunx prisma migrate dev --create-only`. That needs approval too: it connects to `DATABASE_URL`, and
   Prisma may ask to **reset** the database when the two differ. Never answer yes to that.
4. Start the file with a comment: what it does, what happens to existing rows, and what to do before it.
5. Read the SQL. Look for `DROP`, `ALTER COLUMN ... TYPE` and `SET NOT NULL`.
6. Run `bun run db:generate`. The client in `src/generated` is in Git: commit it with the schema.
7. Run `bun test` in the server. It applies **every** migration to an empty PostgreSQL in memory (PGlite), so a
   mistake in the SQL is found without a real database.

That test starts with empty tables. It does not show what happens to rows that exist: say so in the report.

### Changes that can lose data

Do them in separate steps, each with its own approval:

1. Add the new column and let the code fill both.
2. Copy the old values.
3. Let the code use only the new column.
4. Drop the old column in a later release, after a backup. The migration stops when something would be lost, like
   `20261225120000_drop_legacy_file_columns`.

A new required column needs a default or the steps above.

---

## 7. Commands

Run them from the repository root. They use `DATABASE_URL` in `apps/mylife-os-server/.env`: check which
database that is, without showing the value.

| Command | Does | Approval |
|---|---|---|
| `bun run db:generate` | Writes the Prisma client | No |
| `bun run db:status` | Shows which migrations are missing. Only reads | No |
| `bun run db:check-rules` (in `apps/mylife-os-server`) | Counts rows that break a `CHECK` rule. Only reads | No |
| `bun run db:migrate` | Writes and applies migrations (development) | **Every time** |
| `bun run docker:migrate`, `prisma migrate deploy` | Applies migrations (production) | **Every time**, after a backup |
| `bun run db:push` | Changes the tables without a migration | **Every time.** Not for a database with real data |
| `bun run db:reset` | Deletes all data | **Every time.** Never on production |
| `bun run db:studio` | Opens an editor that can change real rows | **Every time** |

Migrations do not run when the server starts. How to run them in production: `docs/operations/DOCKER.md`, section 3.

---

## 8. Known issues (do not copy, do not fix without approval)

- `ListeningHistory.completionRate` is a `Float`. That is fine for a percentage, and wrong for money.
- `user.deletedAt` is `@db.Timestamp`; all other moments use the default type.
- The first migrations have no useful name (`_y`, or none). Do not rename them.
- A change to `schema.prisma` without a migration is not found by CI.

---

## 9. Checklist

- [ ] The change to the schema was approved.
- [ ] Names, types, `onDelete` and indexes follow section 2 and 3.
- [ ] The migration has a comment, and I read every line of its SQL.
- [ ] Trash, data export and `UNLINKED_ASSET` know the new table.
- [ ] Every query is limited to the user.
- [ ] `src/generated` is updated, and `bun test` passes.
- [ ] The report says whether the migration was run, and on what.

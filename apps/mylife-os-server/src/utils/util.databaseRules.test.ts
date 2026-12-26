import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { findBrokenRules, readDatabaseRules, readMigrations } from "./util.databaseRules";
import { isCheckViolation } from "./util.prismaErrors";
import { createTestDatabase } from "./util.testDatabase";

type Values = Record<string, string | number | null>;
interface Example {
    table: string;
    /** Rows that must be saved, with the limits themselves. */
    ok: Values[];
    /** Rows the rule must refuse. */
    bad: Values[];
}

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const positive = (table: string, column: string): Example => ({ table, ok: [{ [column]: 0.01 }], bad: [{ [column]: 0 }, { [column]: -5 }] });
const notNegative = (table: string, column: string): Example => ({ table, ok: [{ [column]: 0 }], bad: [{ [column]: -1 }] });
const range = (table: string, column: string, min: number, max: number): Example => ({
    table,
    ok: [{ [column]: min }, { [column]: max }],
    bad: [{ [column]: min - 1 }, { [column]: max + 1 }],
});
/** The same day is fine, and so is a missing one. */
const inOrder = (table: string, start: string, end: string): Example => ({
    table,
    ok: [{ [start]: "2026-12-01", [end]: "2026-12-01" }, { [start]: "2026-12-01", [end]: null }],
    bad: [{ [start]: "2026-12-02", [end]: "2026-12-01" }],
});
const twoOf = (table: string, one: string, other: string): Example => ({ table, ok: [{ [one]: A, [other]: B }], bad: [{ [one]: A, [other]: A }] });
const ratios = (needs_ratio: number, wants_ratio: number, savings_ratio: number) => ({ needs_ratio, wants_ratio, savings_ratio });

const EXAMPLES: Record<string, Example> = {
    transactions_amount_check: positive("transactions", "amount"),
    transactions_total_bill_amount_check: {
        table: "transactions",
        ok: [{ amount: 50, total_bill_amount: 50 }, { amount: 50, total_bill_amount: null }],
        bad: [{ amount: 50, total_bill_amount: 49.99 }],
    },
    transfers_amount_check: positive("transfers", "amount"),
    transfers_to_amount_check: positive("transfers", "to_amount"),
    transfers_exchange_rate_check: positive("transfers", "exchange_rate"),
    transfers_different_accounts_check: twoOf("transfers", "from_account_id", "to_account_id"),
    recurring_expenses_amount_check: positive("recurring_expenses", "amount"),
    recurring_expenses_dates_check: inOrder("recurring_expenses", "start_date", "end_date"),
    savings_goals_target_amount_check: positive("savings_goals", "target_amount"),
    savings_contributions_amount_check: { table: "savings_contributions", ok: [{ amount: 1 }, { amount: -1 }], bad: [{ amount: 0 }] },
    debts_principal_amount_check: positive("debts", "principal_amount"),
    debt_payments_amount_check: positive("debt_payments", "amount"),
    monthly_budgets_month_check: range("monthly_budgets", "month", 1, 12),
    monthly_budgets_year_check: range("monthly_budgets", "year", 2000, 2100),
    monthly_budgets_planned_income_amount_check: notNegative("monthly_budgets", "planned_income_amount"),
    monthly_budgets_ratios_check: {
        table: "monthly_budgets",
        ok: [ratios(100, 0, 0), ratios(50, 30, 20)],
        bad: [ratios(50, 30, 21), ratios(50, 30, 19), ratios(110, -10, 0)],
    },
    category_budgets_planned_amount_check: notNegative("category_budgets", "planned_amount"),
    activities_times_check: {
        table: "activities",
        ok: [{ start_at: "2026-12-01T08:00:00Z", end_at: "2026-12-01T09:00:00Z" }, { start_at: "2026-12-01T08:00:00Z", end_at: null }],
        bad: [{ start_at: "2026-12-01T08:00:00Z", end_at: "2026-12-01T07:59:00Z" }],
    },
    goals_progress_check: range("goals", "progress", 0, 100),
    goals_dates_check: inOrder("goals", "start_date", "target_date"),
    goal_progress_logs_progress_check: {
        table: "goal_progress_logs",
        ok: [{ previous_progress: 0, progress: 100 }, { previous_progress: 100, progress: 0 }],
        bad: [{ previous_progress: -1, progress: 5 }, { previous_progress: 5, progress: 101 }],
    },
    habits_target_count_check: range("habits", "target_count", 1, 7),
    habits_dates_check: inOrder("habits", "start_date", "end_date"),
    habit_logs_count_check: notNegative("habit_logs", "count"),
    learning_records_duration_minutes_check: range("learning_records", "duration_minutes", 1, 1440),
    song_versions_version_number_check: { table: "song_versions", ok: [{ version_number: 1 }], bad: [{ version_number: 0 }] },
    playlist_items_position_check: notNegative("playlist_items", "position"),
    listening_histories_seconds_check: {
        table: "listening_histories",
        ok: [{ last_position: 0, duration: 0 }],
        bad: [{ last_position: -1, duration: 0 }, { last_position: 0, duration: -1 }],
    },
    listening_histories_completion_rate_check: range("listening_histories", "completion_rate", 0, 100),
    media_assets_size_check: {
        table: "media_assets",
        ok: [{ size_bytes: 0, duration_seconds: null }, { size_bytes: 1, duration_seconds: 0 }],
        bad: [{ size_bytes: -1, duration_seconds: null }, { size_bytes: 1, duration_seconds: -1 }],
    },
    friendships_two_users_check: twoOf("friendships", "user_a_id", "user_b_id"),
    user_blocks_two_users_check: twoOf("user_blocks", "blocker_id", "blocked_id"),
};

interface Column { name: string; type: string; category: string; label: string | null }

/** Any valid value for a required column the example does not care about. */
const anyValue = ({ name, type, category, label }: Column): string | number => {
    if (name === "year") return 2026;
    if (label !== null) return label;
    if (type === "uuid" || category === "S") return crypto.randomUUID();
    return category === "D" ? "2026-12-01T00:00:00Z" : 1;
};

const insert = async (db: PGlite, table: string, values: Values) => {
    const { rows } = await db.query<Column>(
        `SELECT a.attname AS name, t.typname AS type, t.typcategory AS category,
                (SELECT enumlabel FROM pg_enum WHERE enumtypid = t.oid ORDER BY enumsortorder LIMIT 1) AS label
         FROM pg_attribute a JOIN pg_type t ON t.oid = a.atttypid
         WHERE a.attrelid = $1::regclass AND a.attnum > 0 AND NOT a.attisdropped AND a.attnotnull AND NOT a.atthasdef`,
        [table]
    );
    const row: Values = { ...Object.fromEntries(rows.map((column) => [column.name, anyValue(column)])), ...values };
    const names = Object.keys(row);
    await db.query(
        `INSERT INTO "${table}" (${names.map((name) => `"${name}"`).join(", ")}) VALUES (${names.map((_, n) => `$${n + 1}`).join(", ")})`,
        Object.values(row)
    );
};
const refusal = async (promise: Promise<unknown>) => {
    const error = (await promise.then(() => null, (reason: unknown) => reason)) as { code?: string; constraint?: string } | null;
    return error && { code: error.code, constraint: error.constraint };
};
const countIn = (db: PGlite) => async (sql: string) => (await db.query<{ count: number }>(sql)).rows[0]!.count;

const databases: PGlite[] = [];
const open = async (migrations?: string[]) => {
    const db = await createTestDatabase(migrations);
    // Rows are saved without the rows they point to: only the rules on values are tested here.
    await db.exec("SET session_replication_role = replica");
    databases.push(db);
    return db;
};
afterAll(async () => {
    for (const db of databases) await db.close();
});

describe("database rules", () => {
    let db: PGlite;
    beforeAll(async () => {
        db = await open();
    }, 30_000);

    it("every rule of the database is read from the migrations and has an example here", async () => {
        const { rows } = await db.query<{ name: string }>(
            "SELECT conname AS name FROM pg_constraint WHERE contype = 'c' AND connamespace = 'public'::regnamespace"
        );
        const inDatabase = rows.map((row) => row.name).sort();
        expect(readDatabaseRules().map((rule) => rule.name).sort()).toEqual(inDatabase);
        expect(Object.keys(EXAMPLES).sort()).toEqual(inDatabase);
    });

    for (const [constraint, { table, ok, bad }] of Object.entries(EXAMPLES)) {
        it(`${constraint}: saves right values and refuses wrong ones`, async () => {
            for (const values of ok) await insert(db, table, values);
            for (const values of bad) expect(await refusal(insert(db, table, values))).toEqual({ code: "23514", constraint });
        });
    }

    it("still lets an account open below zero", async () => {
        await insert(db, "finance_accounts", { opening_balance: -100 });
    });

    it("every foreign key has an index that starts with it", async () => {
        const { rows } = await db.query<{ key: string }>(
            `SELECT c.conrelid::regclass::text || '.' || a.attname AS key
             FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
             WHERE c.contype = 'f' AND NOT EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1])`
        );
        expect(rows).toEqual([]);
    });
});

describe("counting rows that break a rule", () => {
    it("finds them before the rules exist, keeps empty values, and changes nothing", async () => {
        const db = await open(readMigrations().filter((sql) => !sql.includes("CHECK (")));
        await insert(db, "transactions", { amount: -5 });
        await insert(db, "transactions", { amount: 0 });
        await insert(db, "transactions", { amount: 10, total_bill_amount: null });
        await insert(db, "monthly_budgets", { month: 13, year: 2026 });

        const before = (await db.query(`SELECT * FROM "transactions" ORDER BY id`)).rows;
        await db.exec("BEGIN TRANSACTION READ ONLY");
        const broken = await findBrokenRules(countIn(db));
        await db.exec("COMMIT");
        expect(broken.map(({ name, rows }) => [name, rows])).toEqual([["transactions_amount_check", 2], ["monthly_budgets_month_check", 1]]);
        expect((await db.query(`SELECT * FROM "transactions" ORDER BY id`)).rows).toEqual(before);
    }, 30_000);

    it("a rule dropped by a later migration no longer counts", () => {
        const add = `ALTER TABLE "a" ADD CONSTRAINT "a_n_check" CHECK ("n" > 0);`;
        expect(readDatabaseRules([add])).toEqual([{ table: "a", name: "a_n_check", expression: `"n" > 0` }]);
        expect(readDatabaseRules([add, `ALTER TABLE "a" DROP CONSTRAINT "a_n_check";`])).toEqual([]);
    });
});

describe("isCheckViolation", () => {
    it("knows the error Prisma gives for a refused value, and no other", () => {
        const prismaError = (originalCode: string) => Object.assign(new Error("x"), { code: "P2039", meta: { driverAdapterError: { cause: { originalCode } } } });
        expect(isCheckViolation(prismaError("23514"))).toBe(true);
        for (const other of [prismaError("40001"), new Error("x"), { code: "P2002" }, null, undefined]) expect(isCheckViolation(other)).toBe(false);
    });
});

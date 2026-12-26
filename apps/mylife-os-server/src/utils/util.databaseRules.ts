import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

export const MIGRATIONS_FOLDER = resolve(import.meta.dir, "../../prisma/migrations");

/** A CHECK constraint of the database, as written in a migration. */
export interface DatabaseRule {
    table: string;
    name: string;
    /** SQL that must not be false for any row of the table. */
    expression: string;
}

/** SQL of every migration, oldest first. */
export const readMigrations = (folder: string = MIGRATIONS_FOLDER): string[] =>
    readdirSync(folder, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
        .map((name) => readFileSync(join(folder, name, "migration.sql"), "utf8"));

const RULE_LINE = /^ALTER TABLE "(\w+)" (?:ADD CONSTRAINT "(\w+)" CHECK \((.+)\)|DROP CONSTRAINT "(\w+)");\s*$/gm;

/** The rules in force after these migrations: the ones added, without the ones dropped later. */
export const readDatabaseRules = (migrations: string[] = readMigrations()): DatabaseRule[] => {
    const rules = new Map<string, DatabaseRule>();
    for (const [, table, name, expression, dropped] of migrations.join("\n").matchAll(RULE_LINE)) {
        if (dropped) rules.delete(dropped);
        else if (table && name && expression) rules.set(name, { table, name, expression });
    }
    return [...rules.values()];
};

export interface BrokenRule extends DatabaseRule {
    rows: number;
}

/** Counts the rows that break a rule; it only reads. Like CHECK, a rule on an empty (null) value is not broken. */
export const findBrokenRules = async (
    count: (sql: string) => Promise<number>,
    rules: DatabaseRule[] = readDatabaseRules()
): Promise<BrokenRule[]> => {
    const broken: BrokenRule[] = [];
    for (const rule of rules) {
        const rows = await count(`SELECT count(*)::int AS "count" FROM "${rule.table}" WHERE NOT (${rule.expression})`);
        if (rows > 0) broken.push({ ...rule, rows });
    }
    return broken;
};

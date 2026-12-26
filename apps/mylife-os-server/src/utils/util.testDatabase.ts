import { PGlite } from "@electric-sql/pglite";
import { readMigrations } from "./util.databaseRules";

/** Tests only: a new PostgreSQL in memory with every migration applied. It never reaches a real database. */
export const createTestDatabase = async (migrations: string[] = readMigrations()): Promise<PGlite> => {
    const db = new PGlite();
    for (const sql of migrations) await db.exec(sql);
    return db;
};

import { PGlite } from "@electric-sql/pglite";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "@/server/generated/client";
import { readMigrations } from "./util.databaseRules";

/** Tests only: a new PostgreSQL in memory with every migration applied. It never reaches a real database. */
export const createTestDatabase = async (migrations: string[] = readMigrations()): Promise<PGlite> => {
    const db = new PGlite();
    for (const sql of migrations) await db.exec(sql);
    return db;
};

type ParserOf = (type: number, format: "text") => (value: string) => unknown;
type PrismaQuery = { text: string; values: unknown[]; types: { getTypeParser: ParserOf } };

/** Gives the queries of Prisma to the database in memory, where Prisma expects a pool of connections. */
class MemoryPool extends pg.Pool {
    constructor(db: PGlite) {
        super();
        // Every value as text first, then read by the parser Prisma names: the same as with a real connection.
        const asText = Object.fromEntries(Object.keys(db.parsers).map((type) => [type, (value: string) => value]));
        const query = async ({ text, values, types }: PrismaQuery) => {
            const { rows, fields, affectedRows } = await db.query<(string | null)[]>(text, values, { rowMode: "array", parsers: asText });
            const parsers = fields.map(({ dataTypeID }) => types.getTypeParser(dataTypeID, "text"));
            const parsed = rows.map((row) => row.map((value, index) => (value === null ? null : parsers[index]!(value))));
            return { rows: parsed, fields, rowCount: affectedRows ?? rows.length };
        };
        const connection = { query, release: () => undefined, on: () => undefined, removeListener: () => undefined };
        Object.assign(this, { query, connect: async () => connection });
    }
}

/**
 * Tests only: Prisma on a database of createTestDatabase. It has one connection, so let one transaction end before
 * the next begins.
 */
export const createTestPrisma = (db: PGlite): PrismaClient => new PrismaClient({ adapter: new PrismaPg(new MemoryPool(db)) });

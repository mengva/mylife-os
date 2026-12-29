// Counts the rows that break a CHECK rule of prisma/migrations (see docs/operations/DOCKER.md). It only reads.
//   bun run db:check-rules    run it before a migration that adds rules: one bad row stops the migration
import "../config/config.env";
import { prisma } from "../config/config.db";
import { findBrokenRules, readDatabaseRules } from "../utils/util.databaseRules";

try {
    const rules = readDatabaseRules();
    const broken = await prisma.$transaction(
        async (db) => {
            await db.$executeRawUnsafe("SET TRANSACTION READ ONLY");
            // The SQL is made of the migration files only.
            return findBrokenRules(async (sql) => (await db.$queryRawUnsafe<{ count: number }[]>(sql))[0]?.count ?? 0, rules);
        },
        { timeout: 60_000 }
    );
    for (const { table, name, expression, rows } of broken) console.log(`${table}: ${rows} row(s) break ${name}: ${expression}`);
    console.log(
        broken.length > 0
            ? `${broken.length} of ${rules.length} rules are broken. Nothing was changed. Correct these rows before the migration.`
            : `All ${rules.length} rules hold.`
    );
    if (broken.length > 0) process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}

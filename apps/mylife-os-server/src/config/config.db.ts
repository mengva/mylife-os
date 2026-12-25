import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/client';
import { env } from './config.env';
import { logError, logInfo } from '../server/server.banner';

const adapter = new PrismaPg({
    connectionString: env("DATABASE_URL"),
});

export const prisma = new PrismaClient({ adapter });

export async function connectPostgreSqlDB() {
    try {
        await prisma.$connect();
        logInfo('Prisma connected');
    } catch (error) {
        logError('Prisma database connection failed:', error);
        process.exit(1);
    }
}
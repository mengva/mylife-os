import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/client';
import { env } from './config.env';

const adapter = new PrismaPg({
    connectionString: env("DATABASE_URL"),
});

export const prisma = new PrismaClient({ adapter });

export async function connectPostgreSqlDB() {
    try {
        await prisma.$connect();
        console.log('✅ Prisma connected to database successfully');
    } catch (error) {
        console.error('❌ Prisma database connection failed:', error);
        process.exit(1);
    }
}
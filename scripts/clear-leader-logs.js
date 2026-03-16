
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- Clearing Leader Logs for Jan 2026 ---');
    // Range: Jan 1 2026 to Jan 31 2026
    const start = new Date('2026-01-01T00:00:00.000Z');
    const end = new Date('2026-01-31T23:59:59.999Z');

    try {
        const { count } = await prisma.leaderLog.deleteMany({
            where: {
                timestamp: {
                    gte: start,
                    lte: end
                }
            }
        });
        console.log(`Successfully deleted ${count} LeaderLog entries.`);
    } catch (e) {
        console.error("Delete failed:", e);
    }
}

main().finally(async () => await prisma.$disconnect());

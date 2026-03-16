
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    // 2026-01-20 UTC full range
    const start = new Date('2026-01-20T00:00:00.000Z');
    const end = new Date('2026-01-20T23:59:59.999Z');

    console.log(`Deleting all logs between ${start.toISOString()} and ${end.toISOString()}`);

    try {
        const { count } = await prisma.staffLog.deleteMany({
            where: {
                timestamp: {
                    gte: start,
                    lte: end
                }
            }
        });
        console.log(`Successfully deleted ${count} logs.`);
    } catch (e) {
        console.error("Delete failed:", e);
    }
}

main().finally(async () => await prisma.$disconnect());


require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- Counting Logs ---');
    try {
        const count = await prisma.staffLog.count();
        console.log(`Total Logs in DB: ${count}`);

        const todayStart = new Date('2026-01-20T00:00:00.000Z');
        const todayLogs = await prisma.staffLog.findMany({
            where: {
                timestamp: { gte: todayStart }
            },
            include: { user: true }
        });

        console.log(`Logs since 2026-01-20: ${todayLogs.length}`);
        todayLogs.forEach(l => {
            console.log(`- [${l.timestamp.toISOString()}] User: ${l.user?.name} (${l.user?.email}) | Task: ${l.taskId}`);
        });

    } catch (e) {
        console.error("DB Error:", e);
    }
}
main().finally(async () => await prisma.$disconnect());

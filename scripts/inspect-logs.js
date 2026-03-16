
// Load env
require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- Inspecting Logs ---');
    // Set range for Jan 20
    const start = new Date('2026-01-20T00:00:00.000Z');
    const end = new Date('2026-01-20T23:59:59.999Z');

    const logs = await prisma.staffLog.findMany({
        where: {
            timestamp: {
                gte: start,
                lte: end
            }
        },
        include: {
            user: { select: { name: true } }
        },
        orderBy: { timestamp: 'desc' }
    });

    console.log(`Found ${logs.length} logs for Jan 20.`);
    logs.forEach((log, index) => {
        console.log(`[${index + 1}] User: ${log.user?.name} | Task: ${log.taskId} | Time: ${new Date(log.timestamp).toLocaleString()}`);
    });
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Inspecting ALL Logs for Printing (Feb 2026) ---');

    // 1. Fetch Failed Logs for Feb
    const startOfMonth = new Date('2026-02-01T00:00:00Z');
    const endOfMonth = new Date('2026-03-01T00:00:00Z');

    const logs = await prisma.staffLog.findMany({
        where: {
            department: 'Printing',
            timestamp: { gte: startOfMonth, lt: endOfMonth }
        },
        select: {
            id: true,
            taskId: true,
            department: true,
            timestamp: true,
            status: true,
            shiftName: true,
            shiftId: true
        },
        orderBy: { timestamp: 'asc' }
    });

    console.log(`Total Logs (Printing, Feb): ${logs.length}`);

    // 2. Group by Date
    const byDate: Record<string, any[]> = {};

    logs.forEach(l => {
        const dateStr = l.timestamp.toISOString().split('T')[0]; // YYYY-MM-DD (UTC)
        if (!byDate[dateStr]) byDate[dateStr] = [];
        byDate[dateStr].push(l);
    });

    console.log('\nBreakdown by Date (UTC):');
    for (const [date, daysLogs] of Object.entries(byDate)) {
        const failedCount = daysLogs.filter(l => l.status === 'Failed').length;
        const total = daysLogs.length;
        console.log(`  ${date}: ${total} logs (${failedCount} Failed)`);

        daysLogs.slice(0, 5).forEach(l => {
            console.log(`    - [${l.status}] ${l.taskId} @ ${l.timestamp.toISOString()}`);
        });
        if (daysLogs.length > 5) console.log(`    ... and ${daysLogs.length - 5} more`);
    }
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

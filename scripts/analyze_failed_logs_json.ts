import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Inspecting ALL Logs for Printing (Feb 2026) -> JSON ---');

    const startOfMonth = new Date('2026-02-01T00:00:00Z');
    const endOfMonth = new Date('2026-03-01T00:00:00Z');

    const logs = await prisma.staffLog.findMany({
        where: {
            department: 'Printing',
            timestamp: { gte: startOfMonth, lt: endOfMonth },
            // Only care about Failed/Completed to see the count
        },
        select: {
            id: true,
            taskId: true,
            department: true,
            timestamp: true,
            status: true,
            shiftName: true
        },
        orderBy: { timestamp: 'asc' }
    });

    console.log(`Found ${logs.length} logs.`);

    fs.writeFileSync('logs_analysis.json', JSON.stringify(logs, null, 2), 'utf8');
    console.log('Written to logs_analysis.json');
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanup() {
    console.log("Starting cleanup of duplicate StaffLogs...");

    // Fetch all logs from the last 2 days (to be safe)
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    const logs = await prisma.staffLog.findMany({
        where: {
            timestamp: { gte: twoDaysAgo }
        },
        orderBy: { timestamp: 'desc' }
    });

    console.log(`Found ${logs.length} logs to check.`);

    const seen = new Set<string>();
    const toDelete: string[] = [];

    for (const log of logs) {
        // Use a simple key: taskId + staffId + Day + ShiftName (if exists)
        // Since shift windows are usually 8-12 hours, grouping by Date + ShiftName is safest.
        const dateStr = log.timestamp.toISOString().split('T')[0];
        const key = `${log.taskId}-${log.staffId}-${dateStr}-${log.shiftName || 'none'}`;

        if (seen.has(key)) {
            toDelete.push(log.id);
        } else {
            seen.add(key);
        }
    }

    console.log(`Identified ${toDelete.length} duplicates to delete.`);

    if (toDelete.length > 0) {
        const deleted = await prisma.staffLog.deleteMany({
            where: {
                id: { in: toDelete }
            }
        });
        console.log(`Successfully deleted ${deleted.count} duplicates.`);
    } else {
        console.log("No duplicates found.");
    }
}

cleanup()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

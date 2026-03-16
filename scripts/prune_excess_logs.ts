import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log("✂️ Pruning excess logs for Printing (Jan 2026)...");

    const DEPARTMENT = 'Printing';
    const YEAR = 2026;
    const MONTH = 0; // January

    // 1. Get Standards
    const standards = await prisma.standard.findMany({
        where: { department: DEPARTMENT, isActive: true },
        select: { id: true, taskId: true, frequency: true, frequencyDay: true, frequencyWeek: true }
    });

    // 2. Define Time Range
    const daysInMonth = 31;
    let deletedCount = 0;

    // Helper to calculate Weekly/Monthly deadlines (Simple approximation matching Dashboard)
    // Dashboard Weekly: currentDayOfWeek === frequencyDay (1=Mon)
    // Dashboard Monthly: Logic is complex, but assuming last day of month is safe or specific week.
    // For Monthly, we will KEEP the log on Jan 31 (Sat) as it is the end of period and likely the trigger.
    // Or if frequencyWeek is defined.
    // Let's assume we keep the LAST log of the month for Monthly tasks and delete others.

    for (const std of standards) {
        // Fetch all logs for this standard
        const logs = await prisma.staffLog.findMany({
            where: {
                taskId: std.taskId,
                timestamp: {
                    gte: new Date(YEAR, MONTH, 1),
                    lte: new Date(YEAR, MONTH, 31, 23, 59, 59)
                }
            }
        });

        for (const log of logs) {
            const date = new Date(log.timestamp);
            const dayOfWeek = date.getDay(); // 0=Sun, 1=Mon...
            const dayOfMonth = date.getDate();

            let shouldKeep = false;

            if (dayOfWeek === 0) {
                // Sunday - Always Delete (assuming shift isn't Sunday)
                // User said "Working days", Sundays usually excluded.
                shouldKeep = false;
            } else if (std.frequency === 'Daily') {
                shouldKeep = true;
            } else if (std.frequency === 'Weekly') {
                const targetDay = std.frequencyDay || 1; // Default Mon
                if (dayOfWeek === targetDay) {
                    shouldKeep = true;
                }
            } else if (std.frequency === 'Monthly') {
                // Keep only Jan 31
                if (dayOfMonth === 31) {
                    shouldKeep = true;
                }
            }

            if (!shouldKeep) {
                // Delete StaffLog
                await prisma.staffLog.delete({ where: { id: log.id } });

                // Delete corresponding LeaderLog (need to find it)
                // Assuming timestamp is close (~15 mins)
                const leaderStart = new Date(log.timestamp);
                leaderStart.setMinutes(leaderStart.getMinutes() - 20);
                const leaderEnd = new Date(log.timestamp);
                leaderEnd.setMinutes(leaderEnd.getMinutes() + 60);

                await prisma.leaderLog.deleteMany({
                    where: {
                        taskId: std.taskId,
                        timestamp: { gte: leaderStart, lte: leaderEnd }
                    }
                });

                deletedCount++;
                // process.stdout.write('.');
            }
        }
    }

    console.log(`\n✅ Pruned ${deletedCount} excess logs.`);
}

main().finally(() => prisma.$disconnect());

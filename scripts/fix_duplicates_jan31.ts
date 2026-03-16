import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("🧹 Deduplicating Printing Logs for Jan 31, 2026...");
    const start = new Date(2026, 0, 31, 0, 0, 0);
    const end = new Date(2026, 0, 31, 23, 59, 59);
    const dept = 'Printing';

    // 1. Staff Logs
    const staffLogs = await prisma.staffLog.findMany({
        where: { department: dept, timestamp: { gte: start, lte: end } },
        orderBy: { timestamp: 'asc' }
    });

    const seenStaff = new Set();
    let deletedStaffCount = 0;
    for (const log of staffLogs) {
        const key = `${log.taskId}-${log.staffId}`; // Log per task per user
        if (seenStaff.has(key)) {
            // Duplicate
            await prisma.staffLog.delete({ where: { id: log.id } });
            deletedStaffCount++;
        } else {
            seenStaff.add(key);
        }
    }
    console.log(`- Deleted ${deletedStaffCount} duplicate Staff Logs.`);

    // 2. Leader Logs
    const leaderLogs = await prisma.leaderLog.findMany({
        where: { department: dept, timestamp: { gte: start, lte: end } },
        orderBy: { timestamp: 'asc' }
    });

    const seenLeader = new Set();
    let deletedLeaderCount = 0;
    for (const log of leaderLogs) {
        const key = `${log.taskId}-${log.leaderId}`;
        if (seenLeader.has(key)) {
            await prisma.leaderLog.delete({ where: { id: log.id } });
            deletedLeaderCount++;
        } else {
            seenLeader.add(key);
        }
    }
    console.log(`- Deleted ${deletedLeaderCount} duplicate Leader Logs.`);
}

main().finally(() => prisma.$disconnect());

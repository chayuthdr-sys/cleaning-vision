import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const department = "PRINTING";
    const monthStr = "2026-01";
    const [year, month] = monthStr.split('-').map(Number);
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);

    console.log(`Inspecting logs for ${department} in ${monthStr}`);

    const standards = await prisma.standard.findMany({
        where: { department, isActive: true }
    });
    console.log(`Total Standards: ${standards.length}`);

    const leaderLogs = await prisma.leaderLog.findMany({
        where: {
            department,
            timestamp: { gte: start, lte: end }
        },
        include: { leader: true }
    });
    console.log(`Total LeaderLogs: ${leaderLogs.length}`);

    if (leaderLogs.length > 0) {
        console.log(`First log sample:`, {
            taskId: leaderLogs[0].taskId,
            timestamp: leaderLogs[0].timestamp,
            leaderShiftId: leaderLogs[0].leader?.shiftId
        });
    }

    // Check specific day (Jan 1)
    const jan1Start = new Date(2026, 0, 1, 0, 0, 0);
    const jan1End = new Date(2026, 0, 1, 23, 59, 59);
    const jan1Logs = leaderLogs.filter(l => l.timestamp >= jan1Start && l.timestamp <= jan1End);
    console.log(`Jan 1 Logs: ${jan1Logs.length}`);

}

main().finally(() => prisma.$disconnect());

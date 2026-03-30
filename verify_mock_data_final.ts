
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const depts = ["ADMINISTRATION", "OFFICE"];
    const start = new Date(Date.UTC(2026, 0, 1));
    const end = new Date(Date.UTC(2026, 2, 1));

    const staffLogsCount = await prisma.staffLog.count({
        where: { department: { in: depts }, timestamp: { gte: start, lt: end } }
    });

    const leaderLogsCount = await prisma.leaderLog.count({
        where: { department: { in: depts }, timestamp: { gte: start, lt: end } }
    });

    const areaLogsCount = await prisma.cleaningAreaLog.count({
        where: { department: { in: depts }, date: { gte: start, lt: end } }
    });

    const snapshotsCount = await prisma.areaAssignmentSnapshot.count({
        where: { department: { in: depts }, date: { gte: start, lt: end } }
    });

    console.log(`Final Verification Results for Jan-Feb 2026 (${depts.join(', ')}):`);
    console.log(`Staff Logs: ${staffLogsCount} (Expected: 708)`);
    console.log(`Leader Logs: ${leaderLogsCount} (Expected: 708)`);
    console.log(`Area Logs: ${areaLogsCount} (Expected: 236)`);
    console.log(`Snapshots: ${snapshotsCount} (Expected: 236)`);
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());

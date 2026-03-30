
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const deptName = "ADMINISTRATION";
    
    const staffLogsCount = await prisma.staffLog.count({
        where: { department: deptName, timestamp: { gte: new Date('2026-01-01'), lt: new Date('2026-03-01') } }
    });

    const leaderLogsCount = await prisma.leaderLog.count({
        where: { department: deptName, timestamp: { gte: new Date('2026-01-01'), lt: new Date('2026-03-01') } }
    });

    const areaLogsCount = await prisma.cleaningAreaLog.count({
        where: { department: deptName, date: { gte: new Date('2026-01-01'), lt: new Date('2026-03-01') } }
    });

    const snapshotsCount = await prisma.areaAssignmentSnapshot.count({
        where: { department: deptName, date: { gte: new Date('2026-01-01'), lt: new Date('2026-03-01') } }
    });

    console.log(`Verification Results for Jan-Feb 2026 (${deptName}):`);
    console.log(`Staff Logs: ${staffLogsCount}`);
    console.log(`Leader Logs: ${leaderLogsCount}`);
    console.log(`Area Logs: ${areaLogsCount}`);
    console.log(`Snapshots: ${snapshotsCount}`);
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

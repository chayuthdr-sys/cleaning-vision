import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("--- JAN 2026 PRINTING LOGS ---");
    const staffCount = await prisma.staffLog.count({
        where: {
            department: 'PRINTING',
            timestamp: {
                gte: new Date(2026, 0, 1),
                lt: new Date(2026, 1, 1)
            }
        }
    });
    const leaderCount = await prisma.leaderLog.count({
        where: {
            department: 'PRINTING',
            timestamp: {
                gte: new Date(2026, 0, 1),
                lt: new Date(2026, 1, 1)
            }
        }
    });
    console.log(`StaffLogs: ${staffCount}`);
    console.log(`LeaderLogs: ${leaderCount}`);
}

main().finally(() => prisma.$disconnect());

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("=== Safe Query for PRI-02-002 ===");

    // Check if the standard exists
    const std = await prisma.standard.findFirst({
        where: { taskId: 'PRI-02-002' }
    });
    console.log("Standard PRI-02-002:", std);

    // Check logs regardless of standard existence
    const logs = await prisma.leaderLog.findMany({
        where: { taskId: 'PRI-02-002' }
    });
    console.log(`Leader Logs for PRI-02-002: ${logs.length}`);

    // Check staff logs
    const staffLogs = await prisma.staffLog.findMany({
        where: { taskId: 'PRI-02-002' }
    });
    console.log(`Staff Logs for PRI-02-002: ${staffLogs.length}`);
}

main().finally(() => prisma.$disconnect());

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("--- เช็คข้อมูล T001 และ T002 ในตาราง LeaderLog ---");
    const logs = await prisma.leaderLog.findMany({
        where: {
            taskId: { in: ['T001', 'T002'] }
        }
    });
    console.log(logs);

    console.log("\n--- เช็คข้อมูล Standard ที่มีอยู่ในปัจจุบันของแผนก PRINTING ---");
    const stds = await prisma.standard.findMany({
        where: { department: 'PRINTING' },
        select: { taskId: true, locationName: true, isActive: true }
    });
    console.log(stds);
}

main().catch(console.error).finally(() => prisma.$disconnect());

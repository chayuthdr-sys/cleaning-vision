import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const s = await prisma.standard.findFirst({
        where: { taskId: 'PRI-02-002' },
        include: {
            cleaningArea: {
                include: { assignedUsers: true }
            }
        }
    });
    console.log("=== Standard PRI-02-002 ===");
    console.log(JSON.stringify(s, null, 2));

    const logs = await prisma.leaderLog.findMany({
        where: { taskId: 'PRI-02-002' }
    });
    console.log(`Logs for PRI-02-002: ${logs.length}`);
}

main().finally(() => prisma.$disconnect());

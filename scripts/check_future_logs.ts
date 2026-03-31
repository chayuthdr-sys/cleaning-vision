import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
    const logs = await prisma.leaderLog.findMany({
        where: {
            timestamp: {
                gte: new Date('2026-03-31T00:00:00.000Z'),
                lte: new Date('2026-03-31T23:59:59.999Z'),
            }
        },
        include: { leader: true }
    });
    console.log('LeaderLogs on March 31st:', JSON.stringify(logs, null, 2));
    
    const staffLogs = await prisma.staffLog.findMany({
        where: {
            timestamp: {
                gte: new Date('2026-03-31T00:00:00.000Z'),
                lte: new Date('2026-03-31T23:59:59.999Z'),
            }
        },
        include: { staff: true }
    });
    console.log('StaffLogs on March 31st:', JSON.stringify(staffLogs, null, 2));
}

check().catch(console.error).finally(() => prisma.$disconnect());

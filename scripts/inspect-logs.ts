
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const start = new Date('2026-01-20T00:00:00.000Z');
    const end = new Date('2026-01-20T23:59:59.999Z');

    console.log(`Searching logs between ${start.toISOString()} and ${end.toISOString()}`);

    const logs = await prisma.staffLog.findMany({
        where: {
            timestamp: {
                gte: start,
                lte: end
            }
        },
        include: {
            staff: { select: { name: true } }
        }
    });

    console.log(`Found ${logs.length} logs.`);
    logs.forEach((log: any, index: number) => {
        console.log(`[${index + 1}] User: ${log.staff?.name || 'Unknown'} | Task: ${log.taskId} | Time: ${log.timestamp.toISOString()}`);
    });
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

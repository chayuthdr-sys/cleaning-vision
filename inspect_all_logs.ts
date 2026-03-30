
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const start = new Date(Date.UTC(2026, 0, 1));
    const end = new Date(Date.UTC(2026, 0, 2));
    
    console.log("ALL CleaningAreaLogs for 2026-01-01:");
    const logs = await prisma.cleaningAreaLog.findMany({
        where: { date: { gte: start, lt: end } }
    });
    console.log(logs.map(l => ({ areaId: l.areaId, name: l.areaName, dept: l.department })));

    console.log("\nALL LeaderLogs for 2026-01-01:");
    const taskLogs = await prisma.leaderLog.findMany({
        where: { timestamp: { gte: start, lt: end } }
    });
    console.log(taskLogs.map(t => ({ taskId: t.taskId, dept: t.department })));
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

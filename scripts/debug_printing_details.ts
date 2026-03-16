import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const department = "PRINTING";
    const standards = await prisma.standard.findMany({
        where: { department }
    });
    console.log("--- Standards ---");
    standards.forEach(s => {
        console.log(`${s.taskId}: ${s.locationName} | Freq: ${s.frequency} | Active: ${s.isActive}`);
    });

    const managers = await prisma.user.findMany({
        where: { role: 'MANAGER' }
    });
    console.log("--- Managers ---");
    managers.forEach(m => {
        console.log(`${m.email}: ${m.department}`);
    });

    const monthStart = new Date(2026, 0, 1);
    const monthEnd = new Date(2026, 0, 31, 23, 59, 59);
    const logs = await prisma.leaderLog.findMany({
        where: {
            department,
            timestamp: { gte: monthStart, lte: monthEnd }
        }
    });

    console.log("--- Log Counts by TaskID ---");
    const counts: Record<string, number> = {};
    logs.forEach(l => {
        counts[l.taskId] = (counts[l.taskId] || 0) + 1;
    });
    console.log(counts);
}

main().finally(() => prisma.$disconnect());

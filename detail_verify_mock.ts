
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const deptName = "ADMINISTRATION";
    const testDate = new Date(Date.UTC(2026, 0, 1)); // Jan 1st
    
    const areas = await prisma.cleaningArea.findMany({ where: { department: deptName } });
    const standards = await prisma.standard.findMany({ where: { department: deptName, isActive: true } });
    
    console.log(`Detailed Verification for ${testDate.toISOString().split('T')[0]}:`);
    console.log(`Total Areas expected: ${areas.length}`);
    console.log(`Total Standards expected: ${standards.length}`);

    for (const area of areas) {
        const log = await prisma.cleaningAreaLog.findUnique({
            where: { areaId_date: { areaId: area.id, date: testDate } }
        });
        console.log(`Area: ${area.name} (${area.id}) -> Log: ${log ? 'EXISTS' : 'MISSING'}`);
    }

    for (const std of standards) {
        const log = await prisma.leaderLog.findFirst({
            where: { taskId: std.taskId, timestamp: { gte: testDate, lt: new Date(testDate.getTime() + 24*60*60*1000) } }
        });
        console.log(`Task: ${std.locationName} (${std.taskId}) -> Log: ${log ? 'EXISTS' : 'MISSING'}`);
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

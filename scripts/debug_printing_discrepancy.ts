import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("=== Debugging Printing Discrepancy ===");

    // 1. Check Manager User
    const manager = await prisma.user.findFirst({
        where: { email: 'manager.printing@factory.com' }
    });
    console.log(`Manager User:`, manager ? { id: manager.id, name: manager.name, dept: manager.department } : "Not found");

    // 2. Check Standards for "PRINTING"
    const standards = await prisma.standard.findMany({
        where: { department: 'PRINTING' }
    });
    console.log(`Standards for "PRINTING":`, standards.map(s => ({ taskId: s.taskId, name: s.locationName, freq: s.frequency, active: s.isActive })));

    // 3. Check for standards with different case
    const allStds = await prisma.standard.findMany();
    const otherCaseStds = allStds.filter(s => s.department.toLowerCase() === 'printing' && s.department !== 'PRINTING');
    console.log(`Standards with other casing (e.g. "Printing"):`, otherCaseStds.map(s => ({ taskId: s.taskId, dept: s.department })));

    // 4. Check Logs specifically for Jan 1st
    const jan1Start = new Date(2026, 0, 1, 0, 0, 0);
    const jan1End = new Date(2026, 0, 1, 23, 59, 59);
    const logs = await prisma.leaderLog.findMany({
        where: {
            timestamp: { gte: jan1Start, lte: jan1End },
            department: 'PRINTING'
        }
    });
    console.log(`Jan 1 Logs for "PRINTING":`, logs.map(l => l.taskId));

    const depts = await prisma.department.findMany();
    console.log(`DB Departments:`, depts.map(d => d.name));
}

main().finally(() => prisma.$disconnect());

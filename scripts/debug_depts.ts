import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("--- DEPARTMENTS ---");
    const depts = await prisma.department.findMany();
    console.log(depts.map(d => d.name));

    console.log("\n--- STANDARDS BY DEPT ---");
    const standardsCount = await prisma.standard.groupBy({
        by: ['department'],
        _count: { _all: true }
    });
    console.log(standardsCount);

    console.log("\n--- PRINTING USERS ---");
    const printingUsers = await prisma.user.findMany({
        where: { department: { contains: 'PRINTING', mode: 'insensitive' } }
    });
    console.log(printingUsers.map(u => ({ id: u.id, name: u.name, department: u.department })));

    console.log("\n--- PRINTING STANDARDS ---");
    const printingStandards = await prisma.standard.findMany({
        where: { department: { contains: 'PRINTING', mode: 'insensitive' }, isActive: true }
    });
    console.log(printingStandards.map(s => ({ taskId: s.taskId, frequency: s.frequency })));
}

main().finally(() => prisma.$disconnect());

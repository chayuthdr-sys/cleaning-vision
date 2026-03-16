import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const department = "PRINTING";
    const allStds = await prisma.standard.findMany({
        where: { department }
    });
    console.log(`User Dept: ${department}`);
    console.log(`Total Standards (All): ${allStds.length}`);
    console.log(`Active Standards: ${allStds.filter(s => s.isActive).length}`);
    console.log(`Inactive Standards: ${allStds.filter(s => !s.isActive).length}`);

    if (allStds.filter(s => !s.isActive).length > 0) {
        console.log(`Inactive Standard Sample:`, allStds.find(s => !s.isActive)?.taskId);
    }
}

main().finally(() => prisma.$disconnect());

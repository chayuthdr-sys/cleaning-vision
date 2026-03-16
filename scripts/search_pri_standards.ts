import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const allStds = await prisma.standard.findMany();
    console.log(`Total Standards: ${allStds.length}`);
    const priStds = allStds.filter(s => s.taskId.startsWith('PRI'));
    console.log(`Standards starting with PRI:`);
    console.log(priStds.map(s => ({ taskId: s.taskId, name: s.locationName, dept: s.department })));

    const priDepts = await prisma.department.findMany({
        where: { name: { contains: 'PRI', mode: 'insensitive' } }
    });
    console.log(`Departments containing PRI:`, priDepts.map(d => d.name));
}

main().finally(() => prisma.$disconnect());

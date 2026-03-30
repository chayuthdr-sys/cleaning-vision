
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const areas = await prisma.cleaningArea.findMany({
        select: { department: true }
    });
    const depts = [...new Set(areas.map(a => a.department))];
    console.log("Distinct departments in CleaningArea:", depts);

    const standards = await prisma.standard.findMany({
        select: { department: true }
    });
    const stdDepts = [...new Set(standards.map(s => s.department))];
    console.log("Distinct departments in Standard:", stdDepts);
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());

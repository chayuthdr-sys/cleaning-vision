
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const depts = ["ADMINISTRATION", "OFFICE", "MANAGEMENT"];
    
    for (const d of depts) {
        const areas = await prisma.cleaningArea.findMany({ where: { department: d } });
        console.log(`\nDept: ${d} -> ${areas.length} areas`);
        console.log(areas.map(a => `${a.name} (${a.id})`));
        
        const standards = await prisma.standard.findMany({ where: { department: d } });
        console.log(`Dept: ${d} -> ${standards.length} standards`);
    }
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());

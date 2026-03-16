import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Counting Standards (Printing) ---');
    const deptName = 'Printing';
    const standards = await prisma.standard.findMany({
        where: { department: deptName },
    });
    console.log(`Total Standards: ${standards.length}`);
    standards.forEach(s => console.log(` - ${s.taskId} (${s.frequency})`));
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });

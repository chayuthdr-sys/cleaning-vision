import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Inspecting Standards Details (Printing) ---');
    const standards = await prisma.standard.findMany({
        where: { department: 'Printing' },
        orderBy: { taskId: 'asc' }
    });

    console.log(`Total Standards: ${standards.length}`);
    console.log('ID | Frequency | FreqDay');

    standards.forEach((s: any) => {
        const id = s.taskId;
        const freq = s.frequency;
        const day = s.frequencyDay !== undefined && s.frequencyDay !== null ? s.frequencyDay : '-';
        console.log(`${id} | ${freq} | ${day}`);
    });
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });

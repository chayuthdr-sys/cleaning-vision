import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Inspecting Standards Details (Printing) ---');
    const standards = await prisma.standard.findMany({
        where: { department: 'Printing' },
        orderBy: { taskId: 'asc' }
    });

    console.log(`Total Standards: ${standards.length}`);
    console.log('ID | Frequency | FreqDay | CreatedAt');
    console.log('---|---|---|---');

    standards.forEach(s => {
        // Handle potentially null/undefined fields safely
        const std = s as any;
        const freq = std.frequency || 'NULL';
        const day = std.frequencyDay !== null && std.frequencyDay !== undefined ? std.frequencyDay : '-';
        console.log(`${std.taskId} | ${freq} | ${day} | ${std.createdAt.toISOString().split('T')[0]}`);
    });
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("🔍 Checking Printing Standards...");
    const standards = await prisma.standard.findMany({
        where: { department: 'Printing', isActive: true },
        select: { taskId: true, description: true, frequency: true, frequencyDay: true, frequencyWeek: true }
    });

    console.log("--- Standards Details ---");
    standards.forEach(s => {
        console.log(`[${s.taskId}] ${s.frequency} (Day: ${s.frequencyDay ?? 'N/A'}, Week: ${s.frequencyWeek ?? 'N/A'})`);
    });

    // Count breakdown
    const counts = standards.reduce((acc: any, s) => {
        acc[s.frequency] = (acc[s.frequency] || 0) + 1;
        return acc;
    }, {});
    console.log("Counts:", counts);
}

main().finally(() => prisma.$disconnect());

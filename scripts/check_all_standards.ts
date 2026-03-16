import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("=== Checking ALL Standards (Active & Inactive) ===");
    const allStds = await prisma.standard.findMany({
        where: { department: 'PRINTING' }
    });

    console.log(`Found ${allStds.length} total standards for PRINTING.`);
    for (const s of allStds) {
        console.log(`- ${s.taskId}: ${s.locationName} (Active: ${s.isActive})`);
    }

    const logsWithMissingStandard = await prisma.leaderLog.findMany({
        where: { department: 'PRINTING' },
        distinct: ['taskId']
    });

    console.log(`\n=== Task IDs present in LeaderLogs for PRINTING ===`);
    for (const l of logsWithMissingStandard) {
        const stdExists = allStds.some(s => s.taskId === l.taskId);
        console.log(`- ${l.taskId} (Standard exists in DB: ${stdExists})`);
    }
}

main().finally(() => prisma.$disconnect());

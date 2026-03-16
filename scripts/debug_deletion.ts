import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log("--- Deletion Diagnostics ---");

    // Check for a sample area or standard
    const areas = await prisma.cleaningArea.findMany({
        take: 5,
        include: { _count: { select: { standards: true, logs: true, latePermissions: true } } }
    });

    console.log("Recent Areas:", JSON.stringify(areas, null, 2));

    const standards = await prisma.standard.findMany({
        take: 5,
        include: { _count: { select: { monthlyAudits: true } } }
    });

    console.log("Recent Standards:", JSON.stringify(standards, null, 2));

    // Check for orphaned records?
    const auditCount = await prisma.monthlyAudit.count();
    console.log("Total Monthly Audits:", auditCount);

    // Let's try to see if there are any specific errors for a deleted item (dry run simulation)
    // We won't actually delete yet, just count references.
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

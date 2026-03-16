import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log("Starting Sequence Migration...");

    // 1. Migrate Areas
    console.log("Migrating Areas...");
    // Group by Department
    const areas = await prisma.cleaningArea.findMany({
        orderBy: [{ department: 'asc' }, { name: 'asc' }]
    });

    const areasByDept: Record<string, typeof areas> = {};
    for (const a of areas) {
        if (!areasByDept[a.department]) areasByDept[a.department] = [];
        areasByDept[a.department].push(a);
    }

    for (const dept in areasByDept) {
        let seq = 1;
        for (const area of areasByDept[dept]) {
            console.log(`Setting Area ${area.name} (${dept}) to Seq ${seq}`);
            await prisma.cleaningArea.update({
                where: { id: area.id },
                data: { sequenceNumber: seq }
            });
            seq++;
        }
    }

    // 2. Migrate Standards
    console.log("Migrating Standards...");
    const standards = await prisma.standard.findMany({
        orderBy: [{ taskId: 'asc' }] // Default sort by existing ID implies creation order usually
    });

    const standardsByArea: Record<string, typeof standards> = {};
    for (const s of standards) {
        const areaId = s.cleaningAreaId || 'orphan';
        if (!standardsByArea[areaId]) standardsByArea[areaId] = [];
        standardsByArea[areaId].push(s);
    }

    for (const areaId in standardsByArea) {
        if (areaId === 'orphan') continue;
        let seq = 1;
        for (const std of standardsByArea[areaId]) {
            console.log(`Setting Standard ${std.taskId} to Seq ${seq}`);
            await prisma.standard.update({
                where: { id: std.id },
                data: { sequenceNumber: seq }
            });
            seq++;
        }
    }

    console.log("Migration Complete.");
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect());

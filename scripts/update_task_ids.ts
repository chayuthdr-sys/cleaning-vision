
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Starting Task ID Update Migration (Robust Mode)...');

    const areas = await prisma.cleaningArea.findMany({
        include: {
            standards: {
                orderBy: { sequenceNumber: 'asc' }
            }
        },
        orderBy: { sequenceNumber: 'asc' }
    });

    console.log(`Found ${areas.length} areas.`);

    for (const area of areas) {
        const deptPrefix = area.department.substring(0, 3).toUpperCase();
        const areaSeq = (area.sequenceNumber || 0);
        const areaSeqStr = areaSeq.toString().padStart(2, '0');

        console.log(`Processing Area: ${area.name} (${areaSeqStr})`);

        for (const standard of area.standards) {
            const itemSeq = standard.sequenceNumber || 0;
            let itemSeqStr = "";

            if (Number.isInteger(itemSeq)) {
                itemSeqStr = itemSeq.toString().padStart(3, '0');
            } else {
                const parts = itemSeq.toString().split('.');
                parts[0] = parts[0].padStart(3, '0');
                itemSeqStr = parts.join('.');
            }

            const newTaskId = `${deptPrefix}-${areaSeqStr}-${itemSeqStr}`;

            if (standard.taskId !== newTaskId) {
                // Check conflict
                const conflict = await prisma.standard.findFirst({
                    where: {
                        taskId: newTaskId,
                        department: area.department,
                        id: { not: standard.id }
                    }
                });

                if (conflict) {
                    console.warn(`  [SKIP] Conflict: Cannot rename ${standard.taskId} to ${newTaskId}. Target exists.`);
                } else {
                    try {
                        console.log(`  Updating ${standard.taskId} -> ${newTaskId}`);
                        await prisma.standard.update({
                            where: { id: standard.id },
                            data: { taskId: newTaskId }
                        });
                    } catch (e: any) {
                        console.error(`  [ERROR] Failed to update ${standard.taskId}: ${e.message}`);
                    }
                }
            }
        }
    }

    console.log('Migration Complete.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

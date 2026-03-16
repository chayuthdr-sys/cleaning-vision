import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log("--- Verification: Deleting a REAL Standard ---");

    // 1. Find a real Standard Item to test
    const standard = await prisma.standard.findFirst({
        include: { cleaningArea: true }
    });

    if (!standard) {
        console.log("No standard items found to test.");
        return;
    }

    console.log(`Found item to test: ID=${standard.id}, TaskID=${standard.taskId}, AreaID=${standard.cleaningAreaId}`);

    // Try deletion in a transaction
    try {
        await prisma.$transaction(async (tx) => {
            console.log(`1. Deleting monthly audits for standard ${standard.id}...`);
            await tx.monthlyAudit.deleteMany({
                where: { taskId: standard.id }
            });

            console.log(`2. Deleting standard item ${standard.id}...`);
            await tx.standard.delete({
                where: { id: standard.id }
            });

            console.log(`3. Deleting area logs for Area ${standard.cleaningAreaId}...`);
            if (standard.cleaningAreaId) {
                await tx.lateSubmissionPermission.deleteMany({ where: { cleaningAreaId: standard.cleaningAreaId } });
                await tx.cleaningAreaLog.deleteMany({ where: { areaId: standard.cleaningAreaId } });
            }

            console.log(`4. Deleting Area ${standard.cleaningAreaId}...`);
            if (standard.cleaningAreaId) {
                await tx.cleaningArea.delete({
                    where: { id: standard.cleaningAreaId }
                });
            }

            console.log("All deletions successful. Throwing error to rollback transaction.");
            throw new Error("ROLLBACK_SUCCESS");
        });
    } catch (error: any) {
        if (error.message === "ROLLBACK_SUCCESS") {
            console.log("Test passed: Deletion would have succeeded on real data. Transaction rolled back safely.");
        } else {
            console.error("Test failed: Simulated deletion encountered an error:", error);
        }
    }
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());

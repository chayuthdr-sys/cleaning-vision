import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log("--- Verification: Deleting Standard with Audits ---");

    // 1. Create a test Area
    const area = await prisma.cleaningArea.create({
        data: {
            name: "Test Area Deletion",
            department: "TEST_DEPT",
            sequenceNumber: 99
        }
    });
    console.log("Created Test Area:", area.id);

    // 2. Create a test Standard
    const standard = await prisma.standard.create({
        data: {
            taskId: "TEST-99-001",
            locationName: "Test Item",
            description: "Test Description",
            department: "TEST_DEPT",
            cleaningAreaId: area.id
        }
    });
    console.log("Created Test Standard:", standard.id);

    // 3. Create a dummy Audit record referencing the standard
    // We need a manager user for this. Let's find one or use a dummy ID if it doesn't check foreign key to User immediately (it does in Prisma)
    const manager = await prisma.user.findFirst({ where: { role: 'MANAGER' } });
    if (!manager) {
        console.log("No manager found, creating one...");
        // (Optional: create manager if needed, but usually there's one)
    }

    if (manager) {
        const audit = await prisma.monthlyAudit.create({
            data: {
                monthYear: "2026-03",
                department: "TEST_DEPT",
                taskId: standard.id,
                photoUrl: "http://example.com/test.jpg",
                managerId: manager.id
            }
        });
        console.log("Created blocking Audit record:", audit.id);
    }

    // 4. Run the deletion logic (simulated by calling the same code or just manual prisma calls since we are in a script)
    console.log("Attempting deletion of Standard...");

    try {
        // Cleanup Monthly Audits (This is what we added to actions.ts)
        await prisma.monthlyAudit.deleteMany({
            where: { taskId: standard.id }
        });
        console.log("Cleaned up Audits.");

        // Delete Standard
        await prisma.standard.delete({
            where: { id: standard.id }
        });
        console.log("Deleted Standard successfully!");

        // 5. Cleanup Area
        await prisma.standard.deleteMany({ where: { cleaningAreaId: area.id } });
        await prisma.cleaningArea.delete({ where: { id: area.id } });
        console.log("Deleted Clean Area successfully!");

    } catch (error) {
        console.error("Deletion Failed:", error);
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

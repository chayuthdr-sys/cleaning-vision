import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("=== Checking Standard PRI-03-001 ===");
    const s = await prisma.standard.findFirst({
        where: { taskId: 'PRI-03-001' },
        include: {
            cleaningArea: {
                include: { assignedUsers: true }
            }
        }
    });

    if (!s) {
        console.log("Standard PRI-03-001 not found.");
        return;
    }

    console.log(`Standard: ${s.taskId} - ${s.locationName}`);

    // Check if the manager is assigned to this area
    const managers = await prisma.user.findMany({
        where: { role: 'MANAGER' }
    });
    const prodManager = managers.find(m => m.email === 'manager.prod@factory.com');

    if (prodManager && s.cleaningArea) {
        // Correctly typecast or access assignedUsers based on Prisma schema. 
        // Some schemas use UserCleaningArea join table
        console.log("Area Assignments:");
        console.log(JSON.stringify(s.cleaningArea.assignedUsers, null, 2));

        // Let's just dump the manager ID to compare
        console.log(`Manager ID for manager.prod: ${prodManager.id}`);
    } else {
        console.log(`\nCould not determine assignment. Area found: ${!!s.cleaningArea}, Manager found: ${!!prodManager}`);
    }
}

main().finally(() => prisma.$disconnect());

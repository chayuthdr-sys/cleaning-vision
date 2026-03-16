import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log("--- Debugging LateSubmissionPermission ---");
    
    // 1. Check all permissions for March 2, 2026 (UTC)
    const targetDate = new Date(Date.UTC(2026, 2, 2));
    const permissions = await prisma.lateSubmissionPermission.findMany({
        where: {
            date: targetDate
        },
        include: {
            cleaningArea: true,
            approvedBy: { select: { name: true, email: true } }
        }
    });

    console.log(`Found ${permissions.length} permissions for UTC ${targetDate.toISOString()}:`);
    for (const p of permissions) {
        console.log(`- Dept: ${p.department}, Area: ${p.cleaningArea.name} (${p.cleaningAreaId}), ApprovedBy: ${p.approvedBy.name}`);
    }

    // 2. Check all permissions in general just in case timezone is still off
    const allPermissions = await prisma.lateSubmissionPermission.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { cleaningArea: true }
    });
    
    console.log("\nRecent 5 permissions overall:");
    for (const p of allPermissions) {
         console.log(`- Date (UTC): ${p.date.toISOString()}, Dept: ${p.department}, Area: ${p.cleaningArea.name}`);
    }

}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });

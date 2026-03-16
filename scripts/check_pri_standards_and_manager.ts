import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("=== Checking PRI-03-001 vs PRI-02-002 ===");
    const s2 = await prisma.standard.findFirst({ where: { taskId: 'PRI-02-002' } });
    const s3 = await prisma.standard.findFirst({ where: { taskId: 'PRI-03-001' } });

    console.log(`PRI-02-002 Exists: ${!!s2}`);
    console.log(`PRI-03-001 Exists: ${!!s3}`);

    if (s3) {
        console.log(`PRI-03-001 Location: ${s3.locationName}, Dept: ${s3.department}, Freq: ${s3.frequency}`);
    }

    console.log("\n=== Checking Manager Assignment ===");
    const manager = await prisma.user.findFirst({ where: { role: 'MANAGER', department: 'PRINTING' } });
    if (manager) {
        console.log(`Found PRINTING Manager: ${manager.email} (ShiftId: ${manager.shiftId})`);
    } else {
        console.log("No PRINTING Manager found.");
    }
}

main().finally(() => prisma.$disconnect());

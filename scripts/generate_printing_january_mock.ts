import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("🚀 Starting Printing Mockup Generation (January 2026)...");

    const department = "PRINTING";
    const user = await prisma.user.findFirst({
        where: { department: department }
    });

    if (!user) {
        console.error("❌ No user found for department:", department);
        return;
    }

    const standards = await prisma.standard.findMany({
        where: { department: department, isActive: true }
    });

    if (standards.length === 0) {
        console.error("❌ No standards found for department:", department);
        return;
    }

    console.log(`Found ${standards.length} standards and user ${user.name} (${user.id})`);

    const startDate = new Date(2026, 0, 1); // Jan 1, 2026
    const endDate = new Date(2026, 0, 31);   // Jan 31, 2026

    let staffLogCount = 0;
    let leaderLogCount = 0;

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const timestamp = new Date(d);
        timestamp.setHours(12, 0, 0, 0); // Noon

        for (const s of standards) {
            // 1. Staff Log
            await prisma.staffLog.create({
                data: {
                    taskId: s.taskId,
                    staffId: user.id,
                    department: department,
                    timestamp: timestamp,
                    status: 'Completed'
                }
            });
            staffLogCount++;

            // 2. Leader Log
            await prisma.leaderLog.create({
                data: {
                    taskId: s.taskId,
                    leaderId: user.id,
                    department: department,
                    timestamp: timestamp,
                    status: 'Completed',
                    photoUrl: 'https://placehold.co/600x400/png?text=Inspection'
                }
            });
            leaderLogCount++;
        }
    }

    console.log(`✅ Success! Created ${staffLogCount} StaffLogs and ${leaderLogCount} LeaderLogs.`);
}

main().finally(() => prisma.$disconnect());

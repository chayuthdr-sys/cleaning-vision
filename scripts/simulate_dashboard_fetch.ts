import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("=== Testing DashboardContent Logic for PRI-03-001 ===");
    const department = "PRINTING";
    const startOfMonth = new Date(2026, 0, 1);
    const endOfMonth = new Date(2026, 0, 31, 23, 59, 59, 999);

    // Get specific manager and QA test users
    const manager = await prisma.user.findFirst({ where: { role: 'MANAGER', department: 'PRINTING' } });
    const qa = await prisma.user.findFirst({ where: { role: 'QA' } });

    console.log(`Manager: ${manager?.email} (ShiftId: ${manager?.shiftId})`);
    console.log(`QA: ${qa?.email} (ShiftId: ${qa?.shiftId})`);

    // Fetch standards
    const standards = await prisma.standard.findMany({
        where: { department, isActive: true },
        include: { cleaningArea: { include: { assignedUsers: true } } }
    });

    const pri03001 = standards.find(s => s.taskId === 'PRI-03-001');
    console.log(`\nPRI-03-001 Found in fetched standards: ${!!pri03001}`);

    // Simulate DashboardContent Log Fetching
    async function fetchLogs(effectiveShiftId: string | null | undefined) {
        return await prisma.leaderLog.findMany({
            where: {
                timestamp: { gte: startOfMonth, lte: endOfMonth },
                department: department,
                leader: effectiveShiftId ? {
                    OR: [
                        { shiftId: effectiveShiftId },
                        { shiftId: null }
                    ]
                } : undefined
            }
        });
    }

    const logsManager = await fetchLogs(manager?.shiftId);
    const logsQA = await fetchLogs(null); // QA usually sees all shifts by default

    const priLogManager = logsManager.filter(l => l.taskId === 'PRI-03-001');
    const priLogQA = logsQA.filter(l => l.taskId === 'PRI-03-001');

    console.log(`\nPRI-03-001 Logs (Manager View - Shift ${manager?.shiftId}): ${priLogManager.length}`);
    console.log(`PRI-03-001 Logs (QA View - All Shifts): ${priLogQA.length}`);

    // The key is: MonthlyClosing shows a task as MISSING if the task is in `standards` but NOT in `logs`
    console.log(`\nConclusion:`);
    console.log(`Since PRI-03-001 is in standards = true, and logs = 0 for both roles,`);
    console.log(`IT SHOULD BE SHOWING AS MISSING FOR BOTH ROLES based on code review.`);
}

main().finally(() => prisma.$disconnect());

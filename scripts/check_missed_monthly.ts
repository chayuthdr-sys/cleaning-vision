import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log('Checking for missed Monthly tasks...');

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // We want to check previous weeks of the CURRENT month (or previous month if just changed).
    // For simplicity, let's just check the whole current month up to "last week".
    // Or better: Run this daily. Check if "Yesterday" was the end of a week (Sunday?).
    // User logic: "If last working day of specified week...".

    // Simplest robust approach:
    // Iterate all Monthly standards.
    // For each, calculate the "End Date" of its assigned week for this month.
    // If Now > End Date AND No "Completed" log exists -> Create "Failed" log.

    const standards = await prisma.standard.findMany({
        where: { frequency: 'Monthly', isActive: true }
    });

    console.log(`Found ${standards.length} monthly standards.`);

    let createdCount = 0;

    for (const std of standards) {
        const week = std.frequencyWeek || 1;

        // Calculate the 7th day of that week
        // Week 1: Date 7. Week 2: Date 14. Week 3: Date 21. Week 4: Date 28 (or end of month).

        // Let's take the LAST DAY of that week as the "Deadline".
        let deadlineDay = week * 7;

        // Handle Month End for Week 4
        // If Week 4, we might just say "End of Month".
        if (week === 4) {
            // Last day of current month
            const lastDay = new Date(currentYear, currentMonth + 1, 0).getDate();
            deadlineDay = lastDay;
        }

        const deadlineDate = new Date(currentYear, currentMonth, deadlineDay);
        deadlineDate.setHours(23, 59, 59, 999);

        // If Deadline has PASSED
        if (now > deadlineDate) {
            // Check if log exists
            const startOfMonth = new Date(currentYear, currentMonth, 1);
            const endOfMonth = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59, 999);

            const existingLog = await prisma.staffLog.findFirst({
                where: {
                    taskId: std.id,
                    timestamp: {
                        gte: startOfMonth,
                        lte: endOfMonth
                    }
                }
            });

            if (!existingLog) {
                console.log(`Marking Missed: ${std.taskId} (Week ${week})`);

                // Find a staff? Or system log.
                // We use 'SYSTEM' or specific admin?
                // StaffLog requires 'staffId'. We might need a generic system user or leave it empty if optional?
                // staffId is required. We should probably pick a staff assigned to this area or a placeholder.
                // Providing a system user ID or skipping for now.
                // Let's use the first assigned user?

                const assignedArea = await prisma.cleaningArea.findUnique({
                    where: { id: std.cleaningAreaId! },
                    include: { assignedUsers: true }
                });

                const assignee = assignedArea?.assignedUsers[0];
                const staffId = assignee?.id;

                if (staffId) {
                    await prisma.staffLog.create({
                        data: {
                            taskId: std.id,
                            staffId: staffId,
                            status: 'Failed',
                            timestamp: deadlineDate, // Record at deadline
                            department: std.department,
                            isSystemGenerated: true,
                            note: 'Missed Monthly Deadline'
                        }
                    });
                    createdCount++;
                } else {
                    console.warn(`No staff assigned to area of ${std.taskId}, cannot mark failed.`);
                }
            }
        }
    }

    console.log(`Created ${createdCount} failed logs.`);
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

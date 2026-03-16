import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("=== Replicating MonthlyClosing Logic for PRINTING Jan 2026 ===");

    const department = "PRINTING";
    const startOfMonth = new Date(2026, 0, 1);
    const endOfMonth = new Date(2026, 0, 31, 23, 59, 59, 999);

    const standards = await prisma.standard.findMany({
        where: { department, isActive: true }
    });
    console.log(`Found ${standards.length} active standards.`);

    const monthlyLogs = await prisma.leaderLog.findMany({
        where: {
            department,
            timestamp: { gte: startOfMonth, lte: endOfMonth }
        }
    });
    console.log(`Found ${monthlyLogs.length} leader logs in Jan 2026.`);

    const holidays = await prisma.departmentHoliday.findMany({
        where: {
            department,
            date: { gte: startOfMonth, lte: endOfMonth }
        }
    });
    const holidaySet = new Set(holidays.map(h => h.date.toISOString().split('T')[0]));
    console.log(`Found ${holidaySet.size} holidays.`);

    const daysInMonth = 31;
    let totalMissingCount = 0;
    let totalCompleted = 0;

    for (let d = 1; d <= daysInMonth; d++) {
        const dateObj = new Date(2026, 0, d);
        const utcDateStr = new Date(Date.UTC(2026, 0, d)).toISOString().split('T')[0];

        if (holidaySet.has(utcDateStr)) continue;

        const dayStart = new Date(dateObj); dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(dateObj); dayEnd.setHours(23, 59, 59, 999);

        for (const s of standards) {
            // Skipped logic matching MonthlyClosing
            if (s.frequency === 'Daily' && dateObj.getDay() === 0) continue; // Skip Sunday

            if (s.frequency === 'Weekly') {
                const viewingDayJs = dateObj.getDay();
                const viewingDay = viewingDayJs === 0 ? 7 : viewingDayJs;
                const standardDay = (s as any).frequencyDay || 1;
                if (viewingDay !== standardDay) continue;
            }

            if (s.frequency === 'Monthly') {
                // Simplified for simulation, assume typical logic
                const isMonthlyDoneDay = monthlyLogs.some(l =>
                    l.taskId === s.taskId && l.timestamp >= dayStart && l.timestamp <= dayEnd
                );
                // In exact logic, monthly tasks only count missing at deadline
                if (!isMonthlyDoneDay) {
                    continue; // Let's just skip monthly for simplistic debug if not done today
                }
            }

            const leaderLog = monthlyLogs.find(l =>
                l.taskId === s.taskId && l.timestamp >= dayStart && l.timestamp <= dayEnd
            );

            if (leaderLog) {
                totalCompleted++;
            } else {
                totalMissingCount++;
                console.log(`Missing: Day ${d}, Task ${s.taskId} (${s.locationName})`);
            }
        }
    }

    console.log(`=== Simulation Result ===`);
    console.log(`Total Completed Counted: ${totalCompleted}`);
    console.log(`Total Missing Counted: ${totalMissingCount}`);
}

main().finally(() => prisma.$disconnect());

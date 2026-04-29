import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const department = 'ADMINISTRATION';
    const month = 1; // January
    const year = 2026;
    const leaderId = 'cmmvpayl1000w37vo9hwmlnt0'; // CHAYUTH2
    const status = 'Completed';

    console.log(`Starting backfill for ${department} in ${month}/${year}...`);

    // 1. Get all active standards for the department
    const standards = await prisma.standard.findMany({
        where: {
            department,
            isActive: true
        }
    });
    console.log(`Found ${standards.length} standards.`);

    // 2. Get departmental holidays for Jan 2026
    const holidays = await prisma.departmentHoliday.findMany({
        where: {
            department,
            date: {
                gte: new Date(year, month - 1, 1),
                lte: new Date(year, month - 1, 31, 23, 59, 59)
            }
        }
    });
    const holidaySet = new Set(holidays.map(h => h.date.toISOString().split('T')[0]));
    console.log(`Found ${holidays.length} holidays.`);

    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0); // Last day of Jan
    const daysInMonth = endOfMonth.getDate();

    // [Logic Sync with Dashboard] Pre-calculate Week Deadlines
    const weekDeadlines = new Map<number, number>();
    const getWeekNum = (d: number) => {
        const firstDay = new Date(year, month - 1, 1);
        const dayOfWeekOfFirst = firstDay.getDay();
        const offsetToFirstMonday = (1 - dayOfWeekOfFirst + 7) % 7;
        const firstMondayDate = 1 + offsetToFirstMonday;
        if (d < firstMondayDate) return 1;
        const daysSinceFirstMonday = d - firstMondayDate;
        return Math.floor(daysSinceFirstMonday / 7) + 1;
    };

    for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(year, month - 1, day);
        const dateStr = d.toISOString().split('T')[0];
        const isSunday = d.getDay() === 0;
        if (!isSunday && !holidaySet.has(dateStr)) {
            const w = getWeekNum(day);
            weekDeadlines.set(w, day);
        }
    }

    let createdCount = 0;
    let skippedCount = 0;

    for (let day = 1; day <= daysInMonth; day++) {
        const currentDate = new Date(year, month - 1, day);
        const dateStr = currentDate.toISOString().split('T')[0];
        const isSunday = currentDate.getDay() === 0;
        const isHoliday = holidaySet.has(dateStr);

        // Skip if Sunday or Holiday
        if (isSunday || isHoliday) continue;

        // Day properties
        const dayJs = currentDate.getDay();
        const currentDayOfWeek = dayJs === 0 ? 7 : dayJs; // 1=Mon...7=Sun
        const currentWeekNum = getWeekNum(day);

        // Standard loop
        for (const s of standards) {
            let shouldHaveLog = false;

            if (s.frequency === 'Daily') {
                shouldHaveLog = true;
            } else if (s.frequency === 'Weekly') {
                const targetDay = (s as any).frequencyDay || 1;
                if (currentDayOfWeek === targetDay) {
                    shouldHaveLog = true;
                }
            } else if (s.frequency === 'Monthly') {
                const assignedWeek = (s as any).frequencyWeek || 1;
                const deadlineDay = weekDeadlines.get(assignedWeek);
                if (day === deadlineDay) {
                    shouldHaveLog = true;
                }
            }

            if (shouldHaveLog) {
                // Check if log already exists
                const dayStart = new Date(year, month - 1, day, 0, 0, 0);
                const dayEnd = new Date(year, month - 1, day, 23, 59, 59);

                const existingLog = await prisma.leaderLog.findFirst({
                    where: {
                        taskId: s.taskId,
                        timestamp: {
                            gte: dayStart,
                            lte: dayEnd
                        }
                    }
                });

                if (!existingLog) {
                    // Create at 09:00 AM
                    const logTime = new Date(year, month - 1, day, 9, 0, 0);
                    
                    await prisma.leaderLog.create({
                        data: {
                            taskId: s.taskId,
                            leaderId,
                            timestamp: logTime,
                            status,
                            department,
                            isLateSubmission: false // Important! Must be false to count towards perfect score
                        }
                    });
                    createdCount++;
                } else {
                    skippedCount++;
                }
            }
        }
    }

    console.log(`Done! Created: ${createdCount}, Skipped (Existing): ${skippedCount}`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const dept = 'PRINTING';
    const year = 2026;
    const month = 3;

    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
    
    // We want the score as of today (March 12, 2026)
    const today = new Date('2026-03-12T11:19:09+07:00');
    const daysPassed = today.getDate(); // 12
    const daysInMonth = endOfMonth.getDate();

    const allStandards = await prisma.standard.findMany({
        where: { department: dept }
    });

    const globalLogs = await prisma.leaderLog.findMany({
        where: {
            department: dept,
            timestamp: { gte: startOfMonth, lte: endOfMonth },
        }
    });

    const holidays = await prisma.departmentHoliday.findMany({
        where: {
            department: dept,
            date: { gte: startOfMonth, lte: endOfMonth }
        }
    });
    const holidaySet = new Set(holidays.map(h => h.date.toISOString().split('T')[0]));

    // 1. Exclude Retroactive Submissions (Late Submissions)
    // 2. Exclude Holidays and Sundays
    const deptLogs = globalLogs.filter(l => {
        if (l.department !== dept) return false;
        if (l.status !== 'Completed' || l.isLateSubmission) return false;
        
        const logDate = l.timestamp;
        const dateStr = `${logDate.getFullYear()}-${String(logDate.getMonth() + 1).padStart(2, '0')}-${String(logDate.getDate()).padStart(2, '0')}`;
        
        if (logDate.getDay() === 0) return false; // Exclude Sunday
        if (holidaySet.has(dateStr)) return false; // Exclude Holiday
        
        return true;
    });

    let totalExpected = 0;
    const countedMonthlyIds = new Set<string>();

    const weekDeadlines = new Map<number, number>();

    const getWeekNum = (d: number) => {
        const firstDayOfMonth = new Date(year, month - 1, 1);
        const dayOfWeekOfFirst = firstDayOfMonth.getDay();
        const offsetToFirstMonday = (1 - dayOfWeekOfFirst + 7) % 7;
        const firstMondayDate = 1 + offsetToFirstMonday;

        if (d < firstMondayDate) return 1;
        const daysSinceFirstMonday = d - firstMondayDate;
        return Math.floor(daysSinceFirstMonday / 7) + 1;
    };

    for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(year, month - 1, day);
        const checkDateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

        const isSunday = d.getDay() === 0;
        const isHoliday = holidaySet.has(checkDateStr);

        if (!isSunday && !isHoliday) {
            const w = getWeekNum(day);
            weekDeadlines.set(w, day);
        }
    }

    let dailyExpected = 0;
    let weeklyExpected = 0;
    let monthlyExpected = 0;

    for (let d = 1; d <= daysPassed; d++) {
        const currentDayDate = new Date(year, month - 1, d);
        const dayJs = currentDayDate.getDay();
        const currentDayOfWeek = dayJs === 0 ? 7 : dayJs;

        if (currentDayOfWeek === 7) continue;

        const checkDateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (holidaySet.has(checkDateStr)) continue;

        for (const s of allStandards) {
            if (s.frequency === 'Weekly') {
                const targetDay = (s as any).frequencyDay || 1;
                if (currentDayOfWeek === targetDay) {
                    totalExpected += 1;
                    weeklyExpected += 1;
                }
            } else if (s.frequency === 'Monthly') {
                const assignedWeek = (s as any).frequencyWeek || 1;
                const deadlineDay = weekDeadlines.get(assignedWeek);

                const completionLog = deptLogs.find(l => l.taskId === s.taskId && l.timestamp.getDate() === d);

                const isDeadlineTrigger = deadlineDay && d === deadlineDay;
                const isCompletionTrigger = !!completionLog;

                if (isDeadlineTrigger || isCompletionTrigger) {
                    if (!countedMonthlyIds.has(s.id)) {
                        totalExpected += 1;
                        monthlyExpected += 1;
                        countedMonthlyIds.add(s.id);
                    }
                } else if (d === daysInMonth) {
                    if (!countedMonthlyIds.has(s.id)) {
                        const currentWeek = getWeekNum(d);
                        if (currentWeek <= assignedWeek) {
                            totalExpected += 1;
                            monthlyExpected += 1;
                            countedMonthlyIds.add(s.id);
                        }
                    }
                }
            } else {
                totalExpected += 1;
                dailyExpected += 1;
            }
        }
    }

    const totalCompleted = deptLogs.length;

    console.log(`--- Printing Department - March 2026 (Up to Day ${daysPassed}) ---`);
    console.log(`Standards: ${allStandards.length}`);
    console.log(`Global Logs (Raw): ${globalLogs.length}`);
    console.log(`Valid Completed Logs: ${totalCompleted}`);
    console.log(`Total Expected Tasks: ${totalExpected}`);
    console.log(`  - Daily Expected: ${dailyExpected}`);
    console.log(`  - Weekly Expected: ${weeklyExpected}`);
    console.log(`  - Monthly Expected: ${monthlyExpected}`);
    console.log(`Score: ${totalExpected === 0 ? 0 : Math.min(100, (totalCompleted / totalExpected) * 100).toFixed(2)}%`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

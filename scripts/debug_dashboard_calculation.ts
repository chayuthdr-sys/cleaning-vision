import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Debugging Dashboard Calculation (Printing, Feb 2026) ---');

    // 1. Setup Parameters
    const deptName = 'Printing';
    const year = 2026;
    const month = 2; // Feb
    const today = new Date('2026-02-04T12:00:00+07:00'); // Simulate "Now" as user time
    // But logic uses daysPassed based on Date().getDate()
    // If today is Feb 4, daysPassed should be 4.
    const daysPassed = 4;

    console.log(`Analyzing: ${deptName}, Month: ${month}/${year}, Days Passed: ${daysPassed}`);

    // 2. Fetch Data
    const standards = await prisma.standard.findMany({
        where: { department: deptName },
        select: { id: true, taskId: true, frequency: true, frequencyDay: true }
    });
    console.log(`Total Standards: ${standards.length}`);

    const startOfMonth = new Date(Date.UTC(2026, 1, 1)); // Feb 1
    const endOfMonth = new Date(Date.UTC(2026, 2, 0, 23, 59, 59)); // Feb 28

    // Fetch Logs
    const logs = await prisma.staffLog.findMany({
        where: {
            department: deptName,
            timestamp: { gte: startOfMonth, lte: endOfMonth }
        }
    });
    console.log(`Total Logs (Feb): ${logs.length}`);

    // Fetch Holidays
    const holidays = await prisma.departmentHoliday.findMany({
        where: {
            department: deptName,
            date: { gte: startOfMonth, lte: endOfMonth }
        }
    });
    const holidaySet = new Set(holidays.map(h => h.date.toISOString().split('T')[0]));
    console.log(`Holidays: ${Array.from(holidaySet).join(', ')}`);

    // 3. Replicate Calculation Loop
    let totalExpected = 0;
    const multiplier = 1; // Fixed

    console.log('\n--- Daily Breakdown ---');

    for (let d = 1; d <= daysPassed; d++) {
        const currentDayDate = new Date(year, month - 1, d); // Local time construction
        const dayJs = currentDayDate.getDay();
        const currentDayOfWeek = dayJs === 0 ? 7 : dayJs;

        // Check Sunday
        if (currentDayOfWeek === 7) {
            console.log(`[Day ${d}] Sunday - Skipped`);
            continue;
        }

        // Check Holiday
        const checkDateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (holidaySet.has(checkDateStr)) {
            console.log(`[Day ${d}] Holiday (${checkDateStr}) - Skipped`);
            continue;
        }

        // Count for this day
        let dayExpected = 0;
        for (const s of standards) {
            if (s.frequency === 'Weekly') {
                const targetDay = (s as any).frequencyDay || 1;
                if (currentDayOfWeek === targetDay) {
                    dayExpected += multiplier;
                }
            } else {
                // Daily
                dayExpected += multiplier;
            }
        }

        console.log(`[Day ${d}] Working Day (DayOfWeek: ${currentDayOfWeek}) - Expected: ${dayExpected}`);
        totalExpected += dayExpected;
    }

    // 4. Results
    // We need to count valid logs (Completed/Approved Late)
    // Actually Dashboard counts ALL logs in 'deptLogs' filtered by 'Completed' or 'Approved Late'.

    // Let's filter logs strictly
    const completedLogs = logs.filter(l => l.status === 'Completed' || l.status === 'Approved Late');
    const totalCompleted = completedLogs.length;

    const incomplete = Math.max(0, totalExpected - totalCompleted);

    console.log('\n--- Final Stats ---');
    console.log(`Total Expected (Accumulated): ${totalExpected}`);
    console.log(`Total Completed (Actual):     ${totalCompleted}`);
    console.log(`Calculated Incomplete:        ${incomplete}`);
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

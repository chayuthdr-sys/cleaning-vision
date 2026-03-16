import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
const prisma = new PrismaClient();

async function main() {
    let output = "=== Replicating MonthlyClosing Logic for PRINTING Jan 2026 ===\n";

    const department = "PRINTING";
    const startOfMonth = new Date(2026, 0, 1);
    const endOfMonth = new Date(2026, 0, 31, 23, 59, 59, 999);

    const standards = await prisma.standard.findMany({
        where: { department, isActive: true }
    });
    output += `Found ${standards.length} active standards.\n`;

    const monthlyLogs = await prisma.leaderLog.findMany({
        where: {
            department,
            timestamp: { gte: startOfMonth, lte: endOfMonth }
        }
    });

    const holidays = await prisma.departmentHoliday.findMany({
        where: {
            department,
            date: { gte: startOfMonth, lte: endOfMonth }
        }
    });
    const holidaySet = new Set(holidays.map(h => h.date.toISOString().split('T')[0]));

    const daysInMonth = 31;
    let totalMissingCount = 0;

    for (let d = 1; d <= daysInMonth; d++) {
        const dateObj = new Date(2026, 0, d);
        const utcDateStr = new Date(Date.UTC(2026, 0, d)).toISOString().split('T')[0];

        if (holidaySet.has(utcDateStr)) continue;

        const dayStart = new Date(dateObj); dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(dateObj); dayEnd.setHours(23, 59, 59, 999);

        for (const s of standards) {
            if (s.frequency === 'Daily' && dateObj.getDay() === 0) continue; // Skip Sunday

            if (s.frequency === 'Weekly') {
                const viewingDayJs = dateObj.getDay();
                const viewingDay = viewingDayJs === 0 ? 7 : viewingDayJs;
                const standardDay = (s as any).frequencyDay || 1;
                if (viewingDay !== standardDay) continue;
            }

            if (s.frequency === 'Monthly') {
                const isMonthlyDoneDay = monthlyLogs.some(l =>
                    l.taskId === s.taskId && l.timestamp >= dayStart && l.timestamp <= dayEnd
                );
                if (!isMonthlyDoneDay) continue;
            }

            const leaderLog = monthlyLogs.find(l =>
                l.taskId === s.taskId && l.timestamp >= dayStart && l.timestamp <= dayEnd
            );

            if (!leaderLog) {
                totalMissingCount++;
                output += `[!] Missing: Day ${d}, Task ${s.taskId} (${s.locationName})\n`;
            }
        }
    }

    output += `\n Total Missing Counted: ${totalMissingCount}\n`;
    fs.writeFileSync('scripts/missing_items_output.txt', output);
    console.log("Output written to scripts/missing_items_output.txt");
}

main().finally(() => prisma.$disconnect());

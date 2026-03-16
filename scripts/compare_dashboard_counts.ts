import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("=== Dashboard View Discrepancy Check ===");

    // Simulate Jan 2026 for PRINTING
    const department = "PRINTING";
    const startOfMonth = new Date('2026-01-01T00:00:00Z');
    const endOfMonth = new Date(2026, 0, 31, 23, 59, 59, 999);

    const standards = await prisma.standard.findMany({
        where: { department, isActive: true }
    });

    const monthlyLogs = await prisma.leaderLog.findMany({
        where: {
            timestamp: { gte: startOfMonth, lte: endOfMonth },
            department
        }
    });

    console.log(`Found ${standards.length} standards and ${monthlyLogs.length} logs for PRINTING.`);

    // 1. MonthlyClosing logic (Simplified)
    let closingMissingCount = 0;
    const daysInMonth = 31;
    for (let d = 1; d <= daysInMonth; d++) {
        const dateObj = new Date(year, month - 1, d);
        if (dateObj > new Date()) continue; // Skip future

        // Skip Sundays for daily
        const isSunday = dateObj.getDay() === 0;

        const dayStart = new Date(dateObj); dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(dateObj); dayEnd.setHours(23, 59, 59, 999);

        for (const s of standards) {
            if (s.frequency === 'Daily' && isSunday) continue;
            if (s.frequency !== 'Daily') continue; // Only daily for simple test

            const hasLog = monthlyLogs.some(l =>
                l.taskId === s.taskId &&
                new Date(l.timestamp) >= dayStart &&
                new Date(l.timestamp) <= dayEnd
            );
            if (!hasLog) closingMissingCount++;
        }
    }

    // 2. Rankings / Status Card Logic
    let totalExpected = 0;
    // (Logic from DashboardContent.tsx lines 300-390)
    for (let d = 1; d <= daysInMonth; d++) {
        const dateObj = new Date(year, month - 1, d);
        if (dateObj.getDay() === 0 && Array.from(standards.filter(s => s.frequency === 'Daily')).length > 0) {
            // Sundays not handled smoothly in this rough script, let's just count naive
        }
    }

    console.log(`Closing Missing Count (Naive Simulation): ${closingMissingCount}`);
}

const year = 2026;
const month = 1;

main().finally(() => prisma.$disconnect());

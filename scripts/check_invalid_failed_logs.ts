import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Checking for Invalid "Failed" Logs ---');

    // 1. Fetch all System Generated Failed Logs
    const failedLogs = await prisma.staffLog.findMany({
        where: {
            status: 'Failed',
            isSystemGenerated: true
        },
        select: { id: true, timestamp: true, department: true }
    });

    console.log(`Total System Failed Logs found: ${failedLogs.length}`);

    // 2. Filter for Sundays
    const sundayLogs = failedLogs.filter(log => {
        const d = new Date(log.timestamp);
        return d.getDay() === 0; // 0 is Sunday
    });

    console.log(`- Logs created on a Sunday: ${sundayLogs.length}`);

    // 3. Filter for Holidays
    // We need to fetch holidays first
    const holidays = await prisma.departmentHoliday.findMany();
    const holidayMap = new Set<string>(); // "Dept|YYYY-MM-DD"

    holidays.forEach(h => {
        const dateStr = h.date.toISOString().split('T')[0];
        holidayMap.add(`${h.department}|${dateStr}`);
    });

    const holidayLogs = failedLogs.filter(log => {
        const dateStr = log.timestamp.toISOString().split('T')[0];
        const key = `${log.department}|${dateStr}`;
        return holidayMap.has(key);
    });

    console.log(`- Logs created on a Department Holiday: ${holidayLogs.length}`);

    if (sundayLogs.length > 0 || holidayLogs.length > 0) {
        console.log('\nRecommendation: These logs should likely be DELETED to match the new logic.');
    } else {
        console.log('\nData looks clean! No invalid failed logs found.');
    }
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

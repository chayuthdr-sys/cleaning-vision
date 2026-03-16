import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Cleaning Up Invalid "Failed" Logs ---');

    // 1. Fetch System Logs
    const failedLogs = await prisma.staffLog.findMany({
        where: {
            status: 'Failed',
            isSystemGenerated: true
        },
        select: { id: true, timestamp: true, department: true }
    });

    // 2. Identify Invalid IDs
    const idsToDelete: string[] = [];
    const holidays = await prisma.departmentHoliday.findMany();
    const holidayMap = new Set<string>(); // "Dept|YYYY-MM-DD"

    holidays.forEach(h => {
        const dateStr = h.date.toISOString().split('T')[0];
        holidayMap.add(`${h.department}|${dateStr}`);
    });

    for (const log of failedLogs) {
        const d = new Date(log.timestamp);
        const dateStr = d.toISOString().split('T')[0];
        const isSunday = d.getDay() === 0;
        const isHoliday = holidayMap.has(`${log.department}|${dateStr}`);

        if (isSunday || isHoliday) {
            idsToDelete.push(log.id);
        }
    }

    console.log(`Found ${idsToDelete.length} invalid logs to delete.`);

    if (idsToDelete.length > 0) {
        // 3. Delete
        const result = await prisma.staffLog.deleteMany({
            where: {
                id: { in: idsToDelete }
            }
        });
        console.log(`✅ Deleted ${result.count} logs.`);
    } else {
        console.log('✅ No cleanup needed.');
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

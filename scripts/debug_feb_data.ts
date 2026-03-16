import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const selectedMonthStr = '2026-02';
    const [year, month] = selectedMonthStr.split('-').map(Number);
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    console.log(`Checking data for: ${selectedMonthStr}`);
    console.log(`Range: ${startOfMonth.toISOString()} to ${endOfMonth.toISOString()}`);

    // All standards
    const allStandards = await prisma.standard.findMany({
        include: { cleaningArea: { include: { assignedUsers: true } } }
    });
    console.log(`Total Standards in DB: ${allStandards.length}`);

    // Unique Departments
    const depts = Array.from(new Set(allStandards.map(s => s.department)));
    console.log(`Departments: ${depts.join(', ')}`);

    for (const dept of depts) {
        const deptStandards = allStandards.filter(s => s.department === dept);

        // Match updated DashboardContent (No filter)
        const filteredStandards = deptStandards;

        const logs = await prisma.leaderLog.findMany({
            where: {
                department: dept,
                timestamp: { gte: startOfMonth, lte: endOfMonth }
            }
        });

        console.log(`\nDepartment: ${dept}`);
        console.log(` - Dept Standards: ${deptStandards.length}`);
        console.log(` - Filtered Standards (Manned): ${filteredStandards.length}`);
        console.log(` - Logs in February: ${logs.length}`);
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

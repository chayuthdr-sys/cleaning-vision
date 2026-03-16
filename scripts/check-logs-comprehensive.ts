
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function check() {
    console.log("=== Checking Shift Status ===");

    // 1. Check Leader Logs (Used for Graph)
    const leaderLogs = await prisma.leaderLog.findMany({
        take: 20,
        orderBy: { timestamp: 'desc' },
        include: { leader: { select: { name: true, shiftId: true } } }
    });

    let leaderUnassigned = 0;
    leaderLogs.forEach(l => {
        if (!l.leader?.shiftId) leaderUnassigned++;
    });

    console.log(`\n[LeaderLog] (Graph Data)`);
    console.log(`Checked Last 20 Logs.`);
    console.log(`- With Assigned Shift: ${20 - leaderUnassigned}`);
    console.log(`- Unassigned (Null Shift): ${leaderUnassigned}`);
    if (leaderUnassigned > 0) console.log("Example Unassigned Leader:", leaderLogs.find(l => !l.leader?.shiftId)?.leader?.name);

    // 2. Check Staff Logs (Used for Task Details)
    const staffLogs = await prisma.staffLog.findMany({
        take: 20,
        orderBy: { timestamp: 'desc' },
        include: { staff: { select: { name: true, shiftId: true } } }
    });

    let staffUnassigned = 0;
    staffLogs.forEach(l => {
        if (!l.staff?.shiftId) staffUnassigned++;
    });

    console.log(`\n[StaffLog] (Task Data)`);
    console.log(`Checked Last 20 Logs.`);
    console.log(`- With Assigned Shift: ${20 - staffUnassigned}`);
    console.log(`- Unassigned (Null Shift): ${staffUnassigned}`);
    if (staffUnassigned > 0) console.log("Example Unassigned Staff:", staffLogs.find(l => !l.staff?.shiftId)?.staff?.name);

}

check()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

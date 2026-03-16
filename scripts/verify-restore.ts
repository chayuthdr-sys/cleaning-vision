
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verify() {
    console.log("=== Database Verification Report ===");

    // 1. Check Shift Types
    const shifts = await prisma.shiftType.findMany();
    console.log(`✅ Shifts Found: ${shifts.length}`);
    shifts.forEach(s => console.log(`   - ${s.name} (${s.startTime}-${s.endTime})`));

    // 2. Check Users
    const users = await prisma.user.findMany({
        orderBy: { email: 'asc' },
        include: { shiftType: true }
    });
    console.log(`✅ Users Found: ${users.length}`);
    console.log("--- Email List ---");
    users.forEach((u: any) => console.log(`- ${u.email} (${u.role})`));
    console.log("------------------");

    // 3. Check Standards
    const standards = await prisma.standard.count();
    console.log(`✅ Standards Found: ${standards}`);

    // 4. Check Logs (Mocked)
    const staffLogs = await prisma.staffLog.count();
    const leaderLogs = await prisma.leaderLog.count();
    console.log(`✅ Staff Logs: ${staffLogs}`);
    console.log(`✅ Leader Logs: ${leaderLogs}`);

    // Check newly added fields
    const leaderLogSample = await prisma.leaderLog.findFirst();
    console.log(`   LeaderLog Structure check: shiftName field exists? ${leaderLogSample ? 'Yes (Value: ' + leaderLogSample.shiftName + ')' : 'No mock logs'}`);
}

verify()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

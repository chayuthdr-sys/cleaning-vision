
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    // 1. Ensure Manager Role
    await prisma.user.updateMany({
        where: { email: 'manager.prod@factory.com' },
        data: { role: 'MANAGER' }
    });
    console.log("Manager role enforced.");

    // 2. Clear Leader Logs for Main Line B (T002) to ensure it's open
    await prisma.leaderLog.deleteMany({
        where: { taskId: 'T002' }
    });
    console.log("Main Line B (T002) logs cleared.");

    // 3. Ensure Staff Log exists for T002 (so it's yellow/ready)
    // Actually, let's just make sure it's clean slate for T002
    await prisma.staffLog.deleteMany({ where: { taskId: 'T002' } });
    console.log("Main Line B (T002) staff logs cleared. Status should be Gray/Pending.");
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

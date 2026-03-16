
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- USERS ---');
    const users = await prisma.user.findMany();
    users.forEach(u => console.log(`${u.email} -> ${u.role} (${u.department})`));

    console.log('\n--- STANDARDS ---');
    const standards = await prisma.standard.findMany();
    standards.forEach(s => console.log(`${s.taskId}: ${s.locationName} (${s.department})`));

    console.log('\n--- STAFF LOGS (Today) ---');
    const logs = await prisma.staffLog.findMany();
    console.log(logs);

    console.log('\n--- LEADER LOGS ---');
    const llogs = await prisma.leaderLog.findMany();
    console.log(llogs);
}

main();

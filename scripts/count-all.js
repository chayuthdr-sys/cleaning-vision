
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- Counting ALL Day Logs ---');
    const start = new Date('2026-01-20T00:00:00.000Z');

    // Find ALL logs today
    const logs = await prisma.staffLog.findMany({
        where: { timestamp: { gte: start } },
        include: { user: { select: { name: true, email: true } } }
    });

    console.log(`Total Logs Today: ${logs.length}`);
    logs.forEach(l => {
        console.log(`- User: ${l.user?.name} | Time: ${l.timestamp.toISOString()}`);
    });
}

main().finally(async () => await prisma.$disconnect());

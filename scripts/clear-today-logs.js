
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- Cleaning Today Logs ---');
    const start = new Date('2026-01-20T00:00:00.000Z');

    // Hardcoded for 'QA user' based on typical email, or just delete *all* logs for today for simplicity if dev env.
    // Safety: Let's find the user first.
    const user = await prisma.user.findFirst({ where: { role: 'QA' } });
    if (!user) {
        console.log("QA User not found");
        return;
    }

    const { count } = await prisma.staffLog.deleteMany({
        where: {
            staffId: user.id,
            timestamp: { gte: start }
        }
    });

    console.log(`Deleted ${count} logs for user ${user.name} from today.`);
}

main().finally(async () => await prisma.$disconnect());

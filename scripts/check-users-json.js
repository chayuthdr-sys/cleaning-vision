
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const users = await prisma.user.findMany({
            where: { role: 'MANAGER' }
        });
        console.log(JSON.stringify(users, null, 2));
    } catch (e) {
        console.log("Error:", e.message);
    }
}

main().finally(() => prisma.$disconnect());

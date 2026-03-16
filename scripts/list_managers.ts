import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const managers = await prisma.user.findMany({
        where: { role: 'MANAGER' }
    });
    console.log(JSON.stringify(managers, null, 2));
}

main().finally(() => prisma.$disconnect());

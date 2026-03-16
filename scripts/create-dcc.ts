import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const email = 'dcc.user@factory.com';
    const upsertUser = await prisma.user.upsert({
        where: { email },
        update: { role: 'DCC', department: 'Production' },
        create: {
            email,
            name: 'DCC Officer',
            password: 'password', // Plain text for mock
            role: 'DCC',
            department: 'Production',
        },
    });
    console.log(`Upserted DCC user: ${upsertUser.email}`);
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error(e);
        await prisma.$disconnect();
        process.exit(1);
    });

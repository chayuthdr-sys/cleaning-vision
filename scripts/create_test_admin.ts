import { PrismaClient, Role } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const email = 'admin.test@factory.com';
    const password = 'password';

    console.log(`Checking/Creating user ${email}...`);

    const user = await prisma.user.upsert({
        where: { email },
        update: {
            role: Role.ADMIN,
            department: 'ALL',
            password: password
        },
        create: {
            email,
            name: 'Test Admin',
            role: Role.ADMIN,
            department: 'ALL',
            password: password
        }
    });

    console.log(`User ${email} is ready. ID: ${user.id}`);
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })

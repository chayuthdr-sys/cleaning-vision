
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log('Checking Users...');
    const users = await prisma.user.findMany();
    console.table(users.map(u => ({
        email: u.email,
        role: u.role,
        dept: u.department,
        passwordSnippet: u.password.substring(0, 5) + '...'
    })));
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());

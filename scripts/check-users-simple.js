
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- USER LIST ---');
    try {
        const users = await prisma.user.findMany();
        users.forEach(u => {
            console.log(`Email: ${u.email} | Role: ${u.role} | Dept: ${u.department} | Password: ${u.password}`);
        });
        if (users.length === 0) console.log("NO USERS FOUND.");
    } catch (e) {
        console.error("DB Error:", e);
    }
}

main()
    .finally(() => prisma.$disconnect());

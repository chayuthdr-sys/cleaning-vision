
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const managers = await prisma.user.findMany({
        where: { role: 'MANAGER' },
        select: { email: true, name: true, department: true }
    });

    if (managers.length === 0) {
        console.log("NO MANAGERS FOUND IN DATABASE");
    } else {
        console.log("--- FOUND MANAGERS ---");
        managers.forEach(m => {
            console.log(`Email: ${m.email} | Name: ${m.name} | Dept: ${m.department}`);
        });
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

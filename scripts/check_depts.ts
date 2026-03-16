import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const users = await prisma.user.findMany({
        where: { role: 'MANAGER' }
    });
    console.log(`Managers:`, users.map(u => ({ email: u.email, dept: u.department })));

    const depts = await prisma.department.findMany();
    console.log(`Available Departments in DB:`, depts.map(d => d.name));

    const distinctStds = await prisma.standard.findMany({
        select: { department: true },
        distinct: ['department']
    });
    console.log(`Departments used in Standards:`, distinctStds.map(s => s.department));
}

main().finally(() => prisma.$disconnect());

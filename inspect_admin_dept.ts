
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const deptName = "ADMINISTRATION";
    
    console.log(`Searching for department: ${deptName}`);
    
    const department = await prisma.department.findUnique({
        where: { name: deptName }
    });
    
    console.log('Department:', JSON.stringify(department, null, 2));

    const areas = await prisma.cleaningArea.findMany({
        where: { department: deptName }
    });
    console.log(`Found ${areas.length} areas:`, JSON.stringify(areas.map(a => ({ id: a.id, name: a.name })), null, 2));

    const standards = await prisma.standard.findMany({
        where: { department: deptName }
    });
    console.log(`Found ${standards.length} standards (tasks).`);

    const users = await prisma.user.findMany({
        where: { department: { contains: deptName, mode: 'insensitive' }, role: 'LEADER' }
    });
    console.log(`Found ${users.length} leaders:`, JSON.stringify(users.map(u => ({ id: u.id, name: u.name, dept: u.department })), null, 2));
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

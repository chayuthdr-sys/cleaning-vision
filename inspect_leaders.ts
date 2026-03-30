
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const depts = ["ADMINISTRATION", "OFFICE"];
    
    for (const d of depts) {
        const leaders = await prisma.user.findMany({
            where: { department: d, role: 'LEADER' }
        });
        console.log(`Dept: ${d} -> Leaders:`, leaders.map(l => l.name));
    }
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());

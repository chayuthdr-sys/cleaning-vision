import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("=== Manager Department Capitalization Check ===");
    const managers = await prisma.user.findMany({ where: { role: 'MANAGER' } });

    for (const m of managers) {
        console.log(`Email: ${m.email}, Dept: '${m.department}'`);
    }

    const deptStr = "PRINTING";
    const stdCount = await prisma.standard.count({ where: { department: deptStr } });
    console.log(`\nStandards for '${deptStr}': ${stdCount}`);

    const stdCountLower = await prisma.standard.count({ where: { department: "Printing" } });
    console.log(`Standards for 'Printing': ${stdCountLower}`);
}

main().finally(() => prisma.$disconnect());

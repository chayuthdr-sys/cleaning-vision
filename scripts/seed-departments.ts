import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding Departments from existing data...');

    // 1. Collect unique departments from Users
    const users = await prisma.user.findMany({
        select: { department: true }
    });
    const userDepts = new Set(users.map(u => u.department).filter(Boolean));

    // 2. Collect unique departments from Standards
    const standards = await prisma.standard.findMany({
        select: { department: true }
    });
    const standardDepts = new Set(standards.map(s => s.department).filter(Boolean));

    // 3. Merge Sets
    const allDepts = new Set([...userDepts, ...standardDepts]);

    console.log(`Found ${allDepts.size} unique departments:`, Array.from(allDepts));

    // 4. Upsert into Department Table
    for (const deptName of allDepts) {
        if (!deptName) continue;

        await prisma.department.upsert({
            where: { name: deptName },
            update: {}, // Do nothing if exists
            create: {
                name: deptName,
                description: `Imported from existing data`
            }
        });
        console.log(`✅ Synced: ${deptName}`);
    }

    console.log('🎉 Department Seeding Completed!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

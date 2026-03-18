import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Importing Departments from tmp_depts.json...');

    const jsonPath = path.join(process.cwd(), 'tmp_depts.json');
    if (!fs.existsSync(jsonPath)) {
        console.error('❌ Error: tmp_depts.json not found!');
        process.exit(1);
    }

    const depts: string[] = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    console.log(`Found ${depts.length} departments to sync.`);

    for (const deptName of depts) {
        if (!deptName) continue;

        await prisma.department.upsert({
            where: { name: deptName },
            update: {}, // Do nothing if exists
            create: {
                name: deptName,
                description: `Imported from USER.xlsx`
            }
        });
        console.log(`✅ Synced: ${deptName}`);
    }

    console.log('🎉 Department Import Completed!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

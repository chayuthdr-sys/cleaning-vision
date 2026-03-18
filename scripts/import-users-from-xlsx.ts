import { PrismaClient, Role } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

interface UserRow {
    Department: string;
    Name: string;
    Email: string;
    Password: string;
    Role: string;
}

async function main() {
    console.log('🌱 Importing Users from tmp_users.json...');

    const jsonPath = path.join(process.cwd(), 'tmp_users.json');
    if (!fs.existsSync(jsonPath)) {
        console.error('❌ Error: tmp_users.json not found!');
        process.exit(1);
    }

    const userData: UserRow[] = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    console.log(`Found ${userData.length} users to sync.`);

    for (const row of userData) {
        if (!row.Email) continue;

        // Map role string to Role enum
        let role: Role = Role.LEADER;
        const roleStr = row.Role.toUpperCase().trim();
        if (roleStr === 'MANAGER') role = Role.MANAGER;
        if (roleStr === 'QA') role = Role.QA;
        if (roleStr === 'DCC') role = Role.DCC;
        if (roleStr === 'ADMIN') role = Role.ADMIN;

        const email = row.Email.trim().replace(/@fujiaeal\.com$/, '@fujiseal.com');

        await prisma.user.upsert({
            where: { email: email },
            update: {
                name: row.Name,
                role: role,
                department: row.Department,
                password: row.Password.toString()
            },
            create: {
                email: email,
                name: row.Name,
                password: row.Password.toString(),
                role: role,
                department: row.Department
            }
        });

        console.log(`✅ Synced: ${row.Email}`);
    }

    console.log('🎉 User Import Completed!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

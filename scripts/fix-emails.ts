import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Updating all user email suffixes to @fujiseal.com...');

    const users = await prisma.user.findMany();
    console.log(`Found ${users.length} users.`);

    let updatedCount = 0;
    for (const user of users) {
        if (!user.email.endsWith('@fujiseal.com')) {
            const newEmail = user.email.replace(/@.*$/, '@fujiseal.com');
            console.log(`🔄 Updating ${user.email} -> ${newEmail}`);
            
            await prisma.user.update({
                where: { id: user.id },
                data: { email: newEmail }
            });
            updatedCount++;
        }
    }

    console.log(`✅ Completed. Updated ${updatedCount} users.`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

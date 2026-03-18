import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Merging users and fixing email suffixes to @fujiseal.com...');

    const users = await prisma.user.findMany();
    console.log(`Found ${users.length} total users.`);

    for (const user of users) {
        if (user.email.endsWith('@fujiaeal.com')) {
            const correctEmail = user.email.replace('@fujiaeal.com', '@fujiseal.com');
            console.log(`🔍 Checking for existing user with correct email: ${correctEmail}`);

            const existingUser = await prisma.user.findUnique({
                where: { email: correctEmail }
            });

            if (existingUser) {
                console.log(`⚠️ Collision found for ${correctEmail}. Merging ${user.id} -> ${existingUser.id}`);
                
                // Move all related records from the typo account to the correct account
                await prisma.$transaction([
                    prisma.staffLog.updateMany({
                        where: { staffId: user.id },
                        data: { staffId: existingUser.id }
                    }),
                    prisma.leaderLog.updateMany({
                        where: { leaderId: user.id },
                        data: { leaderId: existingUser.id }
                    }),
                    prisma.monthlyAudit.updateMany({
                        where: { managerId: user.id },
                        data: { managerId: existingUser.id }
                    }),
                    prisma.monthlyApproval.updateMany({
                        where: { managerId: user.id },
                        data: { managerId: existingUser.id }
                    }),
                    prisma.lateSubmissionPermission.updateMany({
                        where: { approvedById: user.id },
                        data: { approvedById: existingUser.id }
                    }),
                    // Delete the typo user
                    prisma.user.delete({
                        where: { id: user.id }
                    })
                ]);
                console.log(`✅ Merged and deleted typo account: ${user.email}`);
            } else {
                console.log(`🔄 No collision. Renaming ${user.email} -> ${correctEmail}`);
                await prisma.user.update({
                    where: { id: user.id },
                    data: { email: correctEmail }
                });
                console.log(`✅ Renamed: ${correctEmail}`);
            }
        }
    }

    console.log('🎉 Email suffix update completed!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

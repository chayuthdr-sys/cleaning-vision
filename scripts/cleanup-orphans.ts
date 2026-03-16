
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Cleaning up orphaned standards...');
    const { count } = await prisma.standard.deleteMany({
        where: {
            cleaningAreaId: null
        }
    });
    console.log(`Deleted ${count} orphaned standards.`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

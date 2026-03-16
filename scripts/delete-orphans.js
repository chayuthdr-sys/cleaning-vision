
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- Deleting Orphaned Standards ---');

    // Check count first
    const orphans = await prisma.standard.count({
        where: { cleaningAreaId: null }
    });

    console.log(`Found ${orphans} orphaned standards.`);

    if (orphans > 0) {
        const { count } = await prisma.standard.deleteMany({
            where: { cleaningAreaId: null }
        });
        console.log(`Successfully deleted ${count} items.`);
    }
}

main().finally(async () => await prisma.$disconnect());

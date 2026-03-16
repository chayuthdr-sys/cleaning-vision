import { PrismaClient } from '@prisma/client';

async function cleanupTodayFails() {
    const prisma = new PrismaClient();
    try {
        // We want to delete Failed logs for March 13th, 2026 (Local Time)
        // Adjust for UTC if necessary, but prisma queries usually handle local well if configured
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const endOfToday = new Date();
        endOfToday.setHours(23, 59, 59, 999);

        console.log(`Cleaning up Failed logs between ${today.toISOString()} and ${endOfToday.toISOString()}`);

        const result = await prisma.staffLog.deleteMany({
            where: {
                status: 'Failed',
                isSystemGenerated: true,
                timestamp: {
                    gte: today,
                    lte: endOfToday
                }
            }
        });

        console.log(`Successfully deleted ${result.count} incorrect Failed logs for today.`);
    } catch (e) {
        console.error('Cleanup Failed:', e);
    } finally {
        await prisma.$disconnect();
    }
}

cleanupTodayFails();

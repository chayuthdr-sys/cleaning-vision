
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const depts = ["ADMINISTRATION", "OFFICE"];
    const year = 2026;
    const months = [0, 1]; // Jan, Feb
    const startDate = new Date(Date.UTC(year, 0, 1));
    const endDate = new Date(Date.UTC(year, 2, 1));
    
    console.log(`Starting expanded mock data generation for ${depts.join(', ')}...`);

    const leader = await prisma.user.findFirst({
        where: { department: "ADMINISTRATION", role: 'LEADER' }
    });

    if (!leader) throw new Error(`Required leader not found`);

    for (const dept of depts) {
        console.log(`\nProcessing Department: ${dept}`);
        
        const areas = await prisma.cleaningArea.findMany({ where: { department: dept } });
        const standards = await prisma.standard.findMany({ where: { department: dept, isActive: true } });

        console.log(`Found ${areas.length} areas and ${standards.length} standards.`);

        for (const month of months) {
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            
            for (let d = 1; d <= daysInMonth; d++) {
                const date = new Date(Date.UTC(year, month, d));
                const logTime = new Date(Date.UTC(year, month, d, 10, 0, 0));

                for (const area of areas) {
                    await prisma.areaAssignmentSnapshot.upsert({
                        where: { areaId_date: { areaId: area.id, date } },
                        update: { leaderId: leader.id, leaderName: leader.name, department: dept },
                        create: { date, areaId: area.id, areaName: area.name, leaderId: leader.id, leaderName: leader.name, department: dept }
                    });

                    await prisma.cleaningAreaLog.upsert({
                        where: { areaId_date: { areaId: area.id, date } },
                        update: { status: 'Completed', completedAt: logTime },
                        create: { areaId: area.id, areaName: area.name, department: dept, date, status: 'Completed', completedAt: logTime }
                    });
                }

                for (const std of standards) {
                    const existing = await prisma.leaderLog.findFirst({
                        where: { taskId: std.taskId, timestamp: { gte: date, lt: new Date(date.getTime() + 24*60*60*1000) } }
                    });

                    if (!existing) {
                        await prisma.staffLog.create({
                            data: { taskId: std.taskId, timestamp: logTime, department: dept, status: 'Completed', staffName: 'System Mock' }
                        });
                        await prisma.leaderLog.create({
                            data: { taskId: std.taskId, leaderId: leader.id, timestamp: logTime, photoUrl: 'https://placehold.co/600x400?text=Historical+Data+Mock', status: 'Completed', department: dept, shiftName: 'Morning', staffName: 'System Mock' }
                        });
                    }
                }
            }
            console.log(`  Finished month ${month + 1}`);
        }
    }
    console.log('\nExpanded mock generation complete.');
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());

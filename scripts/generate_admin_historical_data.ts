
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const deptName = "ADMINISTRATION";
    const year = 2026;
    const months = [0, 1]; // Jan, Feb
    
    console.log(`Starting mock data generation for ${deptName} in Jan/Feb ${year}...`);

    const leader = await prisma.user.findFirst({
        where: { department: { contains: deptName, mode: 'insensitive' }, role: 'LEADER' }
    });

    if (!leader) throw new Error(`No leader found for department ${deptName}`);
    console.log(`Using Leader: ${leader.name} (${leader.id})`);

    const areas = await prisma.cleaningArea.findMany({
        where: { department: deptName }
    });
    console.log(`Found ${areas.length} areas in ADMINISTRATION.`);

    const standards = await prisma.standard.findMany({
        where: { department: deptName, isActive: true }
    });
    console.log(`Found ${standards.length} active standards in ADMINISTRATION.`);

    for (const month of months) {
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        for (let d = 1; d <= daysInMonth; d++) {
            const date = new Date(Date.UTC(year, month, d));
            const logTime = new Date(Date.UTC(year, month, d, 10, 0, 0));

            // Area Logs & Snapshots
            for (const area of areas) {
                // Snapshot
                await prisma.areaAssignmentSnapshot.upsert({
                    where: { areaId_date: { areaId: area.id, date } },
                    update: { leaderId: leader.id, leaderName: leader.name },
                    create: {
                        date,
                        areaId: area.id,
                        areaName: area.name,
                        leaderId: leader.id,
                        leaderName: leader.name,
                        department: deptName
                    }
                });

                // CleaningAreaLog
                await prisma.cleaningAreaLog.upsert({
                    where: { areaId_date: { areaId: area.id, date } },
                    update: { status: 'Completed', completedAt: logTime },
                    create: {
                        areaId: area.id,
                        areaName: area.name,
                        department: deptName,
                        date,
                        status: 'Completed',
                        completedAt: logTime
                    }
                });
            }

            // Task Logs
            for (const std of standards) {
                // For StaffLog and LeaderLog, these don't have unique constraints on (taskId, timestamp) 
                // in a way that respects just the date part, so we can check if it exists first or just create.
                // To avoid duplication, let's check.
                const existing = await prisma.leaderLog.findFirst({
                    where: { 
                        taskId: std.taskId, 
                        timestamp: { 
                            gte: new Date(Date.UTC(year, month, d, 0, 0, 0)),
                            lt: new Date(Date.UTC(year, month, d, 23, 59, 59))
                        }
                    }
                });

                if (!existing) {
                    await prisma.staffLog.create({
                        data: {
                            taskId: std.taskId,
                            timestamp: logTime,
                            department: deptName,
                            status: 'Completed',
                            staffName: 'System Mock'
                        }
                    });

                    await prisma.leaderLog.create({
                        data: {
                            taskId: std.taskId,
                            leaderId: leader.id,
                            timestamp: logTime,
                            photoUrl: 'https://placehold.co/600x400?text=Historical+Data+Mock',
                            status: 'Completed',
                            department: deptName,
                            isLateSubmission: false,
                            staffName: 'System Mock',
                            shiftName: 'Morning'
                        }
                    });
                }
            }
        }
        console.log(`Finished month ${month + 1}`);
    }

    console.log('Mock generation complete.');
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

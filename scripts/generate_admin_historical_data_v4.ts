
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const deptName = "ADMINISTRATION";
    const year = 2026;
    const months = [0, 1]; // Jan, Feb
    
    console.log(`Searching for ADMINISTRATION resources...`);
    const areas = await prisma.cleaningArea.findMany({ where: { department: deptName } });
    const standards = await prisma.standard.findMany({ where: { department: deptName, isActive: true } });
    const leader = await prisma.user.findFirst({ where: { department: deptName, role: 'LEADER' } });

    console.log(`Found ${areas.length} areas, ${standards.length} standards, and leader ${leader?.name}`);

    let areaLogsCreated = 0;
    let taskLogsCreated = 0;

    for (const month of months) {
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        for (let d = 1; d <= daysInMonth; d++) {
            const date = new Date(Date.UTC(year, month, d));
            const logTime = new Date(Date.UTC(year, month, d, 10, 0, 0));

            for (const area of areas) {
                await prisma.areaAssignmentSnapshot.upsert({
                    where: { areaId_date: { areaId: area.id, date } },
                    update: { leaderId: leader?.id, leaderName: leader?.name },
                    create: { date, areaId: area.id, areaName: area.name, leaderId: leader?.id, leaderName: leader?.name, department: deptName }
                });

                await prisma.cleaningAreaLog.upsert({
                    where: { areaId_date: { areaId: area.id, date } },
                    update: { status: 'Completed', completedAt: logTime },
                    create: { areaId: area.id, areaName: area.name, department: deptName, date, status: 'Completed', completedAt: logTime }
                });
                areaLogsCreated++;
            }

            for (const std of standards) {
                // Upsert-like behavior for StaffLog/LeaderLog based on date
                const existing = await prisma.leaderLog.findFirst({
                    where: { taskId: std.taskId, timestamp: { gte: date, lt: new Date(date.getTime() + 24*60*60*1000) } }
                });

                if (!existing) {
                    await prisma.staffLog.create({
                        data: { taskId: std.taskId, timestamp: logTime, department: deptName, status: 'Completed', staffName: 'System Mock' }
                    });
                    await prisma.leaderLog.create({
                        data: { taskId: std.taskId, leaderId: leader!.id, timestamp: logTime, photoUrl: 'https://placehold.co/600x400?text=Historical+Data+Mock', status: 'Completed', department: deptName, shiftName: 'Morning', staffName: 'System Mock' }
                    });
                }
                taskLogsCreated++;
            }
        }
    }

    console.log(`Process finished.`);
    console.log(`Expected Area Logs per loop: ${areas.length * 59}`);
    console.log(`Actual iterations: ${areaLogsCreated}`);
    console.log(`Expected Task Logs per loop: ${standards.length * 59}`);
    console.log(`Actual iterations: ${taskLogsCreated}`);
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());

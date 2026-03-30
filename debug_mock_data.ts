
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const deptName = "ADMINISTRATION";
    
    console.log("Areas in ADMINISTRATION:");
    const areas = await prisma.cleaningArea.findMany({
        where: { department: deptName }
    });
    console.log(areas.map(a => ({ id: a.id, name: a.name })));

    console.log("\nSample Area Logs for 2026-01-01:");
    const logs = await prisma.cleaningAreaLog.findMany({
        where: { 
            department: deptName,
            date: {
                gte: new Date('2026-01-01T00:00:00Z'),
                lt: new Date('2026-01-02T00:00:00Z')
            }
        }
    });
    console.log(logs.map(l => ({ areaId: l.areaId, areaName: l.areaName, date: l.date })));
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());

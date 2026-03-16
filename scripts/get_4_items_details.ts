import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const dept = 'PRINTING';
    const year = 2026;
    const month = 3;

    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const holidays = await prisma.departmentHoliday.findMany({
        where: {
            department: dept,
            date: { gte: startOfMonth, lte: endOfMonth }
        }
    });
    const holidaySet = new Set(holidays.map(h => h.date.toISOString().split('T')[0]));

    const globalLogs = await prisma.leaderLog.findMany({
        where: {
            department: dept,
            timestamp: { gte: startOfMonth, lte: endOfMonth },
        },
        include: {
            leader: true
        }
    });
    
    const standards = await prisma.standard.findMany({
        where: { department: dept },
        include: { cleaningArea: true }
    });

    const deptLogs = globalLogs.filter(l => {
        if (l.department !== dept) return false;
        if (l.status !== 'Completed' || l.isLateSubmission) return false;
        
        const logDate = l.timestamp;
        const dateStr = `${logDate.getFullYear()}-${String(logDate.getMonth() + 1).padStart(2, '0')}-${String(logDate.getDate()).padStart(2, '0')}`;
        
        if (logDate.getDay() === 0) return false; // Exclude Sunday
        if (holidaySet.has(dateStr)) return false; // Exclude Holiday
        
        return true;
    });

    console.log(`--- รายการที่นับว่าตรงเวลา ${deptLogs.length} รายการ ของแผนก PRINTING เดือนมีนาคม 2026 ---`);
    deptLogs.forEach((log, index) => {
        const standard = standards.find(s => s.taskId === log.taskId);
        console.log(`\n[รายการที่ ${index + 1}]`);
        console.log(`วันที่ส่ง: ${log.timestamp.toLocaleString('th-TH')}`);
        console.log(`Standard ID: ${log.taskId}`);
        console.log(`จุดที่ทำความสะอาด: ${standard?.locationName || 'Unknown'}`);
        console.log(`พื้นที่: ${standard?.cleaningArea?.name || 'Unknown'}`);
        console.log(`ผู้ตรวจสอบ (Leader): ${log.leader?.name || log.leaderId}`);
        console.log(`สถานะ: ${log.status}`);
        console.log(`รหัสบันทึก (ID): ${log.id}`);
    });
}

main().catch(console.error).finally(() => prisma.$disconnect());

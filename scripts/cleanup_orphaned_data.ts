import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("--- เริ่มกระบวนการลบข้อมูลทดสอบเก่า (Orphaned Logs) ---");

    // Get all valid Task IDs from Standard table
    const allStandards = await prisma.standard.findMany({
        select: { taskId: true }
    });
    
    // Create a Set of valid task Ids
    const validTaskIds = new Set(allStandards.map(s => s.taskId));
    console.log(`จำนวน Standard ที่ใช้งานจริงในระบบ: ${validTaskIds.size} รายการ`);

    // --- LEADER LOGS ---
    // Fetch all leader logs
    const allLeaderLogs = await prisma.leaderLog.findMany({ select: { id: true, taskId: true } });
    
    // Find orphaned leader logs
    const orphanedLeaderLogs = allLeaderLogs.filter(log => !validTaskIds.has(log.taskId));
    
    console.log(`พบ LeaderLog ที่ไม่มี Standard รองรับ (ข้อมูลทดสอบ/ขยะ): ${orphanedLeaderLogs.length} รายการ`);
    
    if (orphanedLeaderLogs.length > 0) {
        const leaderIdsToDelete = orphanedLeaderLogs.map(l => l.id);
        const delLeaderResult = await prisma.leaderLog.deleteMany({
            where: { id: { in: leaderIdsToDelete } }
        });
        console.log(`✅ ลบ LeaderLog เก่าสำเร็จ จำนวน: ${delLeaderResult.count} รายการ`);
    }

    // --- STAFF LOGS ---
    const allStaffLogs = await prisma.staffLog.findMany({ select: { id: true, taskId: true } });
    const orphanedStaffLogs = allStaffLogs.filter(log => !validTaskIds.has(log.taskId));

    console.log(`พบ StaffLog ที่ไม่มี Standard รองรับ (ข้อมูลทดสอบ/ขยะ): ${orphanedStaffLogs.length} รายการ`);

    if (orphanedStaffLogs.length > 0) {
        const staffIdsToDelete = orphanedStaffLogs.map(l => l.id);
        const delStaffResult = await prisma.staffLog.deleteMany({
            where: { id: { in: staffIdsToDelete } }
        });
        console.log(`✅ ลบ StaffLog เก่าสำเร็จ จำนวน: ${delStaffResult.count} รายการ`);
    }

    // --- MONTHLY AUDIT LOGS ---
    const allMonthlyAudits = await prisma.monthlyAudit.findMany({ select: { id: true, taskId: true } });
    const orphanedMonthlyAudits = allMonthlyAudits.filter(log => !validTaskIds.has(log.taskId));

    console.log(`พบ MonthlyAudit ที่ไม่มี Standard รองรับ (ข้อมูลทดสอบ/ขยะ): ${orphanedMonthlyAudits.length} รายการ`);

    if (orphanedMonthlyAudits.length > 0) {
        const auditIdsToDelete = orphanedMonthlyAudits.map(l => l.id);
        const delAuditResult = await prisma.monthlyAudit.deleteMany({
            where: { id: { in: auditIdsToDelete } }
        });
        console.log(`✅ ลบ MonthlyAudit เก่าสำเร็จ จำนวน: ${delAuditResult.count} รายการ`);
    }

    console.log("--- สิ้นสุดการทำความสะอาดฐานข้อมูล ---");
}

main().catch(console.error).finally(() => prisma.$disconnect());

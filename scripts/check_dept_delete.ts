import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("--- เริ่มตรวจสอบข้อมูลที่ผูกอยู่กับแผนก 'test' ---");
    const deptName = 'test';
    
    // Check if Department exists
    const dept = await prisma.department.findUnique({
        where: { name: deptName }
    });
    
    if (!dept) {
        console.log(`ไม่พบแผนก ${deptName} ในตาราง Department`);
        return;
    }
    
    console.log(`พบแผนก ${deptName}: ID = ${dept.id}`);
    
    // Check related tables (since department name is stored as string in these)
    const users = await prisma.user.count({ where: { department: deptName } });
    const areas = await prisma.cleaningArea.count({ where: { department: deptName } });
    const standards = await prisma.standard.count({ where: { department: deptName } });
    const leaderLogs = await prisma.leaderLog.count({ where: { department: deptName } });
    const staffLogs = await prisma.staffLog.count({ where: { department: deptName } });
    const monthlyApprovals = await prisma.monthlyApproval.count({ where: { department: deptName } });
    const monthlyAudits = await prisma.monthlyAudit.count({ where: { department: deptName } });
    
    console.log(`
        - Users: ${users}
        - Areas: ${areas}
        - Standards: ${standards}
        - Leader Logs: ${leaderLogs}
        - Staff Logs: ${staffLogs}
        - Monthly Approvals: ${monthlyApprovals}
        - Monthly Audits: ${monthlyAudits}
    `);
    
    console.log("\nหากต้องการลบแผนกนี้ ต้องจัดการย้าย หรือลบข้อมูลที่เกี่ยวข้องกันก่อน");
}

main().catch(console.error).finally(() => prisma.$disconnect());

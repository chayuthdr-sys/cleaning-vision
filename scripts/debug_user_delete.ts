import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log("--- เริ่มทดสอบลบ User: leader.prod@factory.com ---");
    const email = 'leader.prod@factory.com';
    
    const user = await prisma.user.findUnique({
        where: { email }
    });
    
    if (!user) {
        console.log(`ไม่พบ User: ${email}`);
        return;
    }
    
    console.log(`พบ User: ${user.name} (ID: ${user.id})`);
    
    try {
        await prisma.$transaction([
            prisma.staffLog.deleteMany({ where: { staffId: user.id } }),
            prisma.leaderLog.deleteMany({ where: { leaderId: user.id } }),
            prisma.leaderLog.updateMany({ 
                where: { permittedById: user.id }, 
                data: { permittedById: null }
            }),
            prisma.monthlyAudit.deleteMany({ where: { managerId: user.id } }),
            prisma.monthlyApproval.deleteMany({ where: { managerId: user.id } }),
            prisma.lateSubmissionPermission.deleteMany({ where: { approvedById: user.id } }),
            prisma.user.delete({ where: { id: user.id } })
        ]);
        console.log("ลบสำเร็จ!");
    } catch (e: any) {
        console.error("เกิดข้อผิดพลาดในการลบ:");
        console.error(e);
    }
}

main().catch(console.error).finally(() => prisma.$disconnect());

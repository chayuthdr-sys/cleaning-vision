import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const deptName = 'test';
    const dept = await prisma.department.findUnique({
        where: { name: deptName }
    });
    
    if (!dept) {
        console.log(`ไม่พบแผนก ${deptName}`);
        return;
    }
    
    console.log(`Found dept ${deptName} with id ${dept.id}. Attempting to delete...`);
    try {
        const result = await prisma.department.delete({
            where: { id: dept.id }
        });
        console.log("Success:", result);
    } catch (e: any) {
        console.error("Error during deletion:", e.message);
    }
}

main().catch(console.error).finally(() => prisma.$disconnect());

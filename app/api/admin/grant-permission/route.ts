
import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
        }

        const role = (session.user as any).role;
        if (role !== 'MANAGER' && role !== 'ADMIN' && role !== 'QA') {
            return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
        }

        const body = await request.json();
        const { userDept, dateStr, areaId, reason } = body;

        if (!userDept || !dateStr || !areaId || !reason) {
            return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 });
        }

        // Parse Date
        const [year, month, day] = dateStr.split('-').map(Number);
        const dateUtc = new Date(Date.UTC(year, month - 1, day));

        // Create Permission
        await prisma.lateSubmissionPermission.create({
            data: {
                department: userDept,
                date: dateUtc,
                cleaningAreaId: areaId,
                reason: reason,
                approvedById: session.user.id!
            }
        });

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error("Grant Permission Error:", error);
        return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
    }
}

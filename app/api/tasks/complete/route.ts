import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        console.log("API /api/tasks/complete: Started");
        const body = await request.json();
        const { taskId, note, date: dateStr } = body;

        const session = await auth();
        console.log("API: Auth checked", !!session);
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { department: true, shiftType: { select: { name: true } }, shiftId: true }
        });
        console.log("API: User fetched", !!user);

        if (!user) {
            return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
        }

        let logTimestamp = new Date();

        // Retroactive Logic matching actions.ts
        if (dateStr) {
            const targetDate = new Date(dateStr);
            if (isNaN(targetDate.getTime())) {
                return NextResponse.json({ success: false, error: "Invalid date format" }, { status: 400 });
            }

            const permissionDate = new Date(Date.UTC(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()));

            const task = await prisma.standard.findUnique({
                where: { taskId_department: { taskId, department: user.department } },
                include: { cleaningArea: true }
            });

            if (!task || !task.cleaningAreaId) {
                return NextResponse.json({ success: false, error: "Task area not found" }, { status: 404 });
            }

            const perm = await prisma.lateSubmissionPermission.findUnique({
                where: { cleaningAreaId_date: { cleaningAreaId: task.cleaningAreaId, date: permissionDate } }
            });

            if (!perm) {
                return NextResponse.json({ success: false, error: "No retroactive permission found" }, { status: 403 });
            }
            // Set timestamp to noon on that day
            logTimestamp = new Date(`${dateStr}T12:00:00`);
        }

        console.log("API: Writing to DB...");
        await prisma.staffLog.create({
            data: {
                taskId,
                staffId: session.user.id,
                department: user.department,
                shiftName: user.shiftType?.name || 'Unknown',
                shiftId: user.shiftId,
                note: note || null,
                timestamp: logTimestamp
            }
        });
        console.log("API: DB Write Success");

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("API /api/tasks/complete CRITICAL FAULT:", error);
        return NextResponse.json({ success: false, error: error.message || "Internal Server Error" }, { status: 500 });
    }
}

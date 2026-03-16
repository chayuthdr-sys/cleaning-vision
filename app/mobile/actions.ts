'use server';

import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import { revalidatePath } from 'next/cache';
import { getCurrentShiftWindow } from '@/app/lib/shift';

export async function markStandardAsDone(taskId: string, dateParam?: string, note?: string) {
    console.log(">>> [SERVER] markStandardAsDone START", { taskId, dateParam });
    try {
        const session = await auth();
        if (!session?.user?.id) return { success: false, message: "Unauthorized" };

        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { department: true, shiftType: { select: { name: true } }, shiftId: true }
        });

        if (!user) return { success: false, message: "User not found" };

        let logTimestamp = new Date();
        let shiftStart: Date, shiftEnd: Date;

        if (dateParam) {
            // Retroactive Mode
            const targetDate = new Date(dateParam);
            if (isNaN(targetDate.getTime())) return { success: false, message: "Invalid date format" };

            shiftStart = new Date(targetDate); shiftStart.setHours(0, 0, 0, 0);
            shiftEnd = new Date(targetDate); shiftEnd.setHours(23, 59, 59, 999);
            logTimestamp = new Date(`${dateParam}T12:00:00`);

            // Verify Permission
            const task = await prisma.standard.findUnique({
                where: { taskId_department: { taskId, department: user.department } },
                include: { cleaningArea: true }
            });
            if (!task || !task.cleaningAreaId) return { success: false, message: "Task/Area not found" };

            const perm = await prisma.lateSubmissionPermission.findUnique({
                where: { cleaningAreaId_date: { cleaningAreaId: task.cleaningAreaId, date: new Date(Date.UTC(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate())) } }
            });
            if (!perm) return { success: false, message: "No retroactive permission found" };
        } else {
            // [MODIFIED] Daily Mode (00:00 - 23:59)
            // No longer using getCurrentShiftWindow(). 
            // We treat the "Day" as the unit of responsibility.
            const now = new Date();
            shiftStart = new Date(now); shiftStart.setHours(0, 0, 0, 0);
            shiftEnd = new Date(now); shiftEnd.setHours(23, 59, 59, 999);
        }

        // --- PREVENT DUPLICATES ---
        const existingLog = await prisma.staffLog.findFirst({
            where: {
                taskId,
                staffId: session.user.id,
                timestamp: { gte: shiftStart, lt: shiftEnd }
            }
        });

        if (existingLog) {
            console.log(">>> [SERVER] Updating existing log...");
            await prisma.staffLog.update({
                where: { id: existingLog.id },
                data: {
                    note: note || existingLog.note,
                    timestamp: logTimestamp,
                    status: 'Completed'
                }
            });
        } else {
            console.log(">>> [SERVER] Creating new log...");
            await prisma.staffLog.create({
                data: {
                    taskId,
                    staffId: session.user.id,
                    department: user.department,
                    shiftName: user.shiftType?.name || 'Unknown',
                    shiftId: user.shiftId,
                    note: note || null,
                    timestamp: logTimestamp,
                    status: 'Completed'
                }
            });
        }

        revalidatePath('/mobile');
        revalidatePath('/mobile');
        return { success: true };

    } catch (error: any) {
        console.error(">>> [SERVER] markStandardAsDone Error:", error);
        return { success: false, message: error.message || "Internal Server Error" };
    }
}

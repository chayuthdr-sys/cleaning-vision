'use server';

import { auth } from '@/auth';
import { PrismaClient } from '@prisma/client';
import { revalidatePath } from 'next/cache';

import { prisma } from '@/app/lib/prisma';

import { uploadImage, deleteImage } from '@/app/lib/minio';

import { getCurrentShiftWindow } from '@/app/lib/shift';

export async function submitInspection(formData: FormData) {
    try {
        const session = await auth();
        if (!session?.user) return { success: false, message: "Unauthorized" };

        const taskId = formData.get('taskId') as string;
        const photo = formData.get('photo') as File;
        const dateParam = formData.get('date') as string;
        const lateReason = formData.get('lateReason') as string;
        const staffName = formData.get('staffName') as string;
        const isSkipped = formData.get('isSkipped') === 'true';

        if (!taskId) return { success: false, message: "Missing Task ID" };
        if (!isSkipped && (!photo || photo.size === 0)) return { success: false, message: "Missing Photo" };

        const userDept = (session.user as any).department;

        // Determine Logic Date Window
        let shiftStart: Date, shiftEnd: Date;
        let isRetroactive = false;

        if (dateParam) {
            // Retroactive Mode
            const targetDate = new Date(dateParam);
            if (isNaN(targetDate.getTime())) return { success: false, message: "Invalid date parameter" };

            // window for that specific time (noon for better shift matching)
            const targetTime = new Date(`${dateParam}T12:00:00`);
            const window = await getCurrentShiftWindow(targetTime);
            shiftStart = window.start;
            shiftEnd = window.end;
            isRetroactive = true;
        } else {
            // Current Shift Mode
            const window = await getCurrentShiftWindow();
            shiftStart = window.start;
            shiftEnd = window.end;
        }

        // 4. Server-Side Validation: Check Area Assignment
        const userRole = (session.user as any).role;
        const whereClause: any = {
            taskId: taskId,
            department: userDept
        };

        if (userRole === 'LEADER') {
            whereClause.cleaningArea = {
                assignedUsers: {
                    some: { id: session.user.id as string }
                }
            };
        }

        const task = await prisma.standard.findFirst({
            where: whereClause,
            include: { cleaningArea: true }
        });

        if (!task || !task.cleaningAreaId) return { success: false, message: "Task invalid, deleted, or you are not assigned to this area." };

        // -- RETROACTIVE PERMISSION CHECK --
        let permittedById: string | null = null;
        if (isRetroactive) {
            const permissionDate = new Date(Date.UTC(shiftStart.getFullYear(), shiftStart.getMonth(), shiftStart.getDate()));
            const perm = await prisma.lateSubmissionPermission.findUnique({
                where: {
                    cleaningAreaId_date: {
                        cleaningAreaId: task.cleaningAreaId,
                        date: permissionDate
                    }
                }
            });

            if (!perm) {
                return { success: false, message: "Retroactive submission not allowed for this date/area." };
            }
            permittedById = perm.approvedById;
        }

        // Fetch all tasks in this area
        let areaTasks = await prisma.standard.findMany({
            where: { cleaningAreaId: task.cleaningAreaId }
        });

        // Filter out Weekly tasks that are NOT for today
        const shiftDayJs = shiftStart.getDay();
        const shiftDayById = shiftDayJs === 0 ? 7 : shiftDayJs; // 1=Mon...7=Sun

        areaTasks = areaTasks.filter(t => {
            if (t.frequency === 'Weekly') {
                const targetDay = t.frequencyDay || 1;
                return targetDay === shiftDayById;
            }
            return true;
        });

        // --- Upload Logic ---
        let photoUrl = '';
        if (isSkipped) {
            photoUrl = ''; // No photo if skipped
        } else if (photo && photo.size > 0) {
            const buffer = Buffer.from(await photo.arrayBuffer());
            const filename = `inspections/${Date.now()}-${taskId}-${photo.name.replace(/\s/g, '-')}`;
            photoUrl = await uploadImage(buffer, filename, photo.type);
        } else {
            return { success: false, message: "Invalid photo file" };
        }

        const logTimestamp = isRetroactive ? new Date(`${dateParam}T12:00:00`) : new Date();

        // 5. Unified Log Creation (Staff + Leader simultaneously)

        // --- Staff Log ---
        const existingStaffLog = await prisma.staffLog.findFirst({
            where: {
                taskId: taskId,
                department: userDept,
                timestamp: { gte: shiftStart, lt: shiftEnd }
            }
        });

        if (existingStaffLog) {
            await prisma.staffLog.update({
                where: { id: existingStaffLog.id },
                data: {
                    status: 'Completed',
                    timestamp: logTimestamp,
                    staffName: staffName || null,
                }
            });
        } else {
            await prisma.staffLog.create({
                data: {
                    taskId,
                    staffId: session.user.id as string,
                    staffName: staffName || null,
                    department: userDept,
                    status: 'Completed',
                    timestamp: logTimestamp,
                }
            });
        }

        // Fetch User Shift Info for Snapshot
        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { shiftId: true, shiftType: { select: { name: true } } }
        });

        // --- Leader Log ---
        const existingLeaderLog = await prisma.leaderLog.findFirst({
            where: {
                taskId: taskId,
                department: userDept,
                timestamp: { gte: shiftStart, lt: shiftEnd }
            }
        });

        if (existingLeaderLog) {
            await prisma.leaderLog.update({
                where: { id: existingLeaderLog.id },
                data: {
                    photoUrl: photoUrl,
                    timestamp: logTimestamp,
                    status: isRetroactive ? 'Approved Late' : 'Completed',
                    isLateSubmission: isRetroactive,
                    permittedById: permittedById,
                    lateReason: lateReason || null,
                    shiftId: user?.shiftId || null,
                    shiftName: user?.shiftType?.name || null,
                    staffName: staffName || null,
                    isSkipped: isSkipped,
                }
            });
        } else {
            await prisma.leaderLog.create({
                data: {
                    taskId,
                    leaderId: session.user.id as string,
                    department: userDept,
                    photoUrl: photoUrl,
                    status: isRetroactive ? 'Approved Late' : 'Completed',
                    timestamp: logTimestamp,
                    isLateSubmission: isRetroactive,
                    permittedById: permittedById,
                    lateReason: lateReason || null,
                    shiftId: user?.shiftId || null,
                    shiftName: user?.shiftType?.name || null,
                    staffName: staffName || null,
                    isSkipped: isSkipped,
                }
            });
        }

        // --- AUTO-CREATE AREA LOG ---
        const completedLeaderCount = await prisma.leaderLog.count({
            where: {
                taskId: { in: areaTasks.map(t => t.taskId) },
                department: userDept,
                timestamp: { gte: shiftStart, lt: shiftEnd },
                status: { in: ['Completed', 'Approved Late'] }
            }
        });

        if (completedLeaderCount === areaTasks.length) {
            const logDate = new Date(Date.UTC(shiftStart.getFullYear(), shiftStart.getMonth(), shiftStart.getDate()));
            try {
                await prisma.cleaningAreaLog.create({
                    data: {
                        areaId: task.cleaningAreaId,
                        areaName: task.cleaningArea?.name || 'Unknown',
                        department: userDept,
                        date: logDate,
                        status: 'Completed'
                    }
                });
            } catch (ignored) { }
        }

        revalidatePath('/mobile');
        return { success: true };

    } catch (error: any) {
        console.error("Submit Inspection Error:", error);
        return { success: false, message: error.message || "Internal Server Error" };
    }
}

export async function revokeStaffLog(taskId: string, dateParam?: string) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    const userRole = (session.user as any).role;
    const userDept = (session.user as any).department;

    if (!['LEADER', 'MANAGER', 'QA', 'ADMIN'].includes(userRole)) {
        throw new Error("Unauthorized: Role cannot revoke logs");
    }

    // Determine Window
    let shiftStart: Date, shiftEnd: Date;
    if (dateParam) {
        const targetDate = new Date(dateParam);
        if (isNaN(targetDate.getTime())) throw new Error("Invalid date");
        const targetTime = new Date(`${dateParam}T12:00:00`);
        const window = await getCurrentShiftWindow(targetTime);
        shiftStart = window.start;
        shiftEnd = window.end;
    } else {
        const window = await getCurrentShiftWindow();
        shiftStart = window.start;
        shiftEnd = window.end;
    }

    // Find the log
    const staffLog = await prisma.staffLog.findFirst({
        where: {
            taskId: taskId,
            department: userDept,
            timestamp: { gte: shiftStart, lt: shiftEnd }
        }
    });

    if (!staffLog) {
        throw new Error("Staff log not found for this task in the current view.");
    }

    // Delete
    await prisma.staffLog.delete({
        where: { id: staffLog.id }
    });

    // We normally don't need to touch Leader Log here? 
    // YES WE DO. If Leader Revokes, it implies rejection or reset.
    // Leaving LeaderLog creates an "Orphaned Inspection" state where Task appears done (by Leader) but not by Staff.
    // To fully "Revoke" and allow Staff to submit again (and Leader to inspect again), we must clear LeaderLog too.

    // Find Leader Log
    const leaderLog = await prisma.leaderLog.findFirst({
        where: {
            taskId: taskId,
            department: userDept,
            timestamp: { gte: shiftStart, lt: shiftEnd }
        }
    });

    if (leaderLog) {
        await prisma.leaderLog.delete({ where: { id: leaderLog.id } });
    }

    // Safest: Only delete Staff Log as requested. Leader can edit their own log separately if needed (though UI handles that via form).
    // UPDATE: User confirmed "Mark Done is not working" (Staff) and "Revoke Status is not working" (Leader).
    // The Revoke issue is likely that it doesn't clear the "Green Check" because LeaderLog remains.


    revalidatePath('/mobile');
    revalidatePath('/mobile');
    revalidatePath(`/mobile/inspect/${taskId}`);
}

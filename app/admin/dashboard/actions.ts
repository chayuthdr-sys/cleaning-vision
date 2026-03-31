'use server';

import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import { revalidatePath } from 'next/cache';
import { getTrueMissingCount } from '@/app/lib/actions';

// Legacy action from original page.tsx (might be unused now but keeping for safety)
export async function grantPermission(formData: FormData) {
    const logId = formData.get('logId') as string;
    const session = await auth();
    if (!session?.user || (session.user as any).role !== 'MANAGER') return; // Security check

    await prisma.leaderLog.update({
        where: { id: logId },
        data: {
            status: 'Approved Late',
            permittedById: session.user.id
        }
    });

    revalidatePath('/admin/dashboard');
    revalidatePath('/mobile/dashboard');
}

export async function grantAreaLatePermission(department: string, dateStr: string, areaId: string, reason: string) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    // Check role? Assuming Manager or Admin can grant.
    const role = (session.user as any).role;
    if (role !== 'MANAGER' && role !== 'ADMIN' && role !== 'QA') {
        throw new Error("Forbidden");
    }

    const targetDate = new Date(dateStr);
    // Ensure UTC Midnight based on dateStr (YYYY-MM-DD)
    const [year, month, day] = dateStr.split('-').map(Number);
    const dateUtc = new Date(Date.UTC(year, month - 1, day));

    // Create or Update LateSubmissionPermission
    await prisma.lateSubmissionPermission.create({
        data: {
            department,
            date: dateUtc,
            cleaningAreaId: areaId,
            reason: reason,
            approvedById: session.user.id!
        }
    });

    revalidatePath('/admin/dashboard');
    revalidatePath('/mobile/dashboard');
}

export async function submitMonthApproval(formData: FormData) {
    const month = formData.get('month') as string;
    const session = await auth();
    if (!session?.user) return; // Error handling usually needed

    const userDept = (session.user as any).department;
    if (!userDept) return;

    // Check for Missed Tasks before allowing approval
    const missingCount = await getTrueMissingCount(month, userDept);
    if (missingCount > 0) {
        throw new Error(`Cannot approve: There are ${missingCount} missed tasks in this month. Please resolve them first.`);
    }

    // Create MonthlyApproval
    // Parse Frozen Metrics
    const frozenTotalTasks = formData.has('frozenTotalTasks') ? parseInt(formData.get('frozenTotalTasks') as string, 10) : null;
    const frozenCompletedTasks = formData.has('frozenCompletedTasks') ? parseInt(formData.get('frozenCompletedTasks') as string, 10) : null;
    const frozenIncompleteCount = formData.has('frozenIncompleteCount') ? parseInt(formData.get('frozenIncompleteCount') as string, 10) : null;
    const frozenScoreStr = formData.get('frozenScore') as string;
    const frozenScore = frozenScoreStr ? parseFloat(frozenScoreStr) : null;

    // Check if exists?
    const existing = await prisma.monthlyApproval.findUnique({
        where: {
            monthYear_department: {
                monthYear: month,
                department: userDept
            }
        }
    });

    if (!existing) {
        await prisma.monthlyApproval.create({
            data: {
                monthYear: month,
                department: userDept,
                managerId: session.user.id!,
                status: 'Approved',
                frozenTotalTasks,
                frozenCompletedTasks,
                frozenIncompleteCount,
                frozenScore
            }
        });
    }

    revalidatePath('/admin/dashboard');
    revalidatePath('/mobile/dashboard');
}

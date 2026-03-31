import { auth } from '@/auth';
import { PrismaClient } from '@prisma/client';
import InspectionForm from './components/InspectionForm';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { prisma } from '@/app/lib/prisma';

export default async function InspectionPage({
    params,
    searchParams
}: {
    params: Promise<{ taskId: string }>;
    searchParams?: Promise<{ date?: string }>;
}) {
    const { taskId: rawTaskId } = await params;
    const resolvedSearchParams = await searchParams;
    const dateParam = resolvedSearchParams?.date;

    const session = await auth();
    if (!session?.user) return null;

    const taskId = decodeURIComponent(rawTaskId);
    const userRole = (session.user as any).role;
    const userDept = (session.user as any).department;
    const isSuperUser = ['ADMIN', 'QA', 'DCC'].includes(userRole);

    // 1. Fetch Task
    const whereClause: any = { taskId: taskId };
    if (!isSuperUser) {
        whereClause.department = userDept;
    }

    if (userRole === 'LEADER') {
        whereClause.cleaningArea = {
            assignedUsers: {
                some: { id: session.user.id }
            }
        };
    }

    const task = await prisma.standard.findFirst({
        where: whereClause,
        include: { cleaningArea: true }
    });

    if (!task) notFound();

    // 2. Determine View Date (Today vs Retroactive)
    const viewDate = dateParam ? new Date(dateParam) : new Date();
    const isRetroactive = !!dateParam && dateParam !== new Date().toISOString().slice(0, 10);

    const viewStart = new Date(viewDate); viewStart.setHours(0, 0, 0, 0);
    const viewEnd = new Date(viewDate); viewEnd.setHours(23, 59, 59, 999);

    // 3. Check for Late Submission Permission
    let hasLatePermission = false;
    if (isRetroactive && task.cleaningAreaId) {
        // Permission is stored with UTC Midnight date
        const permissionDate = new Date(Date.UTC(viewDate.getFullYear(), viewDate.getMonth(), viewDate.getDate()));
        const permission = await prisma.lateSubmissionPermission.findUnique({
            where: {
                cleaningAreaId_date: {
                    cleaningAreaId: task.cleaningAreaId,
                    date: permissionDate
                }
            }
        });
        hasLatePermission = !!permission;
    }

    // 4. Validation: Check if whole area is completed by staff Use VIEW DATE
    const areaId = task.cleaningAreaId;
    let areaTasks = await prisma.standard.findMany({
        where: { cleaningAreaId: areaId }
    });

    // [FIX] Filter out Weekly tasks that are NOT for today
    const viewDayJs = viewStart.getDay();
    const viewDayById = viewDayJs === 0 ? 7 : viewDayJs; // 1=Mon...7=Sun
    const year = viewStart.getFullYear();
    const month = viewStart.getMonth();

    areaTasks = areaTasks.filter(t => {
        if (t.frequency === 'Weekly') {
            const targetDay = t.frequencyDay || 1;
            return targetDay === viewDayById;
        }
        if (t.frequency === 'Yearly') {
            if ((t as any).frequencyMonth !== month + 1) return false;
        }
        if (t.frequency === 'Monthly' || t.frequency === 'Yearly' || t.frequency === 'Bi-Weekly') {
            if (viewDayJs === 0) return false;
            
            const currentDayOfMonth = viewStart.getDate();
            const firstDayOfMonth = new Date(year, month, 1);
            const offsetToFirstMonday = (1 - firstDayOfMonth.getDay() + 7) % 7;
            const firstMondayDate = 1 + offsetToFirstMonday;
            
            let currentWeekNum = 1;
            if (currentDayOfMonth >= firstMondayDate) {
                const daysSinceFirstMonday = currentDayOfMonth - firstMondayDate;
                currentWeekNum = Math.floor(daysSinceFirstMonday / 7) + 1;
            }

            const assignedWeeks = t.frequency === 'Bi-Weekly' ? [1, 2] : [(t as any).frequencyWeek || 1];
            if (!assignedWeeks.includes(currentWeekNum)) return false;
            
            return true;
        }
        return true; // Included if Daily
    });

    const areaLogs = await prisma.staffLog.findMany({
        where: {
            taskId: { in: areaTasks.map(t => t.taskId) },
            timestamp: { gte: viewStart, lte: viewEnd }
        }
    });

    // Fetch if Leader already inspected this task/date
    const existingLeaderLog = await prisma.leaderLog.findFirst({
        where: {
            taskId: taskId,
            department: userDept,
            timestamp: { gte: viewStart, lte: viewEnd }
        }
    });

    const completedTaskIds = new Set(areaLogs.map(l => l.taskId));
    const totalAreaTasks = areaTasks.length;
    const completedAreaTasks = completedTaskIds.size;
    const isAreaComplete = completedAreaTasks === totalAreaTasks;

    const areaStats = {
        total: totalAreaTasks,
        completed: completedAreaTasks,
        isComplete: isAreaComplete, // Form will check this. We might need to override it if permission exists?
        areaName: task.cleaningArea?.name || 'Unknown Area'
    };

    // --- AUTOMATIC STAFF ATTRIBUTION ---
    // Determine current shift for suggestion
    const { shiftId } = await import('@/app/lib/shift').then(m => m.getCurrentShiftWindow());
    
    // Find pattern mapping
    const dayOfWeek = viewStart.getDay() === 0 ? 7 : viewStart.getDay();
    const assignment = await prisma.workerAssignment.findUnique({
        where: {
            areaId_dayOfWeek_shiftId: {
                areaId: task.cleaningAreaId!,
                dayOfWeek,
                shiftId
            }
        },
        include: { worker: true }
    });

    // Fetch specific Staff Log for this task (to allow revocation)
    const currentStaffLog = await prisma.staffLog.findFirst({
        where: {
            taskId: taskId,
            department: userDept,
            timestamp: { gte: viewStart, lte: viewEnd }
        }
    });

    const defaultStaffName = currentStaffLog?.staffName || assignment?.worker.name || "";

    return (
        <div className="max-w-md mx-auto">
            <Link
                href={`/mobile${dateParam ? `?date=${dateParam}` : ''}`}
                className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
            >
                ← กลับหน้ารายการ
            </Link>
            <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                ตรวจงาน
                {isRetroactive && (
                    <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full border border-yellow-200">
                        {new Date(dateParam!).toLocaleDateString('th-TH')}
                    </span>
                )}
            </h2>

            {/* Context Card */}
            <div className="bg-white p-4 rounded shadow-sm mb-4 border border-gray-100">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">{areaStats.areaName}</div>
                <h3 className="font-semibold text-lg text-gray-800">{task.locationName.replace(' (Current)', '')}</h3>
                <p className="text-gray-600 text-sm mt-1">{task.description}</p>
            </div>

            <InspectionForm
                taskId={taskId}
                taskName={task.locationName}
                areaStats={areaStats}
                standardImageUrl={task.standardImageUrl || undefined}
                resultDescription={task.resultDescription || undefined}
                isSkippable={task.isSkippable}
                existingLog={existingLeaderLog ? {
                    photoUrl: existingLeaderLog.photoUrl || "",
                    timestamp: existingLeaderLog.timestamp.toISOString(),
                    lateReason: existingLeaderLog.lateReason || undefined,
                    isSkipped: existingLeaderLog.isSkipped
                } : undefined}
                isRetroactive={isRetroactive}
                targetDate={dateParam}
                hasLatePermission={hasLatePermission}

                staffLogId={currentStaffLog?.id}
                isStaffCompleted={!!currentStaffLog}
                userRole={(session.user as any).role}
                defaultStaffName={defaultStaffName}
            />
        </div>
    );
}

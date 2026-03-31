import { auth } from '@/auth';
import { PrismaClient } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { clsx } from 'clsx';
import { CheckCircle, Circle, AlertCircle, BarChart3, Trophy, Scan, User as UserIcon } from 'lucide-react'; // [FIX] Added Scan and UserIcon here
import MobileTaskItem from './MobileTaskItem';
import MobileTaskAccordion from './MobileTaskAccordion';
import DateSelector from './DateSelector';
import QRScanner from './QRScanner'; // [FIX] Moved Import to top
import Link from 'next/link';

import { prisma } from '@/app/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function MobileDashboard({
    searchParams,
}: {
    searchParams?: Promise<{ view?: string; date?: string; month?: string; areaId?: string; status?: string }>;
}) {
    const session = await auth();
    if (!session?.user?.id) return null;

    // Fetch User
    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
            id: true,
            name: true,
            role: true,
            department: true,
            shiftType: true,
        }
    });

    if (!user) return null;

    // [New Logic] Full Day Window (00:00 - 23:59)
    const now = new Date();
    const shiftStart = new Date(now); shiftStart.setHours(0, 0, 0, 0);
    const shiftEnd = new Date(now); shiftEnd.setHours(23, 59, 59, 999);

    const resolvedParams = await searchParams;
    const view = resolvedParams?.view || 'tasks';
    const currentStatusFilter = resolvedParams?.status || 'all';

    // [New Logic] QR Scan Filter
    const scannedAreaId = resolvedParams?.areaId;

    const dateParam = resolvedParams?.date;
    const toLocalISO = (d: Date) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const todayStr = toLocalISO(shiftStart);
    const isRetroactive = !!dateParam && dateParam !== todayStr;

    let viewDateStart = shiftStart;
    let viewDateEnd = shiftEnd;

    if (isRetroactive && dateParam) {
        const d = new Date(dateParam);
        viewDateStart = new Date(d); viewDateStart.setHours(0, 0, 0, 0);
        viewDateEnd = new Date(d); viewDateEnd.setHours(23, 59, 59, 999);
    }

    // --- View 1: Tasks (Department Scope) ---
    // Fetch ALL Standards for the Department
    let standards = await prisma.standard.findMany({
        where: {
            department: user.department,
            isActive: true,
            cleaningArea: {
                isActive: true,
                // [FIX] QR Filter: If scanned, only show that area
                id: scannedAreaId || undefined,
                // [FIX] Leader Assignment Filter: Show only assigned areas
                ...(user.role === 'LEADER' ? {
                    assignedUsers: {
                        some: { id: user.id }
                    }
                } : {})
            }
        },
        include: { cleaningArea: { include: { assignedUsers: { select: { id: true, role: true } } } } }, // [FIX] Include assigned users to check permission
        orderBy: [
            { cleaningArea: { sequenceNumber: 'asc' } },
            { cleaningArea: { name: 'asc' } },
            { sequenceNumber: 'asc' },
            { locationName: 'asc' }
        ]
    });

    // Check if scanned area is accessible
    if (scannedAreaId && standards.length === 0) {
        // Handled by UI below
    }



    // Holiday Check
    const year = viewDateStart.getFullYear();
    const month = viewDateStart.getMonth();
    const date = viewDateStart.getDate();
    const shiftDate = new Date(Date.UTC(year, month, date));

    const holiday = await prisma.departmentHoliday.findUnique({
        where: {
            department_date: {
                department: user.department,
                date: shiftDate
            }
        }
    });
    const isHoliday = !!holiday;

    // --- Frequency Filtering Logic ---
    if (standards.length > 0) {
        // 1. Fetch Monthly, Yearly, Bi-Weekly Completions
        const longTermTaskIds = standards.filter(s => ['Monthly', 'Yearly', 'Bi-Weekly'].includes(s.frequency)).map(s => s.id);
        
        let monthlyLogs: any[] = [];
        if (longTermTaskIds.length > 0) {
            const startOfMonth = new Date(year, month, 1);
            monthlyLogs = await prisma.staffLog.findMany({
                where: {
                    taskId: { in: longTermTaskIds },
                    timestamp: { gte: startOfMonth },
                    status: 'Completed'
                },
                select: { taskId: true, timestamp: true }
            });
        }

        const viewDayJs = viewDateStart.getDay();
        const viewDay = viewDayJs === 0 ? 7 : viewDayJs; // 1=Mon...7=Sun

        standards = standards.filter(s => {
            if (s.frequency === 'Weekly') {
                const targetDay = (s as any).frequencyDay || 1;
                return targetDay === viewDay;
            }
            if (s.frequency === 'Yearly') {
                if ((s as any).frequencyMonth !== month + 1) return false;
            }

            if (s.frequency === 'Monthly' || s.frequency === 'Yearly' || s.frequency === 'Bi-Weekly') {
                if (isHoliday || new Date(viewDateStart).getDay() === 0) return false;
                
                // Weekly Cal Logic
                const currentDayOfMonth = viewDateStart.getDate();
                const firstDayOfMonth = new Date(viewDateStart.getFullYear(), viewDateStart.getMonth(), 1);
                const dayOfWeekOfFirst = firstDayOfMonth.getDay();
                const offsetToFirstMonday = (1 - dayOfWeekOfFirst + 7) % 7;
                const firstMondayDate = 1 + offsetToFirstMonday;
                
                let currentWeekNum = 1;
                if (currentDayOfMonth >= firstMondayDate) {
                    const daysSinceFirstMonday = currentDayOfMonth - firstMondayDate;
                    currentWeekNum = Math.floor(daysSinceFirstMonday / 7) + 1;
                }

                const assignedWeeks = s.frequency === 'Bi-Weekly' ? [1, 2] : [(s as any).frequencyWeek || 1];
                if (!assignedWeeks.includes(currentWeekNum)) return false;

                // Check if Completed Within This specific Target Week
                const isCompletedInCurrentTarget = monthlyLogs.some((l: any) => {
                    if (l.taskId !== s.id) return false;
                    const logDate = new Date(l.timestamp);
                    const logDayOfMonth = logDate.getDate();
                    let logWeekNum = 1;
                    if (logDayOfMonth >= firstMondayDate) {
                        const dl = logDayOfMonth - firstMondayDate;
                        logWeekNum = Math.floor(dl / 7) + 1;
                    }
                    return logWeekNum === currentWeekNum;
                });
                
                if (isCompletedInCurrentTarget) return false;
                return true;
            }

            // Daily Logic
            if (viewDay === 7) return false; // Sunday
            if (isHoliday) return false;
            return true;
        });
    }

    // [MODIFIED] Fetch logs for the ENTIRE DEPARTMENT (Shared Effort)
    const activeLogs = await prisma.staffLog.findMany({
        where: {
            department: user.department,
            timestamp: {
                gte: viewDateStart,
                lt: viewDateEnd
            }
        },
        include: { staff: { select: { name: true } } } // Include who did it
    });

    const taskLogMap = new Map(activeLogs.map(l => [l.taskId, l]));

    // [NEW] Fetch Late Submission Permissions for this date
    const latePermissions = isRetroactive ? await prisma.lateSubmissionPermission.findMany({
        where: {
            department: user.department,
            date: shiftDate // Standardized to UTC Midnight to match DB storage
        },
        select: { cleaningAreaId: true }
    }) : [];
    const approvedAreaIds = new Set(latePermissions.map(p => p.cleaningAreaId));

    // [FIX] Recalculate counts AFTER filtering
    const totalCount = standards.length;
    const completedCount = standards.filter(s => taskLogMap.get(s.taskId)?.status === 'Completed').length;

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            {/* 1. Header Card */}
            <div className="bg-white/80 backdrop-blur-md rounded-2xl shadow-lg border border-white/50 p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold text-fuji-blue flex items-center gap-2">
                            Hello, {user.name || 'Leader'}
                        </h1>
                        <div className="text-fuji-grey text-xs sm:text-sm mt-2 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 items-start">
                            <DateSelector />
                            <span className="hidden sm:block w-1 h-1 rounded-full bg-gray-300"></span>
                            <span className="text-blue-600 font-medium flex items-center gap-2">
                                Daily Responsibility (00:00 - 23:59)
                            </span>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center mt-3 md:mt-0">
                        {/* [NEW] Scan QR Button - Handled by Client Component or Link/Modal Trigger */}
                        <QRScanner />

                        <span className="px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-100 flex items-center">
                            Dept: {user.department}
                        </span>

                        <Link 
                            href="/mobile/profile" 
                            className="p-2 bg-gray-50 text-gray-600 rounded-full hover:bg-gray-100 transition-colors border border-gray-200"
                            title="My Profile"
                        >
                            <UserIcon className="w-5 h-5" />
                        </Link>

                    </div>
                </div>

                {/* [NEW] Access Denied Warning */}
                {scannedAreaId && standards.length === 0 && (
                    <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-3 animate-pulse">
                        <AlertCircle className="w-5 h-5" />
                        <div>
                            <p className="font-bold">Access Denied (หรือ ไม่พบข้อมูล)</p>
                            <p className="text-sm">คุณไม่ได้รับผิดชอบพื้นที่นี้ หรือพื้นที่นี้ไม่มีรายการตรวจสอบ</p>
                            <a href="?" className="text-xs underline mt-1 block">กลับไปหน้าภาพรวม</a>
                        </div>
                    </div>
                )}
            </div>

            {/* 2. Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                        <div className="flex space-x-1 bg-fuji-grey/10 p-1 rounded-lg w-fit">
                            <Link
                                href="/mobile?view=tasks"
                                className="px-4 py-2 rounded-md text-sm font-medium transition-all bg-fuji-light text-fuji-blue shadow-sm"
                            >
                                Today's Tasks
                            </Link>
                        </div>
                        
                        <a href="/mobile/dashboard" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-bold shadow-md hover:bg-blue-700 transition flex items-center gap-2 w-fit">
                            <BarChart3 className="w-4 h-4" /> View Dashboard
                        </a>
                    </div>

                    {/* Status Filter */}
                    <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
                        {['all', 'not-started', 'in-progress', 'done'].map((s) => (
                            <Link
                                key={s}
                                href={`/mobile?view=tasks&status=${s}${dateParam ? `&date=${dateParam}` : ''}`}
                                className={clsx(
                                    "px-3 py-1.5 rounded-md text-xs font-semibold capitalize tracking-tight transition-all",
                                    currentStatusFilter === s
                                        ? "bg-white text-fuji-blue shadow-sm"
                                        : "text-gray-500 hover:text-gray-700"
                                )}
                            >
                                {s.replace('-', ' ')}
                            </Link>
                        ))}
                    </div>
                </div>
            </div>

            {/* 3. Content */}
            <>
                {isRetroactive && (
                    <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <AlertCircle className="w-6 h-6 text-yellow-600" />
                            <div>
                                <h3 className="text-yellow-800 font-bold">Retroactive Entry Mode</h3>
                            </div>
                            <a href="/mobile?view=tasks" className="px-4 py-2 bg-white text-yellow-700 text-sm font-bold rounded-lg border border-yellow-200 hover:bg-yellow-50 transition-colors">
                                Return to Today
                            </a>
                        </div>
                    </div>
                )}
                {(isHoliday && !isRetroactive) ? (
                    <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-8 text-center border border-purple-100 shadow-sm">
                        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow text-4xl">
                            🎉
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-2">Today is a Holiday!</h2>
                        <p className="text-gray-600 max-w-md mx-auto">
                            No cleaning tasks today ({holiday?.description || "Public Holiday"}).
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* Progress Bar */}
                        <div className="flex items-center justify-between text-sm mb-2 px-1">
                            <span className="text-fuji-charcoal">Progress  </span>
                            <span className="font-medium text-fuji-blue">{completedCount} / {totalCount} Completed</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div
                                className="bg-fuji-blue h-2.5 rounded-full transition-all duration-500"
                                style={{ width: `${Math.round((completedCount / totalCount) * 100) || 0}%` }}
                            ></div>
                        </div>

                        <div className="bg-white/80 backdrop-blur-md rounded-2xl shadow-lg border border-white/50 divide-y divide-gray-100 overflow-hidden">
                            {Object.entries(standards.reduce((acc, task) => {
                                const areaName = task.cleaningArea?.name || "General Area";
                                if (!acc[areaName]) acc[areaName] = [];
                                acc[areaName].push(task);
                                return acc;
                            }, {} as Record<string, any[]>))
                                .filter(([areaName, areaTasks]) => {
                                    if (currentStatusFilter === 'all') return true;

                                    const tasks = areaTasks as any[];
                                    const areaTotal = tasks.length;
                                    const areaCompleted = tasks.filter(t => taskLogMap.get(t.taskId)?.status === 'Completed').length;

                                    if (currentStatusFilter === 'not-started') return areaCompleted === 0;
                                    if (currentStatusFilter === 'in-progress') return areaCompleted > 0 && areaCompleted < areaTotal;
                                    if (currentStatusFilter === 'done') return areaCompleted === areaTotal;

                                    return true;
                                })
                                .map(([areaName, areaTasks]) => {
                                    // Pre-compute logs to avoid passing Map to client component
                                    const tasksWithLogs = (areaTasks as any[]).map(task => {
                                        const log = taskLogMap.get(task.taskId);
                                        return {
                                            ...task,
                                            computedLogStatus: log?.status || null,
                                            computedCompletedBy: log?.staff?.name || null
                                        };
                                    });

                                    return (
                                        <MobileTaskAccordion
                                            key={areaName}
                                            areaName={areaName}
                                            tasksWithLogs={tasksWithLogs}
                                            isRetroactive={isRetroactive}
                                            dateParam={dateParam}
                                            approvedAreaIdsArray={Array.from(approvedAreaIds)}
                                        />
                                    );
                                })}

                            {standards.length === 0 && (
                                <div className="p-8 text-center text-fuji-grey">
                                    No tasks found for your department.
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </>
        </div>
    );
}

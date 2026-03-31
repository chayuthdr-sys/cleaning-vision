import { auth } from '@/auth';
import { PrismaClient } from '@prisma/client';
import { Check, X, AlertCircle, BarChart3, TrendingUp, Calendar, AlertTriangle, Trophy, Printer } from 'lucide-react';
import Link from 'next/link';
import MonthFilter from './MonthFilter';
import MonthlyClosing from './MonthlyClosing';
import DepartmentRanking from './DepartmentRanking';
import DepartmentFilter from './DepartmentFilter';
import HistoryLineChart from '@/app/mobile/HistoryLineChart';

import { prisma } from '@/app/lib/prisma';

export default async function DashboardContent(props: { searchParams?: Promise<{ month?: string; shift?: string; department?: string }> }) {
    const session = await auth();
    if (!session?.user) return <div>Access Denied</div>;

    // --- DATA FETCHING & SCOPING ---
    const currentUser = await prisma.user.findUnique({
        where: { email: session.user.email! },
        select: { role: true, department: true, shiftId: true }
    });

    if (!currentUser) return <div>User not found</div>;

    const userRole = currentUser.role as string;
    const userDept = currentUser.department;

    const isManager = userRole === 'MANAGER';
    const isQA = userRole === 'QA';
    const isAdmin = userRole === 'ADMIN';
    const isDCC = userRole === 'DCC';
    const isLeader = userRole === 'LEADER';

    // UI/Params
    const searchParamsValues = await props.searchParams;
    const currentMonthStr = new Date().toISOString().slice(0, 7);
    const selectedMonthStr = searchParamsValues?.month || currentMonthStr;
    const paramShiftId = searchParamsValues?.shift;
    const selectedDeptParam = searchParamsValues?.department;

    const [year, month] = selectedMonthStr.split('-').map(Number);
    const startOfSelectedMonth = new Date(year, month - 1, 1);
    const endOfSelectedMonth = new Date(year, month, 0);
    endOfSelectedMonth.setHours(23, 59, 59, 999); // [FIX] Include full last day

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // --- SCOPING LOGIC ---
    // 1. Department Scope
    // Manager/DCC/Staff/Leader = User's Dept (Fixed)
    // QA/Admin = Selected Dept OR All
    const effectiveDept = (isManager || isDCC || isLeader) ? userDept : selectedDeptParam;

    // 2. Removed Shift Scope - Everything is Daily/Full-Day now.

    // 1. Standards
    const allStandards = await prisma.standard.findMany({
        include: {
            cleaningArea: {
                include: {
                    assignedUsers: {
                        select: { id: true, name: true, role: true, shiftId: true } // Fetch minimal user info
                    },
                    workerAssignments: {
                        include: {
                            worker: { select: { name: true } }
                        }
                    }
                }
            }
        }
    });

    // Get unique departments for Filter
    const deptDocs = await prisma.department.findMany({ select: { name: true }, orderBy: { name: 'asc' } });
    let allDepartments = deptDocs.map(d => d.name);
    if (allDepartments.length === 0) {
        allDepartments = Array.from(new Set(allStandards.map(s => s.department)));
    }

    const baseStandards = effectiveDept
        ? allStandards.filter(s => s.department === effectiveDept)
        : allStandards;

    // Apply the same active/manned filter used for rankings so MonthlyClosing is consistent
    const standards = baseStandards;

    // 2. Logs (Scoped)
    const staffLogs = await prisma.staffLog.findMany({
        where: {
            timestamp: { gte: todayStart },
            department: effectiveDept, // Dept is String
        },
        include: { staff: true } // Need user to filter shift if strictly required
    });

    // Filter StaffLogs by Shift in Memory if needed
    // REMOVED: All logs for the day are considered.
    const scopedStaffLogs = staffLogs;

    // 3. Late/Missed Items
    const pendingLateLogs = await prisma.leaderLog.findMany({
        where: {
            status: 'Pending Late',
            isLateSubmission: true,
            department: effectiveDept,
        },
        include: { leader: true }
    });

    // --- GRAPH & CLOSING DATA ---
    const monthlyLeaderLogs = await prisma.leaderLog.findMany({
        where: {
            timestamp: { gte: startOfSelectedMonth, lte: endOfSelectedMonth },
            department: effectiveDept,
        },
        include: { leader: true, permittedBy: true }
    });

    // We need to fetch WIDER logs if we are scoped (to calculate other depts)
    // Always fetch global logs for the month to calculate accurate ranking
    const globalLogsForRanking = await prisma.leaderLog.findMany({
        where: {
            timestamp: { gte: startOfSelectedMonth, lte: endOfSelectedMonth },
        },
        include: { leader: true, permittedBy: true }
    });

    const monthlyStaffLogs = await prisma.staffLog.findMany({
        where: {
            timestamp: { gte: startOfSelectedMonth, lte: endOfSelectedMonth },
            department: effectiveDept
        },
        include: { staff: true }
    });

    // Holidays & Permissions (Dept Scoped)
    const holidays = await prisma.departmentHoliday.findMany({
        where: {
            department: effectiveDept,
            date: { gte: startOfSelectedMonth, lte: endOfSelectedMonth }
        }
    });
    const holidaySet = new Set(holidays.map(h => h.date.toISOString().split('T')[0]));

    const latePermissions = await prisma.lateSubmissionPermission.findMany({
        where: {
            department: effectiveDept,
            date: { gte: startOfSelectedMonth, lte: endOfSelectedMonth }
        },
        include: { approvedBy: true }
    });

    // [NEW] Fetch Assignment Snapshots for the month
    const assignmentSnapshots = await prisma.areaAssignmentSnapshot.findMany({
        where: {
            department: effectiveDept,
            date: { gte: startOfSelectedMonth, lte: endOfSelectedMonth }
        }
    });

    let monthlyApproval = null;
    let monthlyAudit = null;

    if (effectiveDept) {
        monthlyApproval = await prisma.monthlyApproval.findUnique({
            where: {
                monthYear_department: {
                    monthYear: selectedMonthStr,
                    department: effectiveDept
                }
            }
        });

        monthlyAudit = await prisma.monthlyAudit.findFirst({
            where: {
                department: effectiveDept,
                monthYear: selectedMonthStr
            },
            include: {
                manager: { select: { name: true } },
                task: { select: { standardImageUrl: true, id: true, taskId: true } }
            }
        });
    }

    // [New] Fetch Responsible Leaders for this Department
    const deptLeaders = effectiveDept ? await prisma.user.findMany({
        where: {
            department: effectiveDept,
            role: 'LEADER'
        },
        select: { name: true }
    }) : [];

    const daysInMonth = endOfSelectedMonth.getDate();
    const totalCount = standards.length;

    // Graph Data
    const monthGraphData = [];
    for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(year, month - 1, day);
        const dateStr = d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
        const dayStart = new Date(d); dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(d); dayEnd.setHours(23, 59, 59, 999);
        const count = monthlyLeaderLogs.filter(l => l.timestamp >= dayStart && l.timestamp <= dayEnd).length;

        monthGraphData.push({
            date: dateStr,
            completed: count,
            total: totalCount
        });
    }

    // --- RANKING CALCULATION ---
    const departments = Array.from(new Set(allStandards.map(s => s.department)));
    const today = new Date();
    const isCurrentMonth = selectedMonthStr === currentMonthStr;
    const daysPassed = isCurrentMonth ? today.getDate() : daysInMonth;

    // Every department has 1 responsibility window per day (00:00 - 23:59)
    const multiplier = 1;

    const allApprovals = await prisma.monthlyApproval.findMany({
        where: { monthYear: selectedMonthStr }
    });

    const rankings = departments.map(dept => {
        const deptApproval = allApprovals.find(a => a.department === dept);
        if (deptApproval && deptApproval.frozenScore != null) {
            return {
                department: dept,
                score: deptApproval.frozenScore,
                totalTasks: deptApproval.frozenTotalTasks ?? 0,
                completed: deptApproval.frozenCompletedTasks ?? 0,
                frozenIncompleteCount: deptApproval.frozenIncompleteCount
            };
        }

        const deptStandards = allStandards.filter(s => s.department === dept);
        // Ensure we filter global logs by this Dept AND the Shift Scope (already applied to gLogs)
        // [FIX] 1. Exclude Retroactive Submissions (Late Submissions)
        // [FIX] 2. Exclude Holidays and Sundays
        const deptLogs = globalLogsForRanking.filter(l => {
            if (l.department !== dept) return false;
            // Only count STRICTLY on-time completions
            if (l.status !== 'Completed' || l.isLateSubmission) return false;
            
            const logDate = l.timestamp;
            const dateStr = `${logDate.getFullYear()}-${String(logDate.getMonth() + 1).padStart(2, '0')}-${String(logDate.getDate()).padStart(2, '0')}`;
            
            if (logDate.getDay() === 0) return false; // Exclude Sunday
            if (holidaySet.has(dateStr)) return false; // Exclude Holiday
            
            return true;
        });

        // [FIX] Calculate Total Expected based on Frequency
        let totalExpected = 0;
        const countedMonthlyIds = new Set<string>(); // Tracker for Monthly tasks (One-off per month)

        // [NEW] Pre-calculate Week Deadlines (Last Working Day of each week)
        const weekDeadlines = new Map<number, number>();

        // Helper to get week num (Same as valid logic below)
        const getWeekNum = (d: number) => {
            const firstDayOfMonth = new Date(year, month - 1, 1);
            const dayOfWeekOfFirst = firstDayOfMonth.getDay();
            const offsetToFirstMonday = (1 - dayOfWeekOfFirst + 7) % 7;
            const firstMondayDate = 1 + offsetToFirstMonday;

            if (d < firstMondayDate) return 1;
            const daysSinceFirstMonday = d - firstMondayDate;
            return Math.floor(daysSinceFirstMonday / 7) + 1;
        };

        for (let day = 1; day <= daysInMonth; day++) {
            const d = new Date(year, month - 1, day);
            const checkDateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

            // Check if "Working Day" (Not Sunday AND Not Holiday)
            const isSunday = d.getDay() === 0;
            const isHoliday = holidaySet.has(checkDateStr);

            if (!isSunday && !isHoliday) {
                const w = getWeekNum(day);
                weekDeadlines.set(w, day);
            }
        }

        for (let d = 1; d <= daysPassed; d++) {
            const currentDayDate = new Date(year, month - 1, d);
            // Skip if future date (though daysPassed already clamps to today)
            // But simpler to just rely on daysPassed loop limit.

            // Week Day: 1=Mon...7=Sun
            const dayJs = currentDayDate.getDay();
            const currentDayOfWeek = dayJs === 0 ? 7 : dayJs;

            // [FIX] Exclude Sunday
            if (currentDayOfWeek === 7) continue;

            // [FIX] Exclude Holidays
            // Construct YYYY-MM-DD safely (Local loop variables -> String)
            const checkDateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            if (holidaySet.has(checkDateStr)) continue;

            // Calculate Week of Month (Logic synced with StaffDashboard)
            const firstDayOfMonth = new Date(year, month - 1, 1);
            const dayOfWeekOfFirst = firstDayOfMonth.getDay();
            const offsetToFirstMonday = (1 - dayOfWeekOfFirst + 7) % 7;
            const firstMondayDate = 1 + offsetToFirstMonday;
            let currentWeek = 0;
            if (d >= firstMondayDate) {
                const daysSinceFirstMonday = d - firstMondayDate;
                currentWeek = Math.floor(daysSinceFirstMonday / 7) + 1;
            }

            for (const s of deptStandards) {
                if (s.frequency === 'Weekly') {
                    const targetDay = (s as any).frequencyDay || 1;
                    if (currentDayOfWeek === targetDay) {
                        totalExpected += multiplier;
                    }
                } else if (s.frequency === 'Monthly') {
                    // [FIX] Monthly tasks target opens ONLY on the Deadline Day (Last Working Day of the week)
                    const assignedWeek = (s as any).frequencyWeek || 1;
                    const deadlineDay = weekDeadlines.get(assignedWeek);

                    // Count as "Expected" if TODAY is the Deadline Day OR Completion Day
                    const completionLog = deptLogs.find(l => l.taskId === s.taskId && l.timestamp.getDate() === d);
                    // ^ Note: We check if it was COMPLETED on THIS day 'd'.

                    // But wait, if we only check "Completed on THIS day", what if it was completed on Day 2, and we are looping Day 6 (Deadline)?
                    // On Day 2: Added. Counted=True.
                    // On Day 6: Counted=True. Skipped.
                    // Correct.

                    // So we trigger IF:
                    // 1. Current 'd' IS the Deadline Day.
                    // 2. OR Current 'd' IS the Completion Day.

                    const isDeadlineTrigger = deadlineDay && d === deadlineDay;
                    const isCompletionTrigger = !!completionLog; // Since we check getDate() === d inside find, this means today is completion day.

                    if (isDeadlineTrigger || isCompletionTrigger) {
                        if (!countedMonthlyIds.has(s.id)) {
                            totalExpected += multiplier;
                            countedMonthlyIds.add(s.id);
                        }
                    }
                    // Fallback: If month ends BEFORE deadline (e.g. Week 5 assigned, month ends Week 4)
                    else if (d === daysInMonth) {
                        // Only if we haven't counted it yet
                        if (!countedMonthlyIds.has(s.id)) {
                            // Check if we effectively missed the week?
                            // Logic: If currentWeek (of Last Day) is <= assignedWeek, it means deadline "ran out".
                            // Wait, if assigned=5, and today is Week 4 (End of Month).
                            // We never hit Week 5. So currentWeek (4) < assignedWeek (5).
                            // In this case, "Missing" logic in MonthlyClosing shows it.
                            // So here we should also Count it.

                            const currentWeek = getWeekNum(d);
                            // If LastDay is reached, and we passed or are strictly before but time runs out? 
                            // If currentWeek < assignedWeek, we def missed it because month ended.
                            // If currentWeek == assignedWeek, and we didn't match deadlineDay above (maybe deadline was later?), we missed it.
                            if (currentWeek <= assignedWeek) {
                                totalExpected += multiplier;
                                countedMonthlyIds.add(s.id);
                            }
                        }
                    }
                } else {
                    // Daily (or others default to daily)
                    totalExpected += multiplier;
                }
            }
        }

        const totalCompleted = deptLogs.length;

        const score = totalExpected === 0 ? 0 : Math.min(100, (totalCompleted / totalExpected) * 100);

        return {
            department: dept,
            score,
            totalTasks: totalExpected,
            completed: totalCompleted
        };
    })
        .sort((a, b) => b.score - a.score)
        .map((r, i) => ({ ...r, rank: i + 1 }));

    // --- STATS ---
    let totalIncomplete = 0;
    
    // Calculate true missing count using identical day-by-day matching as MonthlyClosing
    let trueMissingCount = 0;
    
    // To support calculating across all departments if Admin has no specific effectiveDept selected
    const deptsToLoop = effectiveDept ? [effectiveDept] : departments;

    for (const dName of deptsToLoop) {
        const dApproval = allApprovals.find(a => a.department === dName);
        if (dApproval && dApproval.frozenIncompleteCount != null) {
            trueMissingCount += dApproval.frozenIncompleteCount;
            continue;
        }

        const dStandards = allStandards.filter(s => s.department === dName);
        const dLogs = globalLogsForRanking.filter(l => l.department === dName); // includes late logic inherently since we just check presence

        // Week Deadlines Calculation for Monthly logic
        const weekDeadlines = new Map<number, number>();
        const getWeekNum = (d: number) => {
            const firstDayOfMonth = new Date(year, month - 1, 1);
            const dayOfWeekOfFirst = firstDayOfMonth.getDay();
            const offsetToFirstMonday = (1 - dayOfWeekOfFirst + 7) % 7;
            const firstMondayDate = 1 + offsetToFirstMonday;

            if (d < firstMondayDate) return 1;
            const daysSinceFirstMonday = d - firstMondayDate;
            return Math.floor(daysSinceFirstMonday / 7) + 1;
        };

        for (let day = 1; day <= daysInMonth; day++) {
            const dateObj = new Date(year, month - 1, day);
            const utcDateStr = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())).toISOString().split('T')[0];
            const isSunday = dateObj.getDay() === 0;
            const isHoliday = holidaySet.has(utcDateStr);
            if (!isSunday && !isHoliday) {
                const w = getWeekNum(day);
                weekDeadlines.set(w, day);
            }
        }

        // Loop through days up to today
        for (let d = 1; d <= daysInMonth; d++) {
            const dateObj = new Date(year, month - 1, d);
            const utcDateStr = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())).toISOString().split('T')[0];

            if (dateObj > today) continue;
            if (holidaySet.has(utcDateStr)) continue;

            const dayStart = new Date(dateObj); dayStart.setHours(0, 0, 0, 0);
            const dayEnd = new Date(dateObj); dayEnd.setHours(23, 59, 59, 999);

            for (const s of dStandards) {
                if (s.frequency === 'Daily' && dateObj.getDay() === 0) continue;

                if (s.frequency === 'Weekly') {
                    const viewingDayJs = dateObj.getDay();
                    const viewingDay = viewingDayJs === 0 ? 7 : viewingDayJs;
                    const standardDay = (s as any).frequencyDay || 1;
                    if (viewingDay !== standardDay) continue;
                }

                if (s.frequency === 'Yearly') {
                    if ((s as any).frequencyMonth !== month) continue;
                }

                if (s.frequency === 'Monthly' || s.frequency === 'Yearly' || s.frequency === 'Bi-Weekly') {
                    const assignedWeeks = s.frequency === 'Bi-Weekly' ? [1, 2] : [(s as any).frequencyWeek || 1];
                    let shouldProcessToday = false;
                    
                    for (const assignedWeek of assignedWeeks) {
                        let weekStart = new Date(year, month - 1, 1);
                        if (assignedWeek > 1) {
                            const prevDeadline = weekDeadlines.get(assignedWeek - 1);
                            if (prevDeadline) weekStart = new Date(year, month - 1, prevDeadline + 1);
                        }
                        let weekEnd = new Date(year, month - 1, daysInMonth);
                        const currentDeadline = weekDeadlines.get(assignedWeek);
                        if (currentDeadline) weekEnd = new Date(year, month - 1, currentDeadline);

                        const isDoneInWindow = dLogs.some((l: any) =>
                            l.taskId === s.taskId &&
                            new Date(l.timestamp) >= weekStart &&
                            new Date(l.timestamp) <= new Date(weekEnd.getFullYear(), weekEnd.getMonth(), weekEnd.getDate(), 23, 59, 59)
                        );

                        const dayLog = dLogs.find((l: any) =>
                            l.taskId === s.taskId &&
                            new Date(l.timestamp) >= dayStart &&
                            new Date(l.timestamp) <= dayEnd
                        );

                        if (!dayLog) {
                            const isLastDayOfMonth = d === daysInMonth;
                            const isDeadlineDay = currentDeadline === d;

                            if (!isDoneInWindow && (isDeadlineDay || isLastDayOfMonth)) {
                                if (isDeadlineDay) {
                                    shouldProcessToday = true;
                                } else if (isLastDayOfMonth) {
                                    const currentWeek = getWeekNum(d);
                                    if (currentWeek < assignedWeek) {
                                        shouldProcessToday = true;
                                    }
                                }
                            }
                        } else {
                            shouldProcessToday = true;
                        }
                    }
                    
                    if (!shouldProcessToday) continue;
                }

                const leaderLog = dLogs.find((l: any) =>
                    l.taskId === s.taskId &&
                    new Date(l.timestamp) >= dayStart &&
                    new Date(l.timestamp) <= dayEnd
                );

                if (!leaderLog) {
                    trueMissingCount++;
                }
            }
        }
    }
    
    totalIncomplete = trueMissingCount;

    const myRankInfo = effectiveDept ? rankings.find(r => r.department === effectiveDept) : null;
    const myRank = myRankInfo ? myRankInfo.rank : '-';

    return (
        <div className="space-y-8 pb-12" style={{ zoom: '0.8' }}>
            <h2 className="text-2xl font-bold text-gray-800">
                แดชบอร์ด <span className="text-gray-400 text-lg font-normal">| {todayStart.toLocaleDateString('th-TH', { dateStyle: 'long' })}</span>
            </h2>

            {/* 1. STATUS CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Card 1: Total Standards */}
                <div className="bg-white/80 backdrop-blur-md p-4 sm:p-6 rounded-2xl shadow-lg border border-white/50 flex flex-col items-center justify-center">
                    <div className="text-sm text-gray-500 mb-1">มาตรฐานทั้งหมด</div>
                    <div className="text-3xl font-bold text-gray-800">{totalCount}</div>
                    <div className="text-xs text-blue-500 mt-2 bg-blue-50 px-2 py-1 rounded-full">{effectiveDept || 'ทุกแผนก'}</div>
                </div>

                {/* Card 2: Total Incomplete */}
                <div className="bg-white/80 backdrop-blur-md p-4 sm:p-6 rounded-2xl shadow-lg border border-white/50 flex flex-col items-center justify-center">
                    <div className="text-sm text-gray-500 mb-1">รายการที่ไม่สำเร็จ (สะสม)</div>
                    <div className={`text-3xl font-bold ${totalIncomplete > 0 ? 'text-red-500' : 'text-green-600'}`}>
                        {totalIncomplete}
                    </div>
                    <div className="text-xs text-gray-400 mt-2">ในเดือน {startOfSelectedMonth.toLocaleDateString('th-TH', { month: 'long' })}</div>
                </div>

                {/* Card 3: Your Rank */}
                <div className="bg-white/80 backdrop-blur-md p-4 sm:p-6 rounded-2xl shadow-lg border border-white/50 flex flex-col items-center justify-center relative overflow-hidden group">
                    <div className="text-sm text-gray-500 mb-1">อันดับของแผนกคุณ</div>
                    <div className="text-3xl font-bold text-indigo-900 flex items-end gap-1">
                        <span className="text-lg text-gray-300 font-normal mb-1">#</span>
                        {myRank}
                    </div>
                    <div className="text-xs text-indigo-500 mt-2 bg-indigo-50 px-2 py-1 rounded-full">จาก {rankings.length} แผนก</div>
                </div>
            </div>

            {/* 2. ROW: Performance Trend + Ranking + Monthly Closing */}
            <div className="flex flex-col gap-6">
                {/* Upper Section */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left: Performance Trend */}
                    <div className="order-2 lg:order-1 lg:col-span-2 bg-white/80 backdrop-blur-md p-2 sm:p-6 rounded-2xl shadow-lg border border-white/50 min-h-[400px]">
                        <HistoryLineChart
                            data={monthGraphData}
                            title={`แนวโน้มประสิทธิภาพ - ${startOfSelectedMonth.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })}`}
                        />
                    </div>

                    {/* Right: Department Ranking */}
                    <div className="order-1 lg:order-2 lg:col-span-1 h-full min-h-[400px]">
                        <DepartmentRanking rankings={rankings} />
                    </div>
                </div>

                {/* Lower Section: Monthly Closing */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-3">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-4 relative z-20">
                            <h3 className="text-xl font-bold text-gray-800">ภาพรวมประจำเดือน</h3>
                            <div className="flex flex-wrap sm:flex-nowrap gap-3 items-center w-full sm:w-auto">
                                {isDCC && effectiveDept && (
                                    <Link
                                        href={`/admin/reports/monthly?month=${selectedMonthStr}&department=${effectiveDept}`}
                                        className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-md group"
                                    >
                                        <Printer className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                        พิมพ์รายงาน (Print)
                                    </Link>
                                )}
                                {(isQA || isAdmin) && (
                                    <div className="w-full sm:w-48">
                                        <DepartmentFilter departments={allDepartments} selectedDept={selectedDeptParam} />
                                    </div>
                                )}

                                <div className="w-48">
                                    <MonthFilter selectedMonthStr={selectedMonthStr} />
                                </div>
                            </div>
                        </div>
                        <div className="h-auto lg:h-[600px] flex flex-col lg:flex-row gap-6">
                            {effectiveDept ? (
                                <MonthlyClosing
                                    userDept={effectiveDept}
                                    monthlyLogs={monthlyLeaderLogs}
                                    staffLogs={monthlyStaffLogs}
                                    standards={standards}
                                    startOfMonth={startOfSelectedMonth}
                                    endOfMonth={endOfSelectedMonth}
                                    selectedMonthStr={selectedMonthStr}
                                    holidays={holidaySet}
                                    latePermissions={latePermissions}
                                    monthlyApproval={monthlyApproval}
                                    monthlyAudit={monthlyAudit}
                                    isReadOnly={isDCC || isLeader} // Read Only for DCC, Leader
                                    canPerformAudit={isManager} // Only Manager can perform audit
                                    deptLeaders={deptLeaders} // [NEW] Pass Responsible Leaders
                                    assignmentSnapshots={assignmentSnapshots} // [NEW] Pass Assignment Snapshots for history
                                    frozenTotalTasks={myRankInfo ? myRankInfo.totalTasks : 0}
                                    frozenCompletedTasks={myRankInfo ? myRankInfo.completed : 0}
                                    frozenIncompleteCount={totalIncomplete}
                                    frozenScore={myRankInfo ? myRankInfo.score : 0}
                                />
                            ) : (
                                <div className="bg-gray-50 border border-gray-200 rounded-2xl flex items-center justify-center h-full text-gray-400">
                                    กรุณาเลือกแผนกเพื่อดูข้อมูลการปิดยอด (Please select a department)
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Check, AlertTriangle, ChevronDown, ChevronRight, Unlock, Lock, Camera, Trophy, X, CameraOff, Loader2, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { submitMonthApproval } from './actions';

interface MonthlyClosingProps {
    userDept: string;
    monthlyLogs: any[];
    staffLogs: any[]; // Need staff logs to differentiate fault
    standards: any[];
    startOfMonth: Date;
    endOfMonth: Date;
    selectedMonthStr: string;
    holidays: Set<string>; // ISO Date strings "YYYY-MM-DD"
    latePermissions: any[];
    monthlyApproval: any;
    monthlyAudit?: any;
    isReadOnly?: boolean; // Added Prop
    canPerformAudit?: boolean; // New Prop
    deptLeaders?: { name: string | null }[]; // [NEW]
    assignmentSnapshots?: any[]; // [NEW] History snapshots
    frozenTotalTasks?: number;
    frozenCompletedTasks?: number;
    frozenIncompleteCount?: number;
    frozenScore?: number;
}

export default function MonthlyClosing({
    userDept,
    monthlyLogs,
    staffLogs,
    standards,
    startOfMonth,
    endOfMonth,
    selectedMonthStr,
    holidays,
    latePermissions,
    monthlyApproval,
    monthlyAudit,
    isReadOnly = false, // Default to false
    canPerformAudit = false, // Default to false
    deptLeaders = [], // [NEW] Default empty
    assignmentSnapshots = [], // [NEW] Default empty
    frozenTotalTasks = 0,
    frozenCompletedTasks = 0,
    frozenIncompleteCount = 0,
    frozenScore = 0
}: MonthlyClosingProps) {
    const [loadingKeys, setLoadingKeys] = useState<Set<string>>(new Set());
    const [activeFilter, setActiveFilter] = useState<'failed' | 'audited' | null>(null);
    const [viewingAreaDetails, setViewingAreaDetails] = useState<{ dateStr: string, areaId: string, areaData: any } | null>(null);
    const router = useRouter();


    // --- Modal State ---
    const [approvalTarget, setApprovalTarget] = useState<{ dateStr: string, areaId: string } | null>(null);
    const [reasonInput, setReasonInput] = useState("");
    const [viewingEvidence, setViewingEvidence] = useState<{
        photoUrl: string;
        standardImageUrl?: string;
        locationName: string;
        timestamp: Date;
        submittedBy: string;
    } | null>(null);

    const handleApprove = (dateStr: string, areaId: string) => {
        if (isReadOnly) return; // Prevent action locally
        setApprovalTarget({ dateStr, areaId });
        setReasonInput("");
    };

    const confirmApprove = async () => {
        if (!approvalTarget || !reasonInput.trim()) return;
        const { dateStr, areaId } = approvalTarget;
        const key = `${dateStr}-${areaId}`;

        setLoadingKeys(prev => new Set(prev).add(key));
        setApprovalTarget(null);

        try {
            const res = await fetch('/api/admin/grant-permission', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userDept,
                    dateStr,
                    areaId,
                    reason: reasonInput
                })
            });

            const result = await res.json();

            if (!res.ok || !result.success) {
                alert(result.error || "Failed to grant permission");

                // Rollback loading state on error
                setLoadingKeys(prev => {
                    const next = new Set(prev);
                    next.delete(key);
                    return next;
                });
            } else {
                // Success
                router.refresh();
                // Note: We don't remove the key immediately because refresh might take a moment. 
                // It will clear when the component re-renders from server or we can clear it in useEffect if needed.
                // But simplest is to just let it 'spin' until the item disappears from the list (revalidation).
            }
        } catch (e) {
            console.error(e);
            alert("Network error occurred");
            setLoadingKeys(prev => {
                const next = new Set(prev);
                next.delete(key);
                return next;
            });
        }
    };

    // --- Process Data ---
    const today = new Date();
    const missingDataByDate: Record<string, Record<string, any>> = {};

    const daysInMonth = endOfMonth.getDate();
    let totalMissingCount = 0;

    // [NEW] Pre-calculate Week Deadlines (Last Working Day of each week)
    // Map<WeekNum, DayOfMonth>
    const weekDeadlines = new Map<number, number>();

    // Helper to get week num
    const getWeekNum = (d: number) => {
        const firstDayOfMonth = new Date(startOfMonth.getFullYear(), startOfMonth.getMonth(), 1);
        const dayOfWeekOfFirst = firstDayOfMonth.getDay();
        const offsetToFirstMonday = (1 - dayOfWeekOfFirst + 7) % 7;
        const firstMondayDate = 1 + offsetToFirstMonday;

        if (d < firstMondayDate) return 1;
        const daysSinceFirstMonday = d - firstMondayDate;
        return Math.floor(daysSinceFirstMonday / 7) + 1;
    };

    for (let day = 1; day <= daysInMonth; day++) {
        const dateObj = new Date(startOfMonth.getFullYear(), startOfMonth.getMonth(), day);
        const utcDateStr = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())).toISOString().split('T')[0];

        // Check if "Working Day" (Not Sunday AND Not Holiday)
        const isSunday = dateObj.getDay() === 0;
        const isHoliday = holidays.has(utcDateStr);

        if (!isSunday && !isHoliday) {
            const w = getWeekNum(day);
            // Since we iterate forward, this will constantly overwrite with the "latest" working day found so far for this week.
            weekDeadlines.set(w, day);
        }
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const dateObj = new Date(startOfMonth.getFullYear(), startOfMonth.getMonth(), d);
        const utcDateStr = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())).toISOString().split('T')[0];

        // Skip future
        if (dateObj > today) continue;
        // Skip Holidays
        if (holidays.has(utcDateStr)) continue;

        // [NEW] Ensure key exists so the date appears even if all done
        if (!missingDataByDate[utcDateStr]) missingDataByDate[utcDateStr] = {};

        const dayStart = new Date(dateObj); dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(dateObj); dayEnd.setHours(23, 59, 59, 999);
        const year = dateObj.getFullYear();
        const month = dateObj.getMonth() + 1; // 1-indexed for 'monthly' matching

        for (const s of standards) {
            // [NEW] Skip Sundays for Daily Tasks
            if (s.frequency === 'Daily' && dateObj.getDay() === 0) continue;

            // [NEW] Week Day Filtering Logic
            if (s.frequency === 'Weekly') {
                const viewingDayJs = dateObj.getDay();
                const viewingDay = viewingDayJs === 0 ? 7 : viewingDayJs; // 1=Mon...7=Sun
                const standardDay = (s as any).frequencyDay || 1; // Default to Mon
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

                    const isDoneInWindow = monthlyLogs.some((l: any) =>
                        l.taskId === s.taskId &&
                        new Date(l.timestamp) >= weekStart &&
                        new Date(l.timestamp) <= new Date(weekEnd.getFullYear(), weekEnd.getMonth(), weekEnd.getDate(), 23, 59, 59)
                    );

                    const dayLog = monthlyLogs.find((l: any) =>
                        l.taskId === s.taskId &&
                        new Date(l.timestamp) >= dayStart &&
                        new Date(l.timestamp) <= dayEnd
                    );

                    if (dayLog) {
                        shouldProcessToday = true;
                    } else {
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
                    }
                }

                if (!shouldProcessToday) continue;
            }

            const leaderLog = monthlyLogs.find((l: any) =>
                l.taskId === s.taskId &&
                new Date(l.timestamp) >= dayStart &&
                new Date(l.timestamp) <= dayEnd
            );

            const isCompleted = !!leaderLog;
            const isLateCompleted = leaderLog?.isLateSubmission;

            // [CHANGED] We now allow ALL items (even OnTime) to be listed, so the user can verify details.
            // Logic:
            // - Missing (Red)
            // - Late Completed (Green + Late Badge)
            // - OnTime Completed (Green + Normal Badge)

            const hasStaffLog = staffLogs.some((l: any) =>
                l.taskId === s.taskId &&
                new Date(l.timestamp) >= dayStart &&
                new Date(l.timestamp) <= dayEnd
            );

            // Determine Status
            let fault = 'OnTime';
            if (!isCompleted) {
                fault = 'Missing';
            } else if (isLateCompleted) {
                fault = 'Resolved'; // Approved Late
            }

            const areaId = s.cleaningAreaId || 'Unassigned';
            const areaName = s.cleaningArea?.name || 'General Area';

            // [NEW] Find Responsible Leaders from Snapshot or Fallback
            const snapshot = assignmentSnapshots.find((snap: any) =>
                snap.areaId === areaId &&
                new Date(snap.date).toISOString().split('T')[0] === utcDateStr
            );

            let responsibleLeaders = '';
            if (snapshot && snapshot.leaderName) {
                responsibleLeaders = snapshot.leaderName;
            } else {
                const isPast = new Date(utcDateStr) < new Date(new Date().toISOString().split('T')[0]);
                if (isPast) {
                    // [STABILIZE] If past and no snapshot, don't fall back to today's dynamic users
                    responsibleLeaders = '-';
                } else {
                    // Current/Future: Fallback to current assigned Leaders
                    const assignedUsers = (s as any).cleaningArea?.assignedUsers || [];
                    responsibleLeaders = assignedUsers.filter((u: any) => u.role === 'LEADER').map((u: any) => u.name).join(', ');
                }
            }

            // [NEW] Check Permission Granter or Log Approver
            let approverName = null;
            const permission = latePermissions.find(p =>
                p.cleaningAreaId === areaId &&
                new Date(p.date).toISOString().split('T')[0] === utcDateStr
            );

            if (isCompleted && leaderLog?.leader) {
                // If completed (Late or OnTime), show who signed it off
                approverName = leaderLog.leader.name || 'Unknown';
            } else {
                approverName = permission?.approvedBy?.name;
            }

            if (!missingDataByDate[utcDateStr]) missingDataByDate[utcDateStr] = {};
            if (!missingDataByDate[utcDateStr][areaId]) missingDataByDate[utcDateStr][areaId] = {
                name: areaName,
                items: [],
                isLateApproved: !!permission,
                approverName: permission?.approvedBy?.name, // For the header badge
                managerReason: permission?.reason
            };

            missingDataByDate[utcDateStr][areaId].items.push({
                ...s,
                fault,
                isCompleted,
                isLateCompleted,
                itemApprover: approverName,
                responsibleNames: responsibleLeaders,
                isToday: dateObj.toDateString() === new Date().toDateString(), // [NEW] Flag for UI
                lateReason: leaderLog?.lateReason // Leader's reason for late submission
            });

            // Only count as "Missing" if NOT completed
            if (!isCompleted) {
                totalMissingCount++;
            }
        }
    }

    const hasMissing = totalMissingCount > 0;
    const isClosed = monthlyApproval?.status === 'Approved';
    const hasAudit = !!monthlyAudit;
    const totalCompletedLogs = monthlyLogs.length;

    return (
        <>
            <div className="w-full lg:w-[400px] lg:shrink-0 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl shadow-xl border border-indigo-100 p-4 h-auto lg:h-full flex flex-col lg:overflow-hidden">

                {/* --- 31-Day Overview Grid --- */}
                <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 shadow-sm">
                    <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                        <Calendar className="w-4 h-4" /> ภาพรวมประจำเดือน
                    </h4>
                    <div className="grid grid-cols-7 sm:grid-cols-7 gap-2">
                        {['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map((day, i) => (
                            <div key={i} className="text-center text-xs text-gray-400 font-medium py-1">
                                {day}
                            </div>
                        ))}
                        {(() => {
                            // Calculate emptiness for start of month to align days
                            const startDay = startOfMonth.getDay(); // 0=Sun
                            // Adjust for Mon-start if needed, but let's assume Sun-start for standard calendar or adjust mapping above
                            // The header above is Vi (Sun) -> Sat. So startDay 0 is correct.
                            const emptySlots = Array(startDay).fill(null);

                            // Generate all days
                            const allDays = [];
                            for (let d = 1; d <= daysInMonth; d++) {
                                const dateObj = new Date(startOfMonth.getFullYear(), startOfMonth.getMonth(), d);
                                const utcDateStr = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())).toISOString().split('T')[0];
                                const isFuture = dateObj > today;
                                const isHoliday = holidays.has(utcDateStr);
                                const data = missingDataByDate[utcDateStr];

                                // Determind Status
                                let status = 'future';
                                if (isHoliday) status = 'holiday';
                                else if (isFuture) status = 'future';
                                else if (data) {
                                    const allItems = Object.values(data).flatMap((a: any) => a.items);
                                    const incompleteCount = allItems.filter((i: any) => !i.isCompleted).length;
                                    const lateDoneCount = allItems.filter((i: any) => i.isLateCompleted).length;

                                    if (incompleteCount > 0) status = 'missing';
                                    else if (lateDoneCount > 0) status = 'late';
                                    else if (allItems.length > 0) status = 'complete';
                                    else status = 'holiday'; // No items usually means holiday logic caught it, or no scheduled tasks
                                }

                                allDays.push({ d, dateStr: utcDateStr, status, count: data ? Object.values(data).flatMap((a: any) => a.items).filter((i: any) => !i.isCompleted).length : 0 });
                            }

                            return [...emptySlots, ...allDays].map((day, idx) => {
                                if (!day) return <div key={`empty-${idx}`} />;

                                let bgClass = 'bg-gray-50 text-gray-300 border-gray-100'; // Future
                                if (day.status === 'holiday') bgClass = 'bg-gray-100 text-gray-400 border-gray-200 stripe-pattern';
                                if (day.status === 'missing') bgClass = 'bg-red-100 text-red-700 border-red-200 font-bold ring-1 ring-red-100 hover:ring-red-300 cursor-pointer';
                                if (day.status === 'late') bgClass = 'bg-green-100 text-green-700 border-green-200 font-bold hover:bg-green-200 cursor-pointer';
                                if (day.status === 'complete') bgClass = 'bg-green-50 text-green-600 border-green-200 hover:bg-green-100 cursor-pointer';

                                return (
                                    <button
                                        key={day.d}
                                        disabled={day.status === 'future' || day.status === 'holiday'}
                                        onClick={() => {
                                            if (day.status !== 'future' && day.status !== 'holiday') {
                                                const el = document.getElementById(`date-${day.dateStr}`);
                                                if (el) {
                                                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                                }
                                            }
                                        }}
                                        className={`h-10 md:h-12 rounded-lg border flex flex-col items-center justify-center transition-all relative ${bgClass}`}
                                    >
                                        <span className="text-xs">{day.d}</span>
                                        {day.status === 'missing' && (
                                            <span className="text-[10px] bg-red-600 text-white px-1.5 rounded-full absolute -top-1 -right-1 shadow-sm">
                                                {day.count}
                                            </span>
                                        )}
                                        {day.status === 'late' && <Unlock className="w-3 h-3 absolute bottom-1 right-1 opacity-50" />}
                                        {day.status === 'complete' && <Check className="w-3 h-3 absolute bottom-1 right-1 opacity-50" />}
                                    </button>
                                );
                            });
                        })()}
                    </div>
                    <div className="flex flex-wrap gap-4 mt-3 text-[10px] text-gray-500 justify-end">
                        <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-50 border border-green-200 rounded"></div> ครบถ้วน</div>
                        <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-100 border border-green-200 rounded"></div> ส่งช้า (สำเร็จ)</div>
                        <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-100 border border-red-200 rounded"></div> ขาด/ตกหล่น</div>
                    </div>
                </div>

            </div> {/* End of Top Section Div (Left Panel) wrapper */}

            {/* --- Task Summary Card --- */}
            {/*
                <div className="flex gap-4 overflow-x-auto pb-2 mb-4">
                    <div className="flex-1 bg-white p-3 rounded-xl border border-red-100 shadow-sm flex items-center justify-between min-w-[150px]">
                        <div>
                            <p className="text-xs text-red-500 font-medium">งานขาดส่งทั้งหมด</p>
                            <p className="text-2xl font-bold text-red-700">{totalMissingCount}</p>
                        </div>
                        <AlertTriangle className="w-8 h-8 text-red-100" />
                    </div>
                </div>
                */}

            <div className="bg-white/80 backdrop-blur rounded-xl shadow-sm flex-1 flex flex-col min-h-[500px] lg:min-h-0 overflow-hidden">
                {/* ... (Status Cards and Accordion) ... */}
                {isClosed ? (
                    <div className="text-green-600 flex flex-col items-center py-10 justify-center h-full">
                        <Check className="w-16 h-16 mb-2" />
                        <span className="text-xl font-bold">ปิดยอดเรียบร้อย</span>
                        <p className="text-sm mt-2 text-gray-500">โดย Admin/Manager</p>
                    </div>
                ) : (
                    <>
                        <div className="p-4 bg-white/50 border-b border-gray-100 grid grid-cols-2 gap-4 shrink-0">
                            {/* Missing Stats Button */}
                            <button
                                onClick={() => setActiveFilter(activeFilter === 'failed' ? null : 'failed')}
                                className={`flex flex-col items-center p-3 rounded-xl border transition-all duration-200 transform active:scale-95
                                    ${activeFilter === 'failed'
                                        ? 'bg-red-100 border-red-300 ring-4 ring-red-50 shadow-inner'
                                        : 'bg-white border-zinc-200 shadow-[4px_4px_8px_rgba(0,0,0,0.08),-4px_-4px_8px_rgba(255,255,255,0.9)] hover:shadow-[2px_2px_4px_rgba(0,0,0,0.06),-2px_-2px_4px_rgba(255,255,255,0.8)] text-zinc-600'
                                    } ${hasMissing && activeFilter !== 'failed' ? 'text-red-500 border-red-100' : ''}`}
                            >
                                <div className={`p-2 rounded-full mb-1 ${activeFilter === 'failed' ? 'bg-red-200 text-red-700' : 'bg-red-50 text-red-500'}`}>
                                    {hasMissing ? <AlertTriangle className="w-6 h-6" /> : <Check className="w-6 h-6" />}
                                </div>
                                <span className="font-bold text-sm">{hasMissing ? 'ไม่ผ่านเกณฑ์' : 'เกณฑ์ครบ'}</span>
                                {hasMissing && <span className="text-xs mt-0.5">ขาด {totalMissingCount} รายการ</span>}
                            </button>

                            {/* Audit Stats Button */}
                            <button
                                onClick={() => setActiveFilter(activeFilter === 'audited' ? null : 'audited')}
                                className={`flex flex-col items-center p-3 rounded-xl border transition-all duration-200 transform active:scale-95
                                    ${activeFilter === 'audited'
                                        ? 'bg-emerald-100 border-emerald-300 ring-4 ring-emerald-50 shadow-inner'
                                        : 'bg-white border-zinc-200 shadow-[4px_4px_8px_rgba(0,0,0,0.08),-4px_-4px_8px_rgba(255,255,255,0.9)] hover:shadow-[2px_2px_4px_rgba(0,0,0,0.06),-2px_-2px_4px_rgba(255,255,255,0.8)] text-zinc-600'
                                    } ${hasAudit && activeFilter !== 'audited' ? 'text-emerald-500 border-emerald-100' : ''}`}
                            >
                                <div className={`p-2 rounded-full mb-1 ${activeFilter === 'audited' ? 'bg-emerald-200 text-emerald-700' : 'bg-emerald-50 text-emerald-500'}`}>
                                    {hasAudit ? <Check className="w-6 h-6" /> : <CameraOff className="w-6 h-6" />}
                                </div>
                                <span className="font-bold text-sm">{hasAudit ? 'Audit แล้ว' : 'ยังไม่ Audit'}</span>
                                <span className="text-xs mt-0.5">จำนวน {totalCompletedLogs} รายการ</span>
                            </button>
                        </div>

                        {/* Grid View List (Replaces Accordion) */}
                        <div className="flex-1 overflow-y-auto p-2 space-y-8">
                            {Object.entries(missingDataByDate).sort().reverse().map(([dateStr, areas]) => {
                                // Filter areas based on activeFilter
                                let filteredAreas = Object.entries(areas);
                                if (activeFilter === 'failed') {
                                    filteredAreas = filteredAreas.filter(([, data]) =>
                                        data.items.some((i: any) => !i.isCompleted)
                                    );
                                } else if (activeFilter === 'audited') {
                                    // Assuming "audited" means all items in area are completed OR there is a leader log
                                    filteredAreas = filteredAreas.filter(([, data]) =>
                                        data.items.every((i: any) => i.isCompleted)
                                    );
                                }

                                if (filteredAreas.length === 0) return null;

                                return (
                                    <div key={dateStr} id={`date-${dateStr}`} className="scroll-mt-4">
                                        {/* Date Header */}
                                        <div className="flex items-center gap-2 mb-3 px-2">
                                            <div className="h-px flex-1 bg-gray-200"></div>
                                            <h3 className="text-sm font-bold text-gray-500 bg-gray-100 px-3 py-1 rounded-full uppercase tracking-wider">
                                                {new Date(dateStr).toLocaleDateString('th-TH', { dateStyle: 'long' })}
                                            </h3>
                                            <div className="h-px flex-1 bg-gray-200"></div>
                                        </div>

                                        {/* Horizontal Scrollable Row of Area Cards */}
                                        <div className="flex overflow-x-auto gap-4 pb-4 pt-1 px-4 thin-scrollbar scroll-smooth">
                                            {filteredAreas.map(([areaId, areaData]) => {
                                                const areaKey = `${dateStr}-${areaId}`;
                                                const hasMissingItems = areaData.items.some((i: any) => !i.isCompleted);

                                                return (
                                                    <div
                                                        key={areaKey}
                                                        onClick={() => setViewingAreaDetails({ dateStr, areaId, areaData })}
                                                        className={`bg-white rounded-2xl border cursor-pointer hover:ring-2 hover:ring-indigo-300 transition-all ${hasMissingItems ? 'border-red-100 shadow-red-50' : 'border-green-100 shadow-green-50'} shadow-lg overflow-hidden flex flex-col min-w-[280px] md:min-w-[400px] flex-shrink-0`}
                                                    >
                                                        {/* Card Header (Area Name + Approval Action) */}
                                                        <div className={`p-4 flex items-center justify-between ${hasMissingItems ? 'bg-red-50/50' : 'bg-green-50/50'}`}>
                                                            <div className="flex items-center gap-2 min-w-0">
                                                                <div className={`p-1.5 rounded-lg ${hasMissingItems ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                                                                    {hasMissingItems ? <AlertCircle className="w-5 h-5 flex-shrink-0" /> : <Trophy className="w-5 h-5 flex-shrink-0" />}
                                                                </div>
                                                                <span className="font-bold text-gray-900" title={areaData.name}>{areaData.name}</span>
                                                            </div>

                                                            {/* Approval/Status Badge */}
                                                            {areaData.isLateApproved ? (
                                                                <div className="flex flex-col items-end">
                                                                    <span className="text-green-700 text-[10px] font-bold flex items-center gap-1 border border-green-200 bg-white px-2 py-1 rounded-lg">
                                                                        <Unlock className="w-3 h-3" /> เปิดแล้ว
                                                                    </span>
                                                                    {areaData.approverName && (
                                                                        <span className="text-[9px] text-gray-400 mt-0.5">โดย {areaData.approverName}</span>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                !isReadOnly && hasMissingItems && dateStr !== new Date().toISOString().split('T')[0] && (
                                                                    <button
                                                                                onClick={() => handleApprove(dateStr, areaId)}
                                                                        disabled={loadingKeys.has(areaKey)}
                                                                        className={`text-[10px] px-3 py-1.5 rounded-xl font-bold transition-all shadow-sm flex items-center gap-1.5
                                                                                    ${loadingKeys.has(areaKey)
                                                                                ? 'bg-gray-100 text-gray-400'
                                                                                : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95'}`}
                                                                    >
                                                                        {loadingKeys.has(areaKey) ? <Loader2 className="w-3 h-3 animate-spin" /> : <Unlock className="w-3.5 h-3.5" />}
                                                                        อนุมัติย้อนหลัง
                                                                    </button>
                                                                )
                                                            )}
                                                        </div>

                                                        {/* Items List (Show only 3 sorted by Incomplete first then sequence) */}
                                                        <div className="p-2 space-y-1 bg-white flex-1">
                                                            {areaData.items
                                                                .sort((a: any, b: any) => {
                                                                    // Sort Incomplete (!isCompleted) first
                                                                    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
                                                                    // Then sort by sequenceNumber
                                                                    return (a.sequenceNumber || 0) - (b.sequenceNumber || 0);
                                                                })
                                                                .slice(0, 3)
                                                                .map((item: any) => {
                                                                    const matchedLog = monthlyLogs.find((l: any) =>
                                                                        l.taskId === item.taskId &&
                                                                        new Date(l.timestamp).toDateString() === new Date(dateStr).toDateString()
                                                                    );

                                                                    return (
                                                                        <div key={item.id} className="group p-2 rounded-xl hover:bg-gray-50/80 transition-all flex items-center justify-between gap-2 border border-transparent hover:border-gray-100">
                                                                            <div className="min-w-0">
                                                                                <span className={`text-xs font-medium block truncate ${item.isCompleted ? 'text-gray-600' : 'text-red-600 font-bold'}`}>
                                                                                    {item.locationName}
                                                                                </span>
                                                                                <span className="text-[9px] text-gray-400 block mt-0.5">
                                                                                    Leader: {item.itemApprover || item.responsibleNames || '-'}
                                                                                </span>
                                                                            </div>

                                                                            {/* Simple Status/Photo */}
                                                                            <div className="flex items-center gap-1.5 flex-shrink-0">
                                                                                {item.isCompleted ? (
                                                                                    <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-green-50 text-green-600 text-[9px] font-bold border border-green-100">
                                                                                        <Check className="w-3 h-3" />
                                                                                        {item.isLateCompleted ? 'ช้า' : 'OK'}
                                                                                    </div>
                                                                                ) : (
                                                                                    <div className="px-1.5 py-0.5 rounded bg-red-50 text-red-600 text-[9px] font-bold border border-red-100 flex items-center gap-1">
                                                                                        <X className="w-3 h-3" /> ขาด
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}

                                                            {areaData.items.length > 3 && (
                                                                <div className="text-center py-2 text-[10px] text-gray-400 font-bold border-t border-gray-50 flex items-center justify-center gap-1">
                                                                    ดูอีก {areaData.items.length - 3} รายการ...
                                                                </div>
                                                            )}
                                                        </div>

                                                        {areaData.managerReason && (
                                                            <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 italic text-[10px] text-gray-500">
                                                                เหตุผล: "{areaData.managerReason}"
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Audit & Approval Section */}
                        {canPerformAudit && (
                            <div className="mt-4 w-full space-y-3">
                                {/* 1. Audit Section (Always visible as optional) */}
                                {(() => {
                                    let auditStatus = 'none'; // none, success, warning
                                    if (hasAudit) {
                                        if (hasMissing) auditStatus = 'warning';
                                        else auditStatus = 'success';
                                    }

                                    return (
                                        <div className={`p-4 border rounded-xl flex items-center justify-between ${auditStatus === 'success' ? 'bg-green-50 border-green-200' :
                                            auditStatus === 'warning' ? 'bg-orange-50 border-orange-200' :
                                                'bg-gray-50 border-gray-200'
                                            }`}>
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-full ${auditStatus === 'success' ? 'bg-green-100' :
                                                    auditStatus === 'warning' ? 'bg-orange-100' :
                                                        'bg-gray-200'
                                                    }`}>
                                                    {auditStatus === 'success' && <Check className="w-5 h-5 text-green-600" />}
                                                    {auditStatus === 'warning' && <AlertTriangle className="w-5 h-5 text-orange-600" />}
                                                    {auditStatus === 'none' && <Camera className="w-5 h-5 text-gray-500" />}
                                                </div>
                                                <div>
                                                    <h4 className={`font-bold ${auditStatus === 'success' ? 'text-green-900' :
                                                        auditStatus === 'warning' ? 'text-orange-900' :
                                                            'text-gray-700'
                                                        }`}>
                                                        {auditStatus === 'success' ? 'Monthly Audit เรียบร้อย' :
                                                            auditStatus === 'warning' ? 'Monthly Audit (ติดรายการขาด)' :
                                                                'Monthly Audit (Optional)'}
                                                    </h4>
                                                    <p className="text-xs text-gray-500">
                                                        {auditStatus === 'success' ? 'ตรวจสอบความเรียบร้อยประจำเดือนแล้ว' :
                                                            auditStatus === 'warning' ? 'มีการบันทึก Audit แล้ว แต่ยังมีรายการตกหล่น' :
                                                                'บันทึกรูปภาพการตรวจสอบ (ไม่บังคับ)'}
                                                    </p>
                                                </div>
                                            </div>

                                            {hasAudit ? (
                                                <button
                                                    onClick={() => {
                                                        const stdImage = monthlyAudit.task?.standardImageUrl;
                                                        const mgrName = monthlyAudit.manager?.name || 'Manager';

                                                        setViewingEvidence({
                                                            photoUrl: monthlyAudit.photoUrl,
                                                            standardImageUrl: stdImage,
                                                            locationName: 'Monthly Audit Check',
                                                            timestamp: monthlyAudit.createdAt || new Date(),
                                                            submittedBy: mgrName
                                                        });
                                                    }}
                                                    className={`px-3 py-1.5 border text-xs font-bold rounded-lg shadow-sm flex items-center gap-2 ${auditStatus === 'warning'
                                                        ? 'bg-white border-orange-200 text-orange-700 hover:bg-orange-50'
                                                        : 'bg-white border-green-200 text-green-700 hover:bg-green-100'
                                                        }`}
                                                >
                                                    <Camera className="w-4 h-4" />
                                                    ดูรูปภาพ
                                                </button>
                                            ) : (
                                                /* Only allow New Audit if NO Missing Items */
                                                !isReadOnly && canPerformAudit && !hasMissing && (
                                                    <Link
                                                        href="/admin/audit"
                                                        className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-xs font-bold rounded-lg hover:bg-gray-100 shadow-sm flex items-center gap-2"
                                                    >
                                                        <Camera className="w-4 h-4" />
                                                        ส่งรูป Audit
                                                    </Link>
                                                )
                                            )}
                                        </div>
                                    );
                                })()}
                            </div>
                        )}

                        {/* 2. Approval Section (Visible if no missing items) */}
                        {!hasMissing && !isReadOnly && !monthlyApproval ? (
                            <form action={submitMonthApproval} className="w-full">
                                <input type="hidden" name="month" value={selectedMonthStr} />
                                <input type="hidden" name="frozenTotalTasks" value={frozenTotalTasks} />
                                <input type="hidden" name="frozenCompletedTasks" value={frozenCompletedTasks} />
                                <input type="hidden" name="frozenIncompleteCount" value={frozenIncompleteCount} />
                                <input type="hidden" name="frozenScore" value={frozenScore} />
                                <button className="w-full bg-indigo-600 text-white font-bold py-3 px-4 rounded-xl hover:bg-indigo-700 shadow-lg transition transform hover:scale-105 flex items-center justify-center gap-2">
                                    <Check className="w-5 h-5" />
                                    ยืนยันปิดยอดเดือน (Approve Closing)
                                </button>
                            </form>
                        ) : (
                            hasMissing && (
                                <div className="mt-2 mx-2 p-3 bg-red-50 border border-red-200 rounded-xl text-center text-sm text-red-800 shadow-sm">
                                    <strong className="block mb-1">⚠️ ยังไม่สามารถปิดยอดได้</strong>
                                    <p>กรุณาเคลียร์รายการที่ <b>"ขาด/ตกหล่น"</b> ให้ครบก่อน</p>
                                </div>
                            )
                        )}
                    </>
                )}
            </div>


            {/* --- Full-Screen Area Details Modal --- */}
            {viewingAreaDetails && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center p-0 md:p-8 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
                    <div className="bg-white w-full h-full md:h-auto md:max-h-[90vh] md:max-w-4xl md:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95">
                        {/* Header */}
                        <div className={`p-6 border-b flex items-center justify-between shrink-0 ${viewingAreaDetails.areaData.items.some((i: any) => !i.isCompleted) ? 'bg-red-50 border-red-100' : 'bg-emerald-50 border-emerald-100'}`}>
                            <div className="flex items-center gap-4">
                                <div className={`p-3 rounded-2xl ${viewingAreaDetails.areaData.items.some((i: any) => !i.isCompleted) ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'}`}>
                                    {viewingAreaDetails.areaData.items.some((i: any) => !i.isCompleted) ? <AlertCircle size={28} /> : <Trophy size={28} />}
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-xl md:text-2xl font-black text-gray-900 leading-tight">
                                        {viewingAreaDetails.areaData.name}
                                    </h2>
                                    <div className="text-sm text-gray-500 font-medium">
                                        {new Date(viewingAreaDetails.dateStr).toLocaleDateString('th-TH', { dateStyle: 'full' })}
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => setViewingAreaDetails(null)}
                                className="p-2 hover:bg-black/5 rounded-full transition-colors"
                            >
                                <X className="w-8 h-8 text-gray-400" />
                            </button>
                        </div>

                        {/* List */}
                        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-4 bg-zinc-50/50">
                            {viewingAreaDetails.areaData.items
                                .sort((a: any, b: any) => {
                                    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
                                    return (a.sequenceNumber || 0) - (b.sequenceNumber || 0);
                                })
                                .map((item: any) => {
                                    const matchedLog = monthlyLogs.find((l: any) =>
                                        l.taskId === item.taskId &&
                                        new Date(l.timestamp).toDateString() === new Date(viewingAreaDetails.dateStr).toDateString()
                                    );

                                    return (
                                        <div key={item.id} className="bg-white p-4 md:p-6 rounded-2xl border border-zinc-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className={`text-base md:text-lg font-bold leading-tight ${item.isCompleted ? 'text-gray-900' : 'text-red-600'}`}>
                                                        {item.locationName}
                                                    </span>
                                                    {item.isCompleted && (
                                                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                                                    )}
                                                </div>
                                                <div className="flex flex-wrap gap-2 md:gap-4 items-center text-xs text-gray-500 font-medium">
                                                    <div className="flex items-center gap-1">
                                                        <span className="text-zinc-400">ผู้รับผิดชอบ:</span>
                                                        <span className="text-zinc-900 font-bold">{item.itemApprover || item.responsibleNames || '-'}</span>
                                                    </div>
                                                    {item.lateReason && (
                                                        <div className="flex items-center gap-1 text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                                                            <span className="text-[10px] font-black uppercase">Note:</span>
                                                            <span className="italic">"{item.lateReason}"</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3 self-end md:self-center">
                                                {!item.isCompleted && (
                                                    <div className="px-3 py-1 bg-red-50 text-red-600 text-xs font-black rounded-lg border border-red-100 flex items-center gap-1.5 animate-pulse">
                                                        <AlertCircle className="w-4 h-4" /> ตกหล่น
                                                    </div>
                                                )}

                                                {matchedLog?.photoUrl && (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setViewingEvidence({
                                                                photoUrl: matchedLog.photoUrl,
                                                                standardImageUrl: item.standardImageUrl,
                                                                locationName: item.locationName,
                                                                timestamp: matchedLog.timestamp,
                                                                submittedBy: matchedLog.leader?.name || 'Unknown'
                                                            });
                                                        }}
                                                        className="px-4 py-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-xl border border-indigo-100 transition-all font-bold text-sm shadow-sm flex items-center gap-2"
                                                    >
                                                        <Camera className="w-4 h-4" /> ดูรูปภาพ
                                                    </button>
                                                )}

                                                {item.isCompleted && item.isLateCompleted && (
                                                    <div className="px-3 py-1 bg-amber-50 text-amber-600 text-xs font-black rounded-lg border border-amber-100 flex items-center gap-1.5">
                                                        <Unlock className="w-4 h-4" /> ส่งช้าย้อนหลัง
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>

                        {/* Footer Controls */}
                        {viewingAreaDetails.areaData.items.some((i: any) => !i.isCompleted) && 
                         !isReadOnly && 
                         !viewingAreaDetails.areaData.isLateApproved && 
                         viewingAreaDetails.dateStr < new Date().toLocaleDateString('en-CA') && (
                            <div className="p-6 bg-gray-50 border-t shrink-0">
                                <button
                                    onClick={() => {
                                        setViewingAreaDetails(null);
                                        handleApprove(viewingAreaDetails.dateStr, viewingAreaDetails.areaId);
                                    }}
                                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl shadow-xl transition-all transform hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3"
                                >
                                    <Unlock className="w-6 h-6" /> อนุมัติให้บันทึกข้อมูลย้อนหลัง
                                </button>
                            </div>
                        )}

                        <div className="p-4 md:p-6 bg-zinc-900 flex justify-center shrink-0">
                            <button
                                onClick={() => setViewingAreaDetails(null)}
                                className="text-white font-black px-12 py-3 rounded-full border-2 border-white/20 hover:bg-white/10 transition-all"
                            >
                                ปิดหน้าต่าง
                            </button>
                        </div>
                    </div>
                </div>
            )}


            {/* Evidence Modal */}
            {
                viewingEvidence && (
                    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden max-h-[90vh] flex flex-col">
                            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900">{viewingEvidence.locationName}</h3>
                                    <div className="text-sm text-gray-500 flex gap-4">
                                        <span>🕒 {new Date(viewingEvidence.timestamp).toLocaleString('th-TH')}</span>
                                        <span>👤 {viewingEvidence.submittedBy}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setViewingEvidence(null)}
                                    className="p-2 hover:bg-gray-200 rounded-full transition"
                                >
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-auto p-6 bg-gray-100">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
                                    {/* Left: Actual */}
                                    <div className="flex flex-col h-full">
                                        <div className="bg-white p-3 rounded-t-xl border-b border-gray-100 font-bold text-fuji-blue flex items-center gap-2 shadow-sm">
                                            <Camera className="w-5 h-5" />
                                            รูปที่ส่งงาน (Actual)
                                        </div>
                                        <div className="bg-black/5 flex-1 rounded-b-xl overflow-hidden shadow-inner flex items-center justify-center border border-gray-200">
                                            {viewingEvidence.photoUrl ? (
                                                <img
                                                    src={viewingEvidence.photoUrl}
                                                    alt="Actual Evidence"
                                                    className="max-h-full max-w-full object-contain"
                                                />
                                            ) : (
                                                <span className="text-gray-400 text-sm">ไม่มีรูปภาพ</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Right: Standard */}
                                    <div className="flex flex-col h-full">
                                        <div className="bg-white p-3 rounded-t-xl border-b border-gray-100 font-bold text-gray-600 flex items-center gap-2 shadow-sm">
                                            <Trophy className="w-5 h-5 text-yellow-500" />
                                            รูปตัวอย่าง (Standard)
                                        </div>
                                        <div className="bg-black/5 flex-1 rounded-b-xl overflow-hidden shadow-inner flex items-center justify-center border border-gray-200">
                                            {viewingEvidence.standardImageUrl ? (
                                                <img
                                                    src={viewingEvidence.standardImageUrl}
                                                    alt="Standard Reference"
                                                    className="max-h-full max-w-full object-contain"
                                                />
                                            ) : (
                                                <span className="text-gray-400 text-sm">ไม่มีรูป Standard</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 border-t border-gray-100 bg-white flex justify-end">
                                <button
                                    onClick={() => setViewingEvidence(null)}
                                    className="px-6 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition"
                                >
                                    ปิด (Close)
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Approval Modal */}
            {
                approvalTarget && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        {/* ... (Existing Approval Modal Content) ... */}
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                            <div className="p-6">
                                <h3 className="text-xl font-bold text-gray-900 mb-2">ยืนยันการอนุมัติย้อนหลัง</h3>
                                <p className="text-sm text-gray-500 mb-4">
                                    การอนุมัตินี้จะอนุญาตให้ Leader ส่งงานของวันที่ <b>{new Date(approvalTarget.dateStr).toLocaleDateString('th-TH')}</b> ได้
                                </p>

                                <label className="block text-sm font-medium text-gray-700 mb-2">เหตุผลการอนุมัติ (จำเป็น)</label>
                                <textarea
                                    value={reasonInput}
                                    onChange={(e) => setReasonInput(e.target.value)}
                                    className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                                    rows={3}
                                    placeholder="เช่น ระบบขัดข้อง, ลืมลงบันทึก..."
                                />
                            </div>
                            <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3 border-t border-gray-100">
                                <button
                                    onClick={() => setApprovalTarget(null)}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded-lg transition"
                                >
                                    ยกเลิก
                                </button>
                                <button
                                    onClick={confirmApprove}
                                    disabled={!reasonInput.trim()}
                                    className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition"
                                >
                                    ยืนยันอนุมัติ
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </>
    );
}


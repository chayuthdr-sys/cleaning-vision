import React from 'react';
import { PrismaClient } from '@prisma/client';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import PrintButton from './PrintButton';
import Link from 'next/link';
import { clsx } from 'clsx';

const prisma = new PrismaClient();
export const dynamic = 'force-dynamic';

interface PageProps {
    searchParams: Promise<{
        month?: string;
        department?: string;
    }>;
}

export default async function MonthlyReportPage({ searchParams }: PageProps) {
    const params = await searchParams;
    const today = new Date();
    const selectedMonthStr = params.month || format(today, 'yyyy-MM');
    const [yearStr, monthStr] = selectedMonthStr.split('-');
    const year = parseInt(yearStr);
    const month = parseInt(monthStr) - 1; // JS Month is 0-indexed

    const department = params.department || 'Printing';

    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0, 23, 59, 59);
    const daysInMonth = endDate.getDate();

    // 1. Fetch Standards & Areas
    const standards = await prisma.standard.findMany({
        where: {
            department: department,
            isActive: true, // Only show active standards? Or all that had logs?
        },
        include: {
            cleaningArea: {
                include: {
                    assignedUsers: { select: { name: true } },
                    workerAssignments: {
                        include: {
                            worker: { select: { name: true } }
                        }
                    }
                }
            }
        },
        orderBy: [
            { cleaningArea: { sequenceNumber: 'asc' } }, // Use sequence number if available
            { sequenceNumber: 'asc' }, // Use item sequence
            { locationName: 'asc' }
        ]
    });

    // Group by Area
    const standardsByArea: Record<string, typeof standards> = {};
    const areaNames: Record<string, string> = {};

    standards.forEach(std => {
        const areaId = std.cleaningAreaId || 'Unassigned';
        if (!standardsByArea[areaId]) {
            standardsByArea[areaId] = [];
            areaNames[areaId] = std.cleaningArea?.name || 'Unassigned Area';
        }
        standardsByArea[areaId].push(std);
    });

    // 2. Fetch Logs (Staff & Leader)
    const staffLogs = await prisma.staffLog.findMany({
        where: {
            department: department,
            timestamp: { gte: startDate, lte: endDate },
            // Implicitly we want Completed, but strictly filtering might miss migrating data if not 'Completed'
            // Removing status filter or broadening it is safer if we just want "Work done"
            status: { in: ['Completed', 'Approved'] }
        },
        include: { staff: true }
    });

    const leaderLogs = await prisma.leaderLog.findMany({
        where: {
            department: department,
            timestamp: { gte: startDate, lte: endDate },
            // LeaderLog uses 'Completed' or 'Approved Late', NOT 'Approved' usually
            status: { in: ['Completed', 'Approved', 'Approved Late'] }
        },
        include: { leader: true }
    });

    // We no longer fallback to all department users for empty days, as it mistakenly inserts manager names into future days.
    const deptStaffNames: string[] = [];
    const deptLeaderNames: string[] = [];

    // 3. Fetch Monthly Approval
    const monthlyApproval = await prisma.monthlyApproval.findUnique({
        where: {
            monthYear_department: {
                monthYear: selectedMonthStr,
                department: department
            }
        },
        include: { manager: true }
    });

    // 4. Fetch Holidays
    const holidays = await prisma.departmentHoliday.findMany({
        where: {
            department: department,
            date: { gte: startDate, lte: endDate }
        }
    });

    // [NEW] 5. Fetch Assignment Snapshots
    const assignmentSnapshots = await prisma.areaAssignmentSnapshot.findMany({
        where: {
            department: department,
            date: { gte: startDate, lte: endDate }
        }
    });

    const holidayDays = new Set(holidays.map(h => getThaiDay(h.date)));

    // Helper: Logic to shift UTC to Thai Time for Day Extraction
    function getThaiDay(date: Date) {
        // Shift +7 hours
        const thaiTime = new Date(date.getTime() + (7 * 60 * 60 * 1000));
        return thaiTime.getUTCDate();
    };

    // Helper: Is day a Sunday or Holiday?
    const isNonWorkingDay = (day: number) => {
        if (day > daysInMonth) return false;
        const date = new Date(year, month, day);
        const isSunday = date.getDay() === 0;
        const isHoliday = holidayDays.has(day);
        return isSunday || isHoliday;
    };

    // Helper: Is standard due on this day?
    const isDue = (std: any, d: number) => {
        if (d > daysInMonth) return false;
        if (isNonWorkingDay(d)) return false;
        
        if (std.frequency === 'Daily') return true;
        
        const date = new Date(year, month, d);
        if (std.frequency === 'Weekly') {
            const dayOfWeek = date.getDay(); // 0=Sun, 1=Mon...6=Sat
            const mappedDay = dayOfWeek === 0 ? 7 : dayOfWeek;
            return mappedDay === std.frequencyDay;
        }
        
        if (std.frequency === 'Monthly') {
            return d === std.frequencyDay;
        }
        
        return true; // Default to true if unknown
    };

    // Helper: Is task done on day D?
    const isDone = (taskId: string, day: number) => {
        if (day > daysInMonth || isNonWorkingDay(day)) return false;
        return staffLogs.some(log => {
            return log.taskId === taskId && getThaiDay(log.timestamp) === day;
        });
    };

    return (
        <div className="min-h-screen bg-gray-100 p-8 print:bg-white print:p-0 font-sans text-black">
            {/* Print Styles */}
            <style>{`
                @media print {
                    @page { size: landscape; margin: 5mm; }
                    body { -webkit-print-color-adjust: exact; background-color: white !important; }
                    .no-print { display: none !important; }
                    .print-shadow-none { box-shadow: none !important; }
                }
            `}</style>

            {/* Back Button (Outside Paper) */}
            <div className="no-print max-w-[297mm] mx-auto mb-6">
                <Link
                    href="/admin/audit"
                    className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 font-semibold bg-white border border-gray-300 px-4 py-2 rounded-lg shadow-sm hover:shadow transition-all"
                >
                    <span>←</span> ย้อนกลับ (Back to Monthly Audit)
                </Link>
            </div>

            {/* A4 Landscape Container (The Paper) */}
            <div className="bg-white shadow-xl p-8 max-w-[297mm] mx-auto print:shadow-none print:w-full print:max-w-none print:p-0">
                {/* Header */}
                <div className="mb-6 flex justify-between items-end border-b-2 border-black pb-4">
                    <div className="flex gap-4 items-center">
                        {/* Logo Removed as requested */}
                        <div>
                            <h1 className="text-2xl font-bold uppercase tracking-wide">ตารางตรวจสอบผลการทำความสะอาด</h1>
                            <h2 className="text-lg font-semibold">แผนก: <span className="underline decoration-dotted ml-2">{department}</span></h2>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-sm font-semibold">ประจำเดือน: <span className="text-xl ml-2">{format(startDate, 'MMMM yyyy', { locale: th })}</span></p>
                        <p className="text-xs text-gray-500">พิมพ์เมื่อ: {format(new Date(), 'dd/MM/yyyy HH:mm', { locale: th })}</p>
                    </div>
                </div>

                {/* Controls (No Print - Moved inside paper or keep out? Usually inside for context but user said 'Back button outside paper'. I'll keep Month selector inside for context) */}
                <div className="no-print mb-6 flex justify-between items-end bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <div>
                        <label className="block text-xs font-bold mb-1">เลือกเดือน</label>
                        <form className="flex gap-2">
                            <input type="hidden" name="department" value={department} />
                            <input
                                type="month"
                                name="month"
                                defaultValue={selectedMonthStr}
                                className="border p-2 rounded text-sm"
                            />
                            <button className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700">Go</button>
                        </form>
                    </div>
                    <PrintButton />
                </div>

                {/* Tables per Area */}
                <div className="space-y-8">
                    {Object.entries(standardsByArea).map(([areaId, areaStandards], areaIdx) => {
                        const isLastArea = areaIdx === Object.keys(standardsByArea).length - 1;
                        return (
                            <div 
                                key={areaId} 
                                className={isLastArea ? "mb-8" : "mb-8 break-after-page print:break-after-page"}
                                style={isLastArea ? {} : { pageBreakAfter: 'always', breakAfter: 'page' }}
                            >
                                <div className="text-right text-xs font-bold text-gray-500 mb-2 no-print">
                                    หน้า {areaIdx + 1} / {Object.keys(standardsByArea).length}
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse border border-black text-xs">
                                        <thead>
                                            {/* Print-only Page Number Header that repeats across pages */}
                                            <tr className="hidden print:table-row">
                                                <th colSpan={33 + 2} className="text-right border-none font-bold text-xs p-1 pb-4">
                                                    หน้า {areaIdx + 1} / {Object.keys(standardsByArea).length}
                                                </th>
                                            </tr>
                                            <tr className="bg-gray-200 print:bg-gray-200">
                                                <th className="border border-black p-1 text-center w-10">ลำดับ</th>
                                                <th className="border border-black p-2 text-left min-w-[200px]">รายการ / พื้นที่</th>
                                                {Array.from({ length: 31 }, (_, i) => i + 1).map(d => {
                                                    const nonWorking = isNonWorkingDay(d);
                                                    const isLocked = d > daysInMonth;
                                                    return (
                                                        <th 
                                                            key={d} 
                                                            className={`border border-black p-0.5 w-[24px] text-center ${isLocked ? 'bg-gray-300' : nonWorking ? 'text-white' : ''}`}
                                                            style={!isLocked && nonWorking ? { backgroundColor: '#333' } : {}}
                                                        >
                                                            {d}
                                                        </th>
                                                    );
                                                })}
                                                <th className="border border-black p-1 w-20">ความถี่</th>
                                                <th className="border border-black p-1 w-24">ผู้รับผิดชอบ</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {/* Area Header Row */}
                                            <tr className="bg-gray-100 print:bg-gray-100 font-bold">
                                                <td className="border border-black p-1 text-center">{areaIdx + 1}</td>
                                                <td className="border border-black p-1" colSpan={33 + 2}>
                                                    {areaNames[areaId]}
                                                </td>
                                            </tr>

                                            {/* Standard Rows (Task + Re-do row like image) */}
                                            {areaStandards.map((std, stdIdx) => (
                                                <React.Fragment key={std.id}>
                                                    {/* Task Row */}
                                                    <tr>
                                                        <td className="border border-black p-1 text-center text-[10px]">{areaIdx + 1}.{stdIdx + 1}</td>
                                                        <td className="border border-black p-1 truncate max-w-[200px]" title={std.locationName}>
                                                            {std.locationName}
                                                        </td>
                                                        {Array.from({ length: 31 }, (_, i) => i + 1).map(d => {
                                                            const isLocked = d > daysInMonth;
                                                            const nonWorking = isNonWorkingDay(d);
                                                            if (isLocked) return <td key={d} className="border border-black bg-gray-300"></td>;
                                                            if (nonWorking) return <td key={d} className="border border-black" style={{ backgroundColor: '#333' }}></td>;
                                                            
                                                            const done = isDone(std.taskId, d);
                                                            return (
                                                                <td key={d} className="border border-black text-center p-0 font-bold text-[10px]">
                                                                    {done ? '/' : ''}
                                                                </td>
                                                            );
                                                        })}
                                                        <td className="border border-black p-1 text-center text-[9px]">{std.frequency === 'Daily' ? 'Daily' : std.frequency}</td>
                                                        <td className="border border-black p-1 text-center text-[9px]">
                                                            {(() => {
                                                                const snapshotsForArea = assignmentSnapshots.filter(s => s.areaId === areaId);
                                                                const snapshotNames = Array.from(new Set(snapshotsForArea.map(s => s.leaderName).filter(Boolean)));
                                                                
                                                                if (snapshotNames.length > 0) {
                                                                    return snapshotNames.join(', ');
                                                                }
                                                                
                                                                // If no snapshots, check if we are viewing the current month
                                                                const now = new Date();
                                                                const isCurrentOrFutureMonth = startDate >= new Date(now.getFullYear(), now.getMonth(), 1);

                                                                if (isCurrentOrFutureMonth && std.cleaningArea?.assignedUsers && std.cleaningArea.assignedUsers.length > 0) {
                                                                    return std.cleaningArea.assignedUsers.map((u: any) => u.name).filter(Boolean).join(', ');
                                                                }
                                                                
                                                                return '-';
                                                            })()}
                                                        </td>
                                                    </tr>
                                                    {/* Correction Row (Optional - as per image "แก้ไขทำใหม่") */}
                                                    <tr className="bg-gray-50 print:bg-gray-50">
                                                        <td className="border border-black p-0 text-center text-[8px] text-gray-500">-</td>
                                                        <td className="border border-black p-0.5 text-[9px] text-gray-500 pl-4 italic">
                                                            แก้ไขทำใหม่
                                                        </td>
                                                        {Array.from({ length: 31 }, (_, i) => i + 1).map(d => {
                                                            const isLocked = d > daysInMonth;
                                                            const nonWorking = isNonWorkingDay(d);
                                                            return (
                                                                <td 
                                                                    key={d} 
                                                                    className={`border border-black p-0 text-center ${isLocked ? 'bg-gray-300' : ''}`}
                                                                    style={!isLocked && nonWorking ? { backgroundColor: '#333' } : {}}
                                                                ></td>
                                                            );
                                                        })}
                                                        <td className="border border-black"></td>
                                                        <td className="border border-black"></td>
                                                    </tr>
                                                </React.Fragment>
                                            ))}
                                        </tbody>
                                        
                                        <tbody className="break-inside-avoid print:break-inside-avoid" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                                            {/* 1. Staff Signature (Who cleaned?) */}
                                            <tr className="h-16">
                                                <td className="border border-black p-1 text-center font-bold bg-gray-50 align-middle" colSpan={2}>
                                                    ผู้ทำความสะอาด (Staff)
                                                </td>
                                                {Array.from({ length: 31 }, (_, i) => i + 1).map(d => {
                                                    const isLocked = d > daysInMonth;
                                                    const nonWorking = isNonWorkingDay(d);

                                                    if (isLocked) return <td key={d} className="border border-black bg-gray-300"></td>;
                                                    if (nonWorking) return <td key={d} className="border border-black" style={{ backgroundColor: '#333' }}></td>;
                                                    
                                                    // Check if ALL tasks DUE for this AREA are complete for this day
                                                    // Also ensure at least one task was actually done to show signature
                                                    const isAreaDayComplete = areaStandards.every(std => !isDue(std, d) || isDone(std.taskId, d)) && 
                                                                              areaStandards.some(std => isDone(std.taskId, d));
                                                    
                                                    const logStaffs = isAreaDayComplete ? staffLogs
                                                        .filter(l => getThaiDay(l.timestamp) === d && areaStandards.some(s => s.taskId === l.taskId))
                                                        .map(l => l.staffName || l.staff?.name)
                                                        .filter(Boolean) : [];
                                                    const dayStaffs = Array.from(new Set(logStaffs));
                                                    return (
                                                        <td key={d} className="border border-black text-center align-bottom p-0.5 h-16 relative group">
                                                            {dayStaffs.length > 0 ? (
                                                                <div
                                                                    className="w-full h-full flex flex-col items-center justify-end pb-1 gap-0.5"
                                                                    style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
                                                                >
                                                                    {dayStaffs.map((name, idx) => (
                                                                        <span key={idx} className="text-[8px] leading-3 whitespace-nowrap rotate-180">
                                                                            {name}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            ) : ''}
                                                        </td>
                                                    );
                                                })}
                                                <td className="border border-black"></td>
                                                <td className="border border-black"></td>
                                            </tr>

                                            {/* 2. Leader Signature (Who checked?) */}
                                            <tr className="h-16">
                                                <td className="border border-black p-1 text-center font-bold bg-gray-50 align-middle" colSpan={2}>
                                                    ผู้ตรวจสอบ (Leader)
                                                </td>
                                                {Array.from({ length: 31 }, (_, i) => i + 1).map(d => {
                                                    const isLocked = d > daysInMonth;
                                                    const nonWorking = isNonWorkingDay(d);

                                                    if (isLocked) return <td key={d} className="border border-black bg-gray-300"></td>;
                                                    if (nonWorking) return <td key={d} className="border border-black" style={{ backgroundColor: '#333' }}></td>;
                                                    
                                                    // Same completeness logic for leader signature
                                                    const isAreaDayComplete = areaStandards.every(std => !isDue(std, d) || isDone(std.taskId, d)) && 
                                                                              areaStandards.some(std => isDone(std.taskId, d));
 
                                                    const actualLeaders = isAreaDayComplete ? leaderLogs
                                                        .filter(l => getThaiDay(l.timestamp) === d && areaStandards.some(s => s.taskId === l.taskId))
                                                        .map(l => l.leader?.name)
                                                        .filter(Boolean) : [];
                                                    
                                                    let dayLeaders = Array.from(new Set(actualLeaders));
                                                    let isFallback = false;

                                                    // FALLBACK: If no actual log, pull first assigned leader
                                                    if (dayLeaders.length === 0 && !nonWorking) {
                                                        const assignments = areaStandards[0]?.cleaningArea?.assignedUsers || [];
                                                        if (assignments.length > 0) {
                                                            // Sort alphabetically to be deterministic
                                                            const sorted = [...assignments].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                                                            dayLeaders = [sorted[0].name || ''];
                                                            isFallback = true;
                                                        }
                                                    }

                                                    return (
                                                        <td key={d} className="border border-black text-center align-bottom p-0.5 h-16">
                                                            {dayLeaders.length > 0 ? (
                                                                <div
                                                                    className="w-full h-full flex flex-col items-center justify-end pb-1"
                                                                    style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
                                                                >
                                                                    {dayLeaders.map((name, idx) => (
                                                                        <span 
                                                                            key={idx} 
                                                                            className={clsx(
                                                                                "text-[8px] leading-3 whitespace-nowrap rotate-180",
                                                                                isFallback ? "text-gray-400 font-normal italic" : "text-blue-800 font-bold"
                                                                            )}
                                                                        >
                                                                            {name}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            ) : ''}
                                                        </td>
                                                    );
                                                })}
                                                <td className="border border-black"></td>
                                                <td className="border border-black"></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                {/* Manager Approval Footer - PER PAGE */}
                                <div className="mt-4 flex justify-between items-end page-break-inside-avoid">
                                    {/* Legend Section */}
                                    <div className="text-[9px] leading-tight">
                                        <div className="font-bold mb-1 underline">วิธีการตรวจสอบ</div>
                                        <div>O = ดำเนินการตรวจสอบแบบ Visual Check</div>
                                        <div className="font-bold mt-2 mb-1 underline">ผลการตรวจสอบ</div>
                                        <div>/ : ตรวจสอบหลังทำ ผล ปกติ</div>
                                    </div>

                                    <div className="border border-black w-56 text-center">
                                        <div className="border-b border-black p-1 bg-gray-100 font-bold text-[10px]">Approved by</div>
                                        <div className="h-12 flex flex-col justify-end items-center pb-1">
                                            {monthlyApproval ? (
                                                <>
                                                    <span className="font-bold text-xs">{monthlyApproval.manager?.name || 'Manager'}</span>
                                                    <span className="text-[9px] text-gray-500">{format(monthlyApproval.createdAt, 'dd/MM/yyyy HH:mm')}</span>
                                                </>
                                            ) : (
                                                <div className="h-6 border-b border-black w-3/4 border-dotted mb-1"></div>
                                            )}
                                        </div>
                                        <div className="border-t border-black p-1 text-[10px]">Manager</div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

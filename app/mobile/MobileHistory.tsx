import { prisma } from '@/app/lib/prisma';
import HistoryDatePicker from './HistoryDatePicker';
import MonthPicker from './MonthPicker';
import MonthFilter from '@/app/admin/dashboard/MonthFilter'; // Import this if I used it
import { AlertCircle, CheckCircle2, XCircle, Calendar, BarChart3 } from 'lucide-react';
import HistoryLineChart from './HistoryLineChart';

interface MobileHistoryProps {
    userId: string;
    department: string;
    date: string; // YYYY-MM-DD
    month?: string; // YYYY-MM
}

export default async function MobileHistory({ userId, department, date, month }: MobileHistoryProps) {
    // 1. Resolve Parameters
    const selectedDate = new Date(date); // For Table (Daily)

    // For Graph (Monthly): Use 'month' param or fallback to month of 'date'
    const targetMonthStr = month || date.slice(0, 7);
    const [year, monthIndex] = targetMonthStr.split('-').map(Number);
    const startOfMonth = new Date(year, monthIndex - 1, 1);
    const endOfMonth = new Date(year, monthIndex, 0); // Last day of month

    // 2. Data Fetching for Graph (Full Month)
    const daysInMonth = endOfMonth.getDate();
    const graphData = [];
    const totalTasks = await prisma.standard.count({ where: { department } }); // Assuming constant for month

    // Optimize: Fetch all logs for the month
    const graphStart = new Date(startOfMonth); graphStart.setHours(0, 0, 0, 0);
    const graphEnd = new Date(endOfMonth); graphEnd.setHours(23, 59, 59, 999);

    // Fetch Monthly Holidays
    // Note: DB stores holidays as UTC Midnight.
    const holidays = await prisma.departmentHoliday.findMany({
        where: {
            department,
            date: { gte: startOfMonth, lte: endOfMonth } // Prisma handles Date comparison well usually
        }
    });

    const holidaySet = new Set(holidays.map(h => h.date.toISOString().split('T')[0]));
    // Wait, ISOString of UTC date in DB will differ if we are not careful?
    // Actually, DB returns Date object. If stored as UTC midnight, Date object in Node might show local.
    // Let's rely on UTC comparison.
    const holidayUtcSet = new Set(holidays.map(h => {
        // Ensure strictly based on UTC parts
        const d = new Date(h.date);
        return `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
    }));

    const monthlyLogs = await prisma.staffLog.findMany({
        where: {
            staffId: userId,
            timestamp: { gte: graphStart, lte: graphEnd }
        },
        select: { timestamp: true }
    });

    // Build Graph Data
    for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(year, monthIndex - 1, day);
        const dateStr = d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });

        // Check Holiday (Construct UTC Key)
        const utcKey = `${year}-${monthIndex - 1}-${day}`; // monthIndex is 1-based in loop setup? no, monthIndex from split is 1-based (e.g. 01).
        // My previous split: const [year, monthIndex] = targetMonthStr.split('-').map(Number);
        // targetMonthStr "2026-01" -> year=2026, monthIndex=1.
        // So JS Date(year, 0, day) is correct.
        // My UTC Key above: `${2026}-${0}-${16}` -> "2026-0-16".

        const dayStart = new Date(d); dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(d); dayEnd.setHours(23, 59, 59, 999);

        const count = monthlyLogs.filter(l => l.timestamp >= dayStart && l.timestamp <= dayEnd).length;
        const isHoliday = holidayUtcSet.has(utcKey);

        graphData.push({
            date: dateStr,
            completed: count,
            total: totalTasks,
            isHoliday: isHoliday
        });
    }

    // 3. Data Fetching for Detailed Table (Selected Day)
    const startOfDay = new Date(selectedDate); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(selectedDate); endOfDay.setHours(23, 59, 59, 999);

    // Holiday Check for History
    const hYear = selectedDate.getFullYear();
    const hMonth = selectedDate.getMonth();
    const hDay = selectedDate.getDate();
    const historyUtcDate = new Date(Date.UTC(hYear, hMonth, hDay));

    const holidayRecord = await prisma.departmentHoliday.findUnique({
        where: { department_date: { department, date: historyUtcDate } }
    });

    const standards = await prisma.standard.findMany({ where: { department } });

    const staffLogs = await prisma.staffLog.findMany({
        where: {
            staffId: userId,
            timestamp: { gte: startOfDay, lte: endOfDay }
        }
    });

    const leaderLogs = await prisma.leaderLog.findMany({
        where: {
            department,
            timestamp: { gte: startOfDay, lte: endOfDay }
        }
    });

    const staffLogMap = new Set(staffLogs.map(l => l.taskId));
    const leaderLogMap = new Set(leaderLogs.map(l => l.taskId));
    const completedByStaff = staffLogs.length;
    const fullyApproved = leaderLogs.length;

    const report = standards.map(task => {
        // If holiday, force status
        if (holidayRecord) {
            return { ...task, status: 'Holiday', reason: holidayRecord.description || 'Public Holiday' };
        }

        const staffDone = staffLogMap.has(task.taskId);
        const leaderDone = leaderLogMap.has(task.taskId);
        let status = 'Unknown';
        let reason = '';

        if (staffDone && leaderDone) {
            status = 'Success';
        } else if (staffDone && !leaderDone) {
            status = 'Waiting';
            reason = 'Waiting for Inspection';
        } else if (!staffDone) {
            status = 'Failed';
            reason = 'Task was not performed (Forgot/Missed)';
        }
        return { ...task, status, reason };
    });

    return (
        <div className="space-y-8">
            {/* SECTION 1: Monthly Overview (Graph) */}
            <section className="bg-fuji-light rounded-xl shadow-sm border border-fuji-grey/20 overflow-hidden">
                <div className="px-6 py-4 border-b border-fuji-grey/10 bg-fuji-bg/30 flex flex-wrap justify-between items-center gap-4">
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-blue-100 rounded-lg text-fuji-blue">
                            <BarChart3 className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-fuji-blue">Performance Overview</h2>
                            <p className="text-xs text-fuji-grey">Monthly trend analysis</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <MonthFilter selectedMonthStr={targetMonthStr} />
                    </div>
                </div>
                <div className="p-6">
                    <HistoryLineChart
                        data={graphData}
                        title={`Statistics for ${startOfMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`}
                    />

                </div>
            </section>

            {/* SECTION 2: Daily Breakdown (Table) */}
            <section className="bg-fuji-light rounded-xl shadow-sm border border-fuji-grey/20 overflow-hidden">
                <div className="px-6 py-4 border-b border-fuji-grey/10 bg-fuji-bg/30 flex flex-wrap justify-between items-center gap-4">
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-emerald-100 rounded-lg text-emerald-700">
                            <Calendar className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-fuji-charcoal">Daily Breakdown</h2>
                            <p className="text-xs text-fuji-grey">Specific date details</p>
                        </div>
                    </div>
                    <div>
                        <HistoryDatePicker />
                    </div>
                </div>

                <div className="p-6 space-y-6">
                    {/* Daily Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white p-4 rounded-xl border border-fuji-grey/20 shadow-sm flex flex-col justify-center items-center">
                            <div className="text-sm text-fuji-grey mb-1">Scheduled Tasks</div>
                            <div className="text-2xl font-bold text-fuji-charcoal">{totalTasks}</div>
                            <div className="text-xs text-fuji-grey mt-1">For {selectedDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}</div>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-fuji-grey/20 shadow-sm flex flex-col justify-center items-center">
                            <div className="text-sm text-fuji-grey mb-1">You Completed</div>
                            <div className={`text-2xl font-bold ${completedByStaff === totalTasks ? 'text-emerald-600' : 'text-fuji-blue'}`}>
                                {completedByStaff}
                            </div>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-fuji-grey/20 shadow-sm flex flex-col justify-center items-center">
                            <div className="text-sm text-fuji-grey mb-1">Fully Approved</div>
                            <div className="text-2xl font-bold text-fuji-charcoal">{fullyApproved}</div>
                        </div>
                    </div>

                    {/* Task List Table */}
                    <div className="bg-white border border-fuji-grey/10 rounded-xl overflow-hidden shadow-sm">
                        <div className="px-4 py-3 border-b border-fuji-grey/10 bg-gray-50 font-medium text-sm text-fuji-grey flex justify-between">
                            <span>Task Status List</span>
                            {completedByStaff < totalTasks && <span className="text-fuji-red text-xs flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Incomplete</span>}
                        </div>
                        <div className="divide-y divide-fuji-grey/10">
                            {report.map(item => (
                                <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-fuji-bg transition">
                                    <div className="min-w-0">
                                        <div className="font-medium text-fuji-charcoal truncate sm:whitespace-normal sm:break-words">{item.locationName}</div>
                                        <div className="text-xs text-fuji-grey break-words mt-1">{item.description}</div>
                                    </div>
                                    <div className="text-left sm:text-right shrink-0">
                                        {item.status === 'Success' && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                                                <CheckCircle2 className="w-3 h-3" /> Approved
                                            </span>
                                        )}
                                        {item.status === 'Waiting' && (
                                            <div className="flex flex-col items-end">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-100">
                                                    Recorded
                                                </span>
                                                <span className="text-[10px] text-amber-600/80 mt-1">{item.reason}</span>
                                            </div>
                                        )}
                                        {/* Holiday Badge */}
                                        {item.status === 'Holiday' && (
                                            <div className="flex flex-col items-end">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-100">
                                                    <Calendar className="w-3 h-3" /> Holiday
                                                </span>
                                            </div>
                                        )}

                                        {item.status === 'Failed' && (
                                            <div className="flex flex-col items-end">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-fuji-red/10 text-fuji-red border border-fuji-red/20">
                                                    <XCircle className="w-3 h-3" /> Missed
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

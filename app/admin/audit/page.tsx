import { auth } from '@/auth';
import { PrismaClient } from '@prisma/client';
import AuditForm from '@/app/mobile/audit/AuditForm';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { clsx } from 'clsx';
import { CheckCircle, AlertTriangle, Trophy, ImageIcon, CalendarSearch } from 'lucide-react';
import { getRankings } from '@/app/lib/actions';
import EvidenceLog from './EvidenceLog';
import ApprovalSection from './ApprovalSection';
import DepartmentSelector from './DepartmentSelector';
import RankingsTable from '@/app/rankings/RankingsTable';
import { prisma } from '@/app/lib/prisma'; // Use lib/prisma instead of direct instantiation if possible, but existing code used prisma.

export const dynamic = 'force-dynamic';

function YearFilter({ selectedYear }: { selectedYear: number }) {
    const current = new Date().getFullYear();
    const years = [current - 1, current, current + 1];
    return (
        <div className="flex bg-gray-100 p-1 rounded-lg">
            {years.map(y => (
                <Link
                    key={y}
                    href={`?year=${y}`}
                    scroll={false}
                    className={clsx(
                        "px-3 py-1 text-xs font-bold rounded-md transition",
                        y === selectedYear ? "bg-white text-blue-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
                    )}
                >
                    {y}
                </Link>
            ))}
        </div>
    );
}

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<{ month?: string, year?: string, department?: string }> }) {
    // Force revalidation
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    // Allow MANAGER, QA, ADMIN
    if (!session?.user || !['MANAGER', 'QA', 'ADMIN'].includes(userRole)) {
        redirect('/admin/dashboard');
    }

    // Await searchParams for Next.js 15 compatibility
    const params = await searchParams;
    const today = new Date();
    const currentYear = today.getFullYear();

    // logic: Year is primary. Month is secondary.
    const selectedYear = params.year ? parseInt(params.year as string) : currentYear;
    const selectedMonthStr = typeof params.month === 'string' ? params.month : undefined; // e.g. "2024-02"

    // Department Logic
    let userDept = (session.user as any).department;
    let availableDepartments: any[] = [];
    let isSelectorVisible = false;

    if (userRole === 'QA' || userRole === 'ADMIN') {
        isSelectorVisible = true;
        const depts = await prisma.department.findMany({
            select: { name: true },
            orderBy: { name: 'asc' }
        });
        availableDepartments = depts.map(d => ({ name: String(d.name) }));

        // Use selected department from params, or default to first one
        if (typeof params.department === 'string') {
            userDept = params.department;
        } else if (availableDepartments.length > 0) {
            userDept = availableDepartments[0].name;
        } else {
            userDept = ""; // Fallback to empty if no departments exist
        }
    }

    // Ensure userDept is a string to prevent Prisma crashes or React render errors
    if (typeof userDept !== 'string') {
        userDept = "";
    }

    // 1. Fetch standards for the dropdown
    // If no dept, this returns empty
    const standards = userDept ? await prisma.standard.findMany({
        where: { department: userDept },
        include: { cleaningArea: true }
    }) : [];

    // 2. Fetch Existing Audits (List)
    let uploadedAudits: any[] = [];
    let approvalStatus: string = 'Pending';

    if (selectedMonthStr && userDept) {
        uploadedAudits = await prisma.monthlyAudit.findMany({
            where: {
                monthYear: selectedMonthStr,
                department: userDept
            },
            include: {
                task: { select: { locationName: true, taskId: true, standardImageUrl: true } }
            },
            orderBy: { createdAt: 'desc' }
        });

        const approval = await prisma.monthlyApproval.findUnique({
            where: {
                monthYear_department: {
                    monthYear: selectedMonthStr,
                    department: userDept
                }
            }
        });
        approvalStatus = approval?.status || 'Pending';
    }

    const rankings = selectedMonthStr ? await getRankings(selectedMonthStr) : [];

    // 3. Fetch Audit History (12 Months of the selected YEAR)
    // We want to know if "Approved" or "Started"
    const months = Array.from({ length: 12 }, (_, i) => {
        const m = i + 1;
        return `${selectedYear}-${m.toString().padStart(2, '0')}`;
    });

    // Fetch approvals for the year to show Green Checks
    const yearlyApprovals = userDept ? await prisma.monthlyApproval.findMany({
        where: {
            department: userDept,
            monthYear: { in: months },
            status: 'Approved'
        },
        select: { monthYear: true }
    }) : [];
    const approvedMap = new Set(yearlyApprovals.map(a => a.monthYear));

    // Strict Sanitization: Map to simple objects to avoid ANY hidden object issues
    const safeStandards = standards.map((s: any) => ({
        id: String(s.id),
        taskId: String(s.taskId),
        locationName: String(s.locationName || ''),
        sequenceNumber: Number(s.sequenceNumber || 0),
        cleaningArea: {
            name: String(s.cleaningArea?.name || 'Unassigned'),
            sequenceNumber: Number(s.cleaningArea?.sequenceNumber || 0)
        }
    }));

    const safeAudits = uploadedAudits.map((a: any) => ({
        id: String(a.id),
        photoUrl: String(a.photoUrl),
        createdAt: String(a.createdAt), // Ensure date is string
        task: {
            locationName: String(a.task?.locationName || ''),
            taskId: String(a.task?.taskId || ''),
            standardImageUrl: a.task?.standardImageUrl ? String(a.task.standardImageUrl) : null,
            description: String(a.task?.description || '')
        },
        manager: {
            name: String(a.manager?.name || 'Unknown')
        },
        managerId: String(a.managerId)
    }));

    const safeRankings = rankings.map((r: any) => ({
        department: String(r.department),
        auditCount: Number(r.auditCount),
        missedCount: Number(r.missedCount),
        status: String(r.status),
        managerName: String(r.managerName)
    }));

    // Extract missed tasks count for the current department to pass to ApprovalSection
    const currentDeptMissedCount = safeRankings.find(r => r.department === userDept)?.missedCount || 0;

    return (
        <div className="max-w-6xl mx-auto space-y-8 pb-20">
            {/* Header & Filter */}
            <div className="flex flex-col md:flex-row justify-between items-end gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Monthly Audit</h1>
                    <p className="text-gray-500">Collect evidence & Approve monthly closing for <span className="text-blue-600 font-bold">{String(userDept)}</span></p>
                </div>

                <div className="flex items-center gap-2">
                    {/* Print Report Button (Visible if month selected) */}
                    {selectedMonthStr && (
                        <Link
                            href={`/admin/reports/monthly?month=${selectedMonthStr}&department=${userDept}`}
                            className="flex items-center gap-2 bg-white border border-gray-300 px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-gray-50 transition-colors shadow-sm"
                        >
                            <span className="text-lg leading-none">🖨️</span>
                            <span className="hidden sm:inline">Print Report</span>
                        </Link>
                    )}

                    {/* Department Selector for QA/Admin */}
                    {isSelectorVisible && (
                        <div className="w-48">
                            <DepartmentSelector
                                departments={availableDepartments}
                                currentDept={String(userDept)}
                            />
                        </div>
                    )}

                    <div className="w-32">
                        <Suspense fallback={<div className="text-xs text-gray-400">Loading...</div>}>
                            <YearFilter selectedYear={selectedYear} />
                        </Suspense>
                    </div>
                </div>
            </div>

            {/* 12-Month Overview */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Yearly Overview ({selectedYear})</h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2">
                    {months.map(m => {
                        const isApproved = approvedMap.has(m);
                        const monthName = new Date(`${m}-01`).toLocaleString('en-US', { month: 'short' });
                        const isSelected = m === selectedMonthStr;

                        return (
                            <Link
                                key={m}
                                href={`?year=${selectedYear}&month=${m}${isSelectorVisible ? `&department=${userDept}` : ''}`}
                                scroll={false}
                                className={clsx(
                                    "flex flex-col items-center p-3 rounded-xl border transition cursor-pointer hover:shadow-md",
                                    isSelected
                                        ? "ring-2 ring-blue-500 border-blue-500 bg-blue-50"
                                        : "border-gray-200 bg-white hover:bg-gray-50",
                                )}
                            >
                                <span className={clsx("text-sm font-bold mb-1", isSelected ? "text-blue-700" : "text-gray-600")}>
                                    {monthName}
                                </span>
                                {isApproved ? (
                                    <CheckCircle className="w-6 h-6 text-green-500 fill-green-50" />
                                ) : (
                                    <div className={clsx("w-6 h-6 rounded-full border-2", isSelected ? "border-blue-300" : "border-gray-200")} />
                                )}
                            </Link>
                        );
                    })}
                </div>
            </div>

            {selectedMonthStr ? (
                <div className="space-y-8">
                    <div className={clsx("grid gap-8", userRole === 'QA' ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2")}>
                        {/* LEFT: Upload Form & Evidence Log */}
                        <div className="space-y-6">
                            {/* Hide Upload Form for QA */}
                            {userRole !== 'QA' && (
                                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                        <ImageIcon className="w-5 h-5 text-blue-600" />
                                        Evidence Collection (Optional)
                                    </h3>
                                    {approvalStatus === 'Approved' ? (
                                        <div className="p-4 bg-green-50 rounded-xl border border-green-100 text-green-800 flex items-center gap-3">
                                            <CheckCircle className="w-6 h-6" />
                                            <div>
                                                <p className="font-bold">Month Approved</p>
                                                <p className="text-sm">No further edits allowed.</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <AuditForm
                                            standards={safeStandards}
                                            selectedMonthStr={selectedMonthStr}
                                        />
                                    )}
                                </div>
                            )}

                            {/* Recent Uploads List */}
                            <EvidenceLog
                                audits={safeAudits}
                                currentUserId={session.user.id}
                                userRole={userRole}
                            />
                        </div>

                        {/* RIGHT: Approval Section - Hide for QA */}
                        {userRole !== 'QA' && (
                            <div>
                                <div className="sticky top-6">
                                    <div className="bg-white p-6 rounded-2xl shadow-lg border border-blue-100">
                                        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                            <CheckCircle className="w-5 h-5 text-green-600" />
                                            Monthly Approval
                                        </h3>

                                        <ApprovalSection
                                            monthYear={selectedMonthStr}
                                            status={approvalStatus}
                                            evidenceCount={uploadedAudits.length}
                                            missedCount={currentDeptMissedCount}
                                        />
                                    </div>

                                    {/* Help Text */}
                                    <div className="mt-6 p-4 rounded-xl bg-orange-50 border border-orange-100 text-orange-800 text-sm space-y-2">
                                        <div className="flex items-center gap-2 font-bold">
                                            <AlertTriangle className="w-4 h-4" />
                                            <span>เงื่อนไขการอนุมัติ</span>
                                        </div>
                                        <ul className="list-disc list-inside pl-1 space-y-1 opacity-90">
                                            <li>ต้อง <b>ไม่มีงานที่ขาด/ตกหล่น (Missed/Failed)</b> ภายในแผนก</li>
                                            <li>เมื่ออนุมัติแล้ว ข้อมูลจะถูกล็อคแก้ไขไม่ได้</li>
                                            <li className="text-gray-500 text-xs mt-1">รูปหลักฐาน Audit ไม่บังคับ (Optional)</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* BOTTOM: Rankings Integration */}
                    <div>
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                <Trophy className="w-5 h-5 text-yellow-500" />
                                3. อันดับคะแนนรายแผนก ({selectedMonthStr})
                            </h3>
                            <div className="border border-gray-100 rounded-xl overflow-hidden">
                                <RankingsTable
                                    data={safeRankings}
                                    monthYear={selectedMonthStr}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 min-h-[400px] flex flex-col items-center justify-center text-gray-400">
                    <CalendarSearch className="w-16 h-16 mb-4 opacity-50" />
                    <p className="text-lg font-medium">Select a month to begin</p>
                </div>
            )}
        </div>
    );
}

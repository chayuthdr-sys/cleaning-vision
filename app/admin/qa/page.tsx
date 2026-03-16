import { auth } from '@/auth';
import { PrismaClient } from '@prisma/client';
import { BarChart3, TrendingUp } from 'lucide-react';

import { prisma } from '@/app/lib/prisma';

export default async function SADashboard() {
    const session = await auth();
    if (!session?.user) return null;
    // In real app, check if Role === QA

    // Stats: Late Submissions per Manager/Month
    const lateLogs = await prisma.leaderLog.findMany({
        where: { isLateSubmission: true },
        include: { permittedBy: true }
    });

    // Aggregation
    const stats = new Map<string, number>();
    lateLogs.forEach(log => {
        const key = `${log.permittedBy?.name || 'Unknown'} (${log.department})`;
        stats.set(key, (stats.get(key) || 0) + 1);
    });

    const allApprovals = await prisma.monthlyApproval.findMany({
        orderBy: { monthYear: 'desc' }
    });

    return (
        <div className="space-y-8">
            <h2 className="text-2xl font-bold">QA Audit Dashboard</h2>

            {/* Late Submission Stats */}
            <div className="bg-white/80 backdrop-blur-md rounded-2xl shadow-xl border border-white/50 p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center text-gray-800">
                    <TrendingUp className="w-5 h-5 mr-2 text-blue-600" />
                    Late Submission Approvals by Manager
                </h3>
                <ul className="space-y-2">
                    {Array.from(stats.entries()).map(([name, count]) => (
                        <li key={name} className="flex justify-between border-b border-gray-100 pb-2">
                            <span className="text-gray-700">{name}</span>
                            <span className="font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full text-sm">{count} waivers granted</span>
                        </li>
                    ))}
                    {stats.size === 0 && <li className="text-gray-500 italic">No late submissions recorded.</li>}
                </ul>
            </div>

            {/* Monthly Approvals Log */}
            <div className="bg-white/80 backdrop-blur-md rounded-2xl shadow-xl border border-white/50 p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                    <BarChart3 className="w-5 h-5 mr-2" />
                    Monthly Approval History
                </h3>
                <table className="min-w-full text-sm">
                    <thead className="bg-gray-50 uppercase text-gray-500">
                        <tr>
                            <th className="px-4 py-2 text-left">Month</th>
                            <th className="px-4 py-2 text-left">Department</th>
                            <th className="px-4 py-2 text-left">Status</th>
                            <th className="px-4 py-2 text-left">Manager</th>
                        </tr>
                    </thead>
                    <tbody>
                        {allApprovals.map(a => (
                            <tr key={a.id} className="border-t">
                                <td className="px-4 py-2">{a.monthYear}</td>
                                <td className="px-4 py-2">{a.department}</td>
                                <td className="px-4 py-2 text-green-600 font-bold">{a.status}</td>
                                <td className="px-4 py-2 text-gray-500">{a.managerId}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

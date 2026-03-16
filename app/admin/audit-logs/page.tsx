import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import { redirect } from 'next/navigation';
import { History, Search, Filter, Calendar } from 'lucide-react';

export default async function StandardsManagementLogPage({
    searchParams,
}: {
    searchParams?: Promise<{
        query?: string;
        action?: string;
        startDate?: string;
        endDate?: string;
    }>;
}) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    // Only QA and ADMIN can view logs
    if (userRole !== 'QA' && userRole !== 'ADMIN') {
        redirect('/admin');
    }

    const resolvedParams = await searchParams;
    const query = resolvedParams?.query || '';
    const actionFilter = resolvedParams?.action || '';
    const startDate = resolvedParams?.startDate || '';
    const endDate = resolvedParams?.endDate || '';

    const whereClause: any = {};

    if (query) {
        whereClause.OR = [
            { userName: { contains: query, mode: 'insensitive' } },
            { entityName: { contains: query, mode: 'insensitive' } },
            { details: { contains: query, mode: 'insensitive' } },
        ];
    }

    if (actionFilter) {
        whereClause.action = actionFilter;
    }

    if (startDate || endDate) {
        whereClause.createdAt = {};
        if (startDate) {
            whereClause.createdAt.gte = new Date(startDate);
        }
        if (endDate) {
            // Set end date to end of day
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            whereClause.createdAt.lte = end;
        }
    }

    // @ts-ignore - AuditLog might not be in generated client yet depending on migration status
    const logs = await prisma.auditLog.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        take: 100, // Limit to recent 100 for now
    });

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <History className="w-6 h-6" />
                    Standards Management Log
                </h2>
            </div>

            {/* Filter Bar */}
            <form className="flex flex-col xl:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100 items-end xl:items-center">

                {/* Search */}
                <div className="relative flex-1 w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        name="query"
                        placeholder="Search user, area, or details..."
                        className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-blue-100 outline-none"
                        defaultValue={query}
                    />
                </div>

                {/* Filters Group */}
                <div className="flex flex-wrap gap-2 w-full xl:w-auto">
                    {/* Action Filter */}
                    <div className="relative min-w-[140px] flex-1">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <select
                            name="action"
                            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-blue-100 outline-none appearance-none bg-white cursor-pointer"
                            defaultValue={actionFilter}
                        >
                            <option value="">All Actions</option>
                            <option value="CREATE">Create</option>
                            <option value="UPDATE">Update</option>
                            <option value="DELETE">Delete</option>
                            <option value="TOGGLE">Toggle</option>
                        </select>
                    </div>

                    {/* Date Filters */}
                    <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1">
                        <span className="text-xs text-gray-400 font-medium uppercase">From</span>
                        <input
                            type="date"
                            name="startDate"
                            className="bg-transparent text-sm text-gray-600 outline-none p-1"
                            defaultValue={startDate}
                        />
                    </div>
                    <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1">
                        <span className="text-xs text-gray-400 font-medium uppercase">To</span>
                        <input
                            type="date"
                            name="endDate"
                            className="bg-transparent text-sm text-gray-600 outline-none p-1"
                            defaultValue={endDate}
                        />
                    </div>

                    <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition shadow-sm ml-2">
                        Filter
                    </button>

                    {(query || actionFilter || startDate || endDate) && (
                        <a href="/admin/audit-logs" className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition underline">
                            Reset
                        </a>
                    )}
                </div>
            </form>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-50 border-b border-gray-100 text-xs uppercase text-gray-500 font-semibold tracking-wider">
                            <th className="px-6 py-4">Time</th>
                            <th className="px-6 py-4">User</th>
                            <th className="px-6 py-4">Action</th>
                            <th className="px-6 py-4">Entity</th>
                            <th className="px-6 py-4">Details</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {logs.map((log: any) => (
                            <tr key={log.id} className="hover:bg-gray-50/50 transition">
                                <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">
                                    {new Date(log.createdAt).toLocaleString('en-GB')}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-col">
                                        <span className="text-sm font-medium text-gray-800">{log.userName}</span>
                                        <span className="text-xs text-gray-400">{log.userRole}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium uppercase tracking-wide
                                        ${log.action === 'CREATE' ? 'bg-green-100 text-green-700' : ''}
                                        ${log.action === 'UPDATE' ? 'bg-amber-100 text-amber-700' : ''}
                                        ${log.action === 'DELETE' ? 'bg-red-100 text-red-700' : ''}
                                        ${log.action === 'TOGGLE' ? 'bg-blue-100 text-blue-700' : ''}
                                    `}>
                                        {log.action}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-col">
                                        <span className="text-sm text-gray-700">{log.entityName}</span>
                                        <span className="text-xs text-gray-400">{log.entityType}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate" title={log.details}>
                                    {log.details}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {logs.length === 0 && (
                    <div className="text-center py-12 text-gray-400">
                        No logs found matching criteria.
                    </div>
                )}
            </div>
        </div>
    );
}

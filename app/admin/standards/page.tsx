
import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import Link from 'next/link';
import { MapPin, ArrowRight, ClipboardList, Plus } from 'lucide-react';
import ToggleStatus from '@/app/ui/ToggleStatus';
import { toggleAreaStatus } from '@/app/actions/toggle-status';
import Pagination from '@/app/ui/Pagination';
import StandardsFilters from './StandardsFilters';

export default async function StandardsPage({
    searchParams,
}: {
    searchParams?: Promise<{
        query?: string;
        department?: string;
        page?: string;
    }>;
}) {
    const session = await auth();
    const user = session?.user as any;
    const userDept = user?.department;
    const userRole = user?.role;

    // Resolve params
    const resolvedParams = await searchParams;
    const query = resolvedParams?.query || '';
    const departmentFilter = resolvedParams?.department || '';
    const currentPage = Number(resolvedParams?.page) || 1;
    const itemsPerPage = 12;

    // Base Condition: Role-based Access
    let whereClause: any = (userRole === 'QA' || userRole === 'ADMIN')
        ? {}
        : { department: userDept };

    // Apply Filters
    const AND_CONDITIONS = [];

    // 1. Department Filter (If allowed)
    if (departmentFilter && (userRole === 'QA' || userRole === 'ADMIN')) {
        AND_CONDITIONS.push({ department: departmentFilter });
    } else if (userRole !== 'QA' && userRole !== 'ADMIN') {
        // Enforce own department again (redundant but safe)
        AND_CONDITIONS.push({ department: userDept });
    }

    // 2. Search Query (Area Name OR Standard Location/Name)
    if (query) {
        AND_CONDITIONS.push({
            OR: [
                { name: { contains: query, mode: 'insensitive' } },
                {
                    standards: {
                        some: {
                            locationName: { contains: query, mode: 'insensitive' }
                        }
                    }
                }
            ]
        });
    }

    if (AND_CONDITIONS.length > 0) {
        whereClause = { ...whereClause, AND: AND_CONDITIONS };
    }

    // Pagination
    const totalCount = await prisma.cleaningArea.count({ where: whereClause });
    const totalPages = Math.ceil(totalCount / itemsPerPage);

    const areas = await prisma.cleaningArea.findMany({
        where: whereClause,
        include: { _count: { select: { standards: true } } },
        orderBy: [{ sequenceNumber: 'asc' }, { name: 'asc' }],
        skip: (currentPage - 1) * itemsPerPage,
        take: itemsPerPage,
    });

    // Fetch Departments for Filter (Only needed for QA/Admin)
    let departments: { id: string; name: string }[] = [];
    if (userRole === 'QA' || userRole === 'ADMIN') {
        departments = await prisma.department.findMany({
            orderBy: { name: 'asc' },
            select: { id: true, name: true }
        });
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <ClipboardList className="w-6 h-6" />
                    Cleaning Standards
                </h2>

                <div className="flex flex-col md:flex-row items-center gap-3 w-full md:w-auto">
                    {/* Search & Filter for Everyone (Dept filter restricted to QA/Admin) */}
                    <StandardsFilters
                        departments={departments}
                        showDepartmentFilter={userRole === 'QA' || userRole === 'ADMIN'}
                    />

                    {(userRole === 'DCC' || userRole === 'MANAGER' || userRole === 'ADMIN') && (
                        <Link
                            href="/admin/areas/create"
                            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition shadow-sm whitespace-nowrap"
                        >
                            <Plus className="w-5 h-5" />
                            New Area
                        </Link>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {areas.map(area => (
                    <div key={area.id} className={`bg-white/80 backdrop-blur-sm p-6 rounded-xl border shadow-sm transition-all group relative overflow-hidden ${!area.isActive ? 'border-gray-200 opacity-75 grayscale-[0.5]' : 'border-white/50 hover:shadow-md'}`}>

                        <Link href={`/admin/areas/${area.id}?source=standards`} className="block">
                            <div className="flex items-center gap-4 mb-4 relative z-10 pr-12">
                                <div className={`p-3 rounded-lg transition shadow-sm ${!area.isActive ? 'bg-gray-100 text-gray-400' : 'bg-blue-50 text-blue-600 group-hover:bg-blue-100'}`}>
                                    <MapPin className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
                                        {area.name}
                                        {!area.isActive && <span className="text-[10px] bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">Inactive</span>}
                                    </h3>
                                    <p className="text-xs text-gray-500 uppercase tracking-wider">{area.department}</p>
                                </div>
                            </div>

                            <div className="flex justify-between items-end relative z-10 border-t border-gray-100 pt-4 mt-2">
                                <div className="flex flex-col">
                                    <span className="text-[10px] text-gray-400 uppercase font-semibold">Standards</span>
                                    <span className="text-xl font-bold text-gray-700">{area._count.standards} <span className="text-sm font-normal text-gray-400">items</span></span>
                                </div>
                                <div className="text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0 transform duration-300">
                                    <ArrowRight className="w-5 h-5" />
                                </div>
                            </div>
                        </Link>

                        {/* Toggle Button for QA/Admin */}
                        {(userRole === 'QA' || userRole === 'ADMIN') && (
                            <div className="absolute top-4 right-4 z-20">
                                <ToggleStatus
                                    id={area.id}
                                    initialStatus={area.isActive}
                                    type="area"
                                    onToggle={toggleAreaStatus}
                                />
                            </div>
                        )}
                    </div>
                ))}
                {areas.length === 0 && (
                    <div className="col-span-full text-center py-16 text-gray-500 bg-white/50 rounded-2xl border border-dashed border-gray-300">
                        <MapPin className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                        <p className="text-lg font-medium text-gray-600">No Areas Found</p>
                        <p className="text-sm">
                            {query ? `No match for "${query}"` : `There are no cleaning areas assigned to your department (${userDept}).`}
                        </p>
                    </div>
                )}
            </div>

            {/* Pagination Footer */}
            <Pagination totalPages={totalPages} />
        </div>
    );
}

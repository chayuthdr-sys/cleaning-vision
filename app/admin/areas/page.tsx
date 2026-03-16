import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import Link from 'next/link';
import { Plus, MapPin } from 'lucide-react';
// import Navbar from '@/app/ui/Navbar';

import Pagination from '@/app/ui/Pagination';
import StandardsFilters from '../standards/StandardsFilters';

export default async function CleaningAreasPage({
    searchParams,
}: {
    searchParams?: Promise<{
        query?: string;
        department?: string;
        page?: string;
    }>;
}) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    const userDept = (session?.user as any)?.department;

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

    // 1. Department Filter (Only for QA/Admin if selected)
    if (departmentFilter && (userRole === 'QA' || userRole === 'ADMIN')) {
        AND_CONDITIONS.push({ department: departmentFilter });
    } else if (userRole !== 'QA' && userRole !== 'ADMIN') {
        // Enforce own department constraint
        AND_CONDITIONS.push({ department: userDept });
    }

    // 2. Search Query (Area Name OR Standard Item Name)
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
                <h2 className="text-2xl font-bold text-gray-800">Cleaning Areas</h2>

                <div className="flex flex-col md:flex-row items-center gap-3 w-full md:w-auto">
                    {/* Reuse StandardsFilters for search/dept filtering */}
                    <StandardsFilters
                        departments={departments}
                        showDepartmentFilter={userRole === 'QA' || userRole === 'ADMIN'}
                    />

                    <Link
                        href="/admin/areas/create"
                        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition shadow-sm whitespace-nowrap"
                    >
                        <Plus className="w-5 h-5" />
                        New Area
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {areas.map(area => (
                    <Link key={area.id} href={`/admin/areas/${area.id}`}>
                        <div className={`bg-white/80 backdrop-blur-sm p-6 rounded-xl border shadow-sm hover:shadow-md transition-all group ${!area.isActive ? 'border-gray-200 opacity-75 grayscale-[0.5]' : 'border-white/50'}`}>
                            <div className="flex items-center gap-3 mb-4">
                                <div className={`p-3 rounded-lg transition flex items-center justify-center font-bold text-lg min-w-[3rem] ${!area.isActive ? 'bg-gray-100 text-gray-400' : 'bg-blue-50 text-blue-600 group-hover:bg-blue-100'}`}>
                                    {area.sequenceNumber > 0 ? `#${area.sequenceNumber}` : <MapPin className="w-6 h-6" />}
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
                                        {area.name}
                                        {!area.isActive && <span className="text-[10px] bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">Inactive</span>}
                                    </h3>
                                    <p className="text-xs text-gray-500 uppercase">{area.department}</p>
                                </div>
                            </div>
                            <div className="flex justify-between items-center text-sm text-gray-600">
                                <span>Total Items:</span>
                                <span className="font-bold bg-gray-100 px-2 py-0.5 rounded-full">{area._count.standards}</span>
                            </div>
                        </div>
                    </Link>
                ))}
                {areas.length === 0 && (
                    <div className="col-span-full text-center py-12 text-gray-500 bg-white/50 rounded-xl border border-dashed border-gray-300">
                        <MapPin className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                        <p className="font-medium">No cleaning areas found</p>
                        <p className="text-sm text-gray-400 mt-1">
                            {query ? `No match for "${query}"` : "Try creating a new area."}
                        </p>
                    </div>
                )}
            </div>

            {/* Pagination */}
            <Pagination totalPages={totalPages} />
        </div>
    );
}

import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import Link from 'next/link';
import { Building2, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { deleteDepartment } from '@/app/lib/actions';
import DeleteDepartmentButton from './DeleteDepartmentButton';

export default async function DepartmentsPage() {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    // Auth Check
    if (userRole !== 'QA' && userRole !== 'ADMIN') {
        return <div className="p-10 text-center text-gray-500">Access Denied</div>;
    }

    const departments = await prisma.department.findMany({
        orderBy: { name: 'asc' }
    });

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Departments</h1>
                    <p className="text-gray-500 text-sm">Manage organization departments</p>
                </div>
                <Link
                    href="/admin/departments/create"
                    className="px-4 py-2 bg-teal-600 text-white rounded-xl shadow-lg shadow-teal-200 hover:bg-teal-700 transition-all flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" />
                    New Department
                </Link>
            </div>

            <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50/50 border-b border-gray-100">
                        <tr>
                            <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                            <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Description</th>
                            <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {departments.length === 0 ? (
                            <tr>
                                <td colSpan={3} className="p-8 text-center text-gray-400">
                                    No departments found. Create one to get started.
                                </td>
                            </tr>
                        ) : (
                            departments.map((dept) => (
                                <tr key={dept.id} className="hover:bg-blue-50/50 transition-colors group">
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-teal-50 text-teal-600 rounded-lg group-hover:bg-white group-hover:shadow-sm transition-all">
                                                <Building2 className="w-5 h-5" />
                                            </div>
                                            <span className="font-semibold text-gray-700">{dept.name}</span>
                                        </div>
                                    </td>
                                    <td className="p-4 text-gray-500 text-sm max-w-md truncate">
                                        {dept.description || '-'}
                                    </td>
                                    <td className="p-4 text-right">
                                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Link
                                                href={`/admin/departments/${dept.id}/edit`}
                                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                            >
                                                <Pencil className="w-4 h-4" />
                                            </Link>
                                            <DeleteDepartmentButton id={dept.id} />
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

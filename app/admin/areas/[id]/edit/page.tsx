import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import { updateCleaningArea } from '@/app/lib/actions';
import Link from 'next/link';
import { ArrowLeft, Save } from 'lucide-react';
import { redirect } from 'next/navigation';

import EditAreaForm from './EditAreaForm';

export default async function EditAreaPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    // ... (redirect check kept)
    if (userRole !== 'DCC' && userRole !== 'ADMIN' && userRole !== 'QA' && userRole !== 'MANAGER') {
        redirect('/admin/areas');
    }

    const { id } = await params;
    const area = await prisma.cleaningArea.findUnique({
        where: { id }
    });

    if (!area) return <div>Area not found</div>;

    const departmentsList = await prisma.department.findMany({
        select: { name: true }
    });
    const departments = departmentsList.map(d => d.name);
    // User Dept
    const userDept = (session?.user as any)?.department;

    return (
        <div className="max-w-xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <Link href={`/admin/areas/${id}`} className="p-2 hover:bg-white rounded-full transition">
                    <ArrowLeft className="w-5 h-5 text-gray-600" />
                </Link>
                <h2 className="text-2xl font-bold text-gray-800">Edit Cleaning Area</h2>
            </div>

            <EditAreaForm
                area={area}
                menuDepartments={departments}
                userRole={userRole}
                userDept={userDept}
            />
        </div>
    );
}

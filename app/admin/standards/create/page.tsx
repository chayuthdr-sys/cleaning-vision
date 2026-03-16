import { ClipboardList } from 'lucide-react';
import StandardForm from '../standard-form';
import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma'; // Added prisma

export const dynamic = 'force-dynamic'; // Prevent caching of dept list

export default async function CreateStandardPage() {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    const userDept = (session?.user as any)?.department;

    // Pass fixed department if Manager
    const fixedDept = userRole === 'MANAGER' ? userDept : undefined;

    // Fetch Departments for Dropdown
    const departments = await prisma.department.findMany({
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
    });

    return (
        <main className="w-full max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <h1 className="text-2xl font-bold flex items-center gap-2">
                    <ClipboardList className="w-6 h-6" /> Add New Standard
                </h1>
            </div>
            <StandardForm
                fixedDepartment={fixedDept}
                departments={departments}
            />
        </main>
    );
}

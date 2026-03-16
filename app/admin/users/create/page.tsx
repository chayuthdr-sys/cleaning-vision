import UserForm from '@/app/admin/users/user-form';
import { Users } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma'; // Added import

export const dynamic = 'force-dynamic';

export default async function CreateUserPage() { // Removed export default async function... just to match clean structure or keep default? keeping default.
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    const userDept = (session?.user as any)?.department;

    const fixedDept = (userRole === 'MANAGER' || userRole === 'DCC') ? userDept : undefined;

    // Fetch Data
    const departments = await prisma.department.findMany({
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
    });

    return (
        <div className="w-full">
            <div className="flex w-full items-center justify-between mb-8">
                <h1 className="text-2xl font-bold flex items-center gap-2">
                    <Users className="w-6 h-6" /> Create User
                </h1>
            </div>
            <UserForm
                fixedDepartment={fixedDept}
                departments={departments}
                currentUserRole={userRole}
            />
        </div>
    );
}



import UserForm from '@/app/admin/users/user-form';
import { prisma } from '@/app/lib/prisma';
import { Users } from 'lucide-react';
import { notFound } from 'next/navigation';
import { auth } from '@/auth';

export const dynamic = 'force-dynamic';

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    const userDept = (session?.user as any)?.department;
    const fixedDept = (userRole === 'MANAGER' || userRole === 'DCC') ? userDept : undefined;

    // Resolve both async calls
    const resolvedParams = await params;

    const id = resolvedParams.id;

    const user = await prisma.user.findUnique({
        where: { id },
    });

    const departments = await prisma.department.findMany({
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
    });

    if (!user) {
        notFound();
    }

    return (
        <div className="w-full">
            <div className="flex w-full items-center justify-between mb-8">
                <h1 className="text-2xl font-bold flex items-center gap-2">
                    <Users className="w-6 h-6" /> Edit User
                </h1>
            </div>
            <UserForm
                user={user}
                fixedDepartment={fixedDept}
                departments={departments}
                currentUserRole={userRole}
            />
        </div>
    );
}


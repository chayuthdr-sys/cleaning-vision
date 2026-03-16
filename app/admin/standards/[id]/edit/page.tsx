import { updateStandard } from '@/app/lib/actions';
import { ClipboardList } from 'lucide-react';
import { prisma } from '@/app/lib/prisma';
import StandardForm from '../../standard-form';
import { notFound } from 'next/navigation';
import { auth } from '@/auth';

export const dynamic = 'force-dynamic';

export default async function EditStandardPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    const userDept = (session?.user as any)?.department;
    const fixedDept = userRole === 'MANAGER' ? userDept : undefined;

    const [resolvedParams, departments] = await Promise.all([
        params,
        prisma.department.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
    ]);
    const id = resolvedParams.id;
    const standard = await prisma.standard.findUnique({
        where: { id }
    });

    if (!standard) notFound();

    return (
        <main className="w-full max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <h1 className="text-2xl font-bold flex items-center gap-2">
                    <ClipboardList className="w-6 h-6" /> Edit Standard
                </h1>
            </div>
            <StandardForm
                standard={standard}
                fixedDepartment={fixedDept}
                departments={departments}
            />
        </main>
    );
}

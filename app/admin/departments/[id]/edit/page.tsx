import { updateDepartment } from '@/app/lib/actions';
import DepartmentForm from '../../DepartmentForm';
import { prisma } from '@/app/lib/prisma';
import { notFound } from 'next/navigation';

export default async function EditDepartmentPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    // Fetch Dept
    const department = await prisma.department.findUnique({
        where: { id }
    });

    if (!department) {
        notFound();
    }

    // Bind ID to update action
    const updateAction = updateDepartment.bind(null, id);

    return (
        <DepartmentForm
            title="Edit Department"
            initialData={department}
            action={updateAction}
        />
    );
}

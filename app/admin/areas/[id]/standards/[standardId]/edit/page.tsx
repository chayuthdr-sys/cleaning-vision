import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import StandardItemForm from '../../../../StandardItemForm';

export default async function EditStandardPage({ params }: { params: Promise<{ id: string; standardId: string }> }) {
    const { id: areaId, standardId } = await params;
    const session = await auth();

    // Verify ownership/existence
    const standard = await prisma.standard.findUnique({
        where: { id: standardId }
    });

    if (!standard) {
        return <div>Standard not found</div>;
    }

    if (standard.cleaningAreaId !== areaId) {
        return <div>Standard does not belong to this area</div>;
    }

    return (
        <div className="max-w-2xl mx-auto">
            <Link href={`/admin/areas/${areaId}`} className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6 transition">
                <ArrowLeft className="w-4 h-4" /> Back to Area
            </Link>

            <h2 className="text-2xl font-bold text-gray-800 mb-6">Edit Standard Item</h2>

            <StandardItemForm areaId={areaId} initialData={standard} department={standard.department} />
        </div>
    );
}

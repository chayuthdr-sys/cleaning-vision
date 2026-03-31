import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import StandardItemForm from '../../../StandardItemForm';
import { prisma } from '@/app/lib/prisma';


export default async function CreateItemPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: areaId } = await params;

    return (
        <div className="max-w-2xl mx-auto">
            <Link href={`/admin/areas/${areaId}`} className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6 transition">
                <ArrowLeft className="w-4 h-4" /> Back to Area
            </Link>

            <h2 className="text-2xl font-bold text-gray-800 mb-6">Add Standard Item</h2>
            <StandardItemForm_Wrapper areaId={areaId} />
        </div>
    );
}

// Helper to fetch department as it is an async server component
async function StandardItemForm_Wrapper({ areaId }: { areaId: string }) {
    const area = await prisma.cleaningArea.findUnique({
        where: { id: areaId },
        select: { department: true }
    });
    return <StandardItemForm areaId={areaId} department={area?.department || ''} />;
}

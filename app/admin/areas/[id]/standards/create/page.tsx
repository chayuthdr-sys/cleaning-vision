import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import StandardItemForm from '../../../StandardItemForm';

export default async function CreateItemPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: areaId } = await params;

    return (
        <div className="max-w-2xl mx-auto">
            <Link href={`/admin/areas/${areaId}`} className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6 transition">
                <ArrowLeft className="w-4 h-4" /> Back to Area
            </Link>

            <h2 className="text-2xl font-bold text-gray-800 mb-6">Add Standard Item</h2>

            <StandardItemForm areaId={areaId} />
        </div>
    );
}

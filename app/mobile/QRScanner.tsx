'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Scan, X } from 'lucide-react';

export default function QRScanner() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const currentAreaId = searchParams.get('areaId');

    return (
        <div className="flex gap-2">
            {currentAreaId && (
                <button
                    onClick={() => router.push('/mobile')}
                    className="flex items-center gap-2 bg-red-100 text-red-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-200 transition"
                >
                    <X className="w-4 h-4" /> Clear Filter
                </button>
            )}

            <button
                onClick={() => router.push('/mobile/scan')}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition shadow-sm"
            >
                <Scan className="w-4 h-4" /> Scan QR
            </button>
        </div>
    );
}

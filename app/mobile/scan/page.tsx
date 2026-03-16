import FullScanner from './FullScanner';
import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function ScanPage() {
    return (
        <div className="fixed inset-0 bg-black z-[9999] flex flex-col h-screen w-screen overflow-hidden">
            <Suspense fallback={
                <div className="flex-1 flex flex-col items-center justify-center text-white gap-4">
                    <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                    <p>Loading Scanner...</p>
                </div>
            }>
                <FullScanner />
            </Suspense>
        </div>
    );
}

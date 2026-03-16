import { prisma } from '@/app/lib/prisma';
import QRCode from 'react-qr-code';
import PrintButton from './PrintButton';
import Link from 'next/link'; // [NEW]
import { ArrowLeft } from 'lucide-react'; // [NEW]

export default async function PrintQRPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const area = await prisma.cleaningArea.findUnique({
        where: { id },
    });

    if (!area) return <div className="p-10 text-center text-red-500 font-bold">Area Not Found</div>;

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-white p-8 relative print:min-h-0 print:h-[90vh] print:p-0 print:flex print:items-center print:justify-center">
            {/* Top Back Button (Mobile Friendly) */}
            <div className="absolute top-4 left-4 print:hidden">
                <Link
                    href={`/admin/areas/${area.id}`}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition font-medium"
                >
                    <ArrowLeft className="w-6 h-6" /> Back
                </Link>
            </div>

            <div className="border border-gray-900 p-8 rounded-xl flex flex-col items-center gap-6 max-w-md w-full text-center print:border-none print:p-0">
                <h1 className="text-2xl font-bold text-gray-900 uppercase tracking-widest">{area.name}</h1>
                <p className="text-sm text-gray-500 font-mono -mt-4">{area.department}</p>

                <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg bg-white/50">
                    <QRCode
                        value={area.id}
                        size={256}
                        level="H" // High Error Correction
                    />
                </div>

                <div className="space-y-1">
                    <p className="text-xs text-gray-400 uppercase tracking-widest">Scan to View Tasks</p>
                    <p className="text-[10px] text-gray-300 font-mono">{area.id}</p>
                </div>
            </div>

            <div className="mt-8 flex gap-4 print:hidden">
                <Link
                    href={`/admin/areas/${area.id}`}
                    className="flex items-center gap-2 bg-gray-100 text-gray-700 px-6 py-3 rounded-full font-bold hover:bg-gray-200 transition"
                >
                    <ArrowLeft className="w-5 h-5" /> Back
                </Link>
                <PrintButton />
            </div>

            <style>{`
                @media print {
                    @page { margin: 0; }
                    body { margin: 0; padding: 0; }
                    .print\\:hidden { display: none !important; }
                    .print\\:border-none { border: none !important; }
                    .print\\:p-0 { padding: 0 !important; }
                    .print\\:h-auto { height: auto !important; min-height: 0 !important; }
                    .print\\:overflow-visible { overflow: visible !important; }
                }
            `}</style>
        </div>
    );
}

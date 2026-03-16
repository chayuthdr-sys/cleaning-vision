import { auth } from '@/auth';
import { prisma } from '@/app/lib/prisma';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2, Calendar, FileText, ImageIcon, Pencil } from 'lucide-react';
import { deleteCleaningArea, deleteStandardItem } from '../../../lib/actions';
import DeleteButton from '@/app/ui/DeleteButton';
import Image from 'next/image';



import ToggleStatus from '@/app/ui/ToggleStatus';
import { toggleAreaStatus, toggleStandardStatus } from '@/app/actions/toggle-status';
import QRCode from 'react-qr-code'; // [NEW] Import QR Code
import { Printer } from 'lucide-react'; // [NEW] Import Printer Icon

export default async function AreaDetailsPage({
    params,
    searchParams
}: {
    params: Promise<{ id: string }>,
    searchParams?: Promise<{ source?: string }>
}) {
    const session = await auth();
    const { id } = await params;
    const userRole = (session?.user as any)?.role;
    const canToggle = userRole === 'QA' || userRole === 'ADMIN' || userRole === 'DCC' || userRole === 'MANAGER';

    // Handle dynamic back link
    const resolvedSearchParams = await searchParams;
    const source = resolvedSearchParams?.source;
    const backLink = source === 'standards' ? '/admin/standards' : '/admin/areas';

    const area = await prisma.cleaningArea.findUnique({
        where: { id },
        include: { standards: { orderBy: [{ sequenceNumber: 'asc' }, { locationName: 'asc' }] } }
    });

    if (!area) return <div>Area not found</div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link href={backLink} className="p-2 hover:bg-white rounded-full transition">
                    <ArrowLeft className="w-5 h-5 text-gray-600" />
                </Link>
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        {area.name}
                        {!area.isActive && <span className="text-xs bg-gray-200 text-gray-500 px-2 py-0.5 rounded font-bold uppercase">Inactive</span>}
                    </h2>
                    <p className="text-sm text-gray-500">{area.department} Department</p>
                </div>
                <div className="ml-auto flex items-center gap-3">
                    {canToggle && (
                        <div className="mr-2">
                            <ToggleStatus
                                id={area.id}
                                initialStatus={area.isActive}
                                type="area"
                                onToggle={toggleAreaStatus}
                            />
                        </div>
                    )}
                    <Link
                        href={`/admin/areas/${area.id}/edit`}
                        className="bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 hover:border-gray-300 transition shadow-sm flex items-center gap-2"
                    >
                        <Pencil className="w-4 h-4" /> Edit Area
                    </Link>
                    <DeleteButton
                        action={deleteCleaningArea.bind(null, area.id)}
                        label="Delete Area"
                        prompt={`Are you sure you want to delete Area "${area.name}"? This will delete all contained standards!`}
                        className="bg-white border border-gray-200 text-red-600 px-3 py-2 rounded-lg text-sm font-medium hover:bg-red-50 hover:border-red-200 transition shadow-sm flex items-center gap-2"
                    />
                </div>
            </div>

            {/* Standards List */}
            <div className={`bg-white/60 backdrop-blur-xl rounded-xl border border-white/50 p-6 shadow-sm ${!area.isActive ? 'opacity-75 grayscale-[0.5]' : ''}`}>
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-blue-500" />
                        Standard Items
                    </h3>
                    <div className="flex gap-2">
                        {/* [NEW] Print QR Button */}
                        <Link
                            href={`/admin/areas/${area.id}/print-qr`}
                            className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700 transition shadow-sm"
                            target="_blank" // Force new tab for printing
                        >
                            <Printer className="w-4 h-4" /> Print QR
                        </Link>

                        <Link
                            href={`/admin/areas/${area.id}/standards/create`}
                            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition shadow-sm"
                        >
                            <Plus className="w-4 h-4" /> Add Item
                        </Link>
                    </div>
                </div>

                <div className="space-y-4">
                    {area.standards.map((std) => (
                        <div key={std.id} className={`bg-white p-5 rounded-xl border shadow-sm hover:shadow-md transition flex gap-5 ${!std.isActive ? 'border-gray-200 bg-gray-50/50 opacity-75' : 'border-gray-100'}`}>
                            {/* Image Preview */}
                            <div className="w-24 h-24 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0 border border-gray-200 relative">
                                {std.standardImageUrl ? (
                                    <img src={std.standardImageUrl} alt={std.locationName} className={`w-full h-full object-cover ${!std.isActive ? 'grayscale' : ''}`} />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                                        <ImageIcon className="w-8 h-8" />
                                    </div>
                                )}
                            </div>

                            {/* Content */}
                            <div className="flex-1 flex flex-col justify-between">
                                <div>
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded border border-gray-200">
                                                {std.taskId}
                                            </span>
                                            <h4 className="text-base font-bold text-gray-900 flex items-center gap-2">
                                                {std.locationName}
                                                {!std.isActive && <span className="text-[10px] bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">Inactive</span>}
                                            </h4>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {canToggle && (
                                                <ToggleStatus
                                                    id={std.id}
                                                    initialStatus={std.isActive}
                                                    type="standard"
                                                    onToggle={toggleStandardStatus}
                                                />
                                            )}
                                            <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${std.frequency === 'Daily' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-orange-50 text-orange-700 border-orange-100'}`}>
                                                {std.frequency}
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                                        {std.description}
                                    </p>
                                </div>

                                {/* Actions Row */}
                                <div className="mt-4 pt-3 border-t border-gray-100 flex justify-end gap-3">
                                    <Link
                                        href={`/admin/areas/${area.id}/standards/${std.id}/edit`}
                                        className="flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition"
                                    >
                                        <Pencil className="w-3.5 h-3.5" /> Edit
                                    </Link>
                                    <DeleteButton
                                        action={deleteStandardItem.bind(null, area.id, std.id)}
                                        label="Delete"
                                        prompt={`Delete "${std.locationName}"?`}
                                        className="flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg transition"
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                    {area.standards.length === 0 && (
                        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-200">
                            <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3 text-gray-400">
                                <FileText className="w-6 h-6" />
                            </div>
                            <p className="text-gray-500 font-medium">No items yet</p>
                            <p className="text-gray-400 text-sm mt-1">Add your first standard item to this area.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

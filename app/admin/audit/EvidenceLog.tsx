'use client';

import { useState, useTransition } from 'react';
import { Eye, X, Image as ImageIcon, Trash2 } from 'lucide-react';
import { deleteMonthlyAudit } from '@/app/lib/actions';

export default function EvidenceLog({ audits, currentUserId, userRole }: { audits: any[], currentUserId?: string, userRole?: string }) {
    const [selectedAudit, setSelectedAudit] = useState<any | null>(null);
    const [isPending, startTransition] = useTransition();

    const handleDelete = async (e: React.MouseEvent, auditId: string) => {
        e.stopPropagation();
        if (!confirm('Are you sure you want to delete this evidence?')) return;

        startTransition(async () => {
            const result = await deleteMonthlyAudit(auditId);
            if (!result.success) {
                alert(result.message || 'Failed to delete');
            } else {
                // Close modal if deleting the selected one (though button is in list, we might add to modal later)
                if (selectedAudit?.id === auditId) setSelectedAudit(null);
            }
        });
    };

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-sm font-bold text-gray-500 uppercase mb-4">Evidence Log ({audits.length})</h3>

            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                {audits.length === 0 ? (
                    <p className="text-gray-400 text-center py-8 text-sm">No photos uploaded yet.</p>
                ) : (
                    audits.map((audit) => {
                        const canDelete = (currentUserId && audit.managerId === currentUserId) ||
                            userRole === 'ADMIN' ||
                            userRole === 'QA';

                        return (
                            <div
                                key={audit.id}
                                onClick={() => setSelectedAudit(audit)}
                                className="flex gap-4 p-3 rounded-xl border border-gray-100 bg-gray-50 items-start cursor-pointer hover:border-blue-300 hover:bg-blue-50 transition group relative"
                            >
                                <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-200 flex-shrink-0 border border-gray-300 relative group-hover:ring-2 ring-blue-200">
                                    <img src={audit.photoUrl} alt="Evidence" className="w-full h-full object-cover" />
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                        <p className="font-bold text-gray-800 text-sm group-hover:text-blue-700">{audit.task.locationName}</p>
                                        {canDelete && (
                                            <button
                                                disabled={isPending}
                                                onClick={(e) => handleDelete(e, audit.id)}
                                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition opacity-0 group-hover:opacity-100"
                                                title="Delete Evidence"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-500 mb-1">{audit.task.taskId}</p>
                                    <p className="text-[10px] text-gray-400 flex items-center gap-1">
                                        {new Date(audit.createdAt).toLocaleString()}
                                        <span className="bg-blue-100 text-blue-600 px-1 rounded text-[9px] font-bold opacity-0 group-hover:opacity-100 transition">View</span>
                                    </p>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Comparison Modal */}
            {selectedAudit && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setSelectedAudit(null)}>
                    <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>

                        {/* Header */}
                        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <div>
                                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                    <ImageIcon className="w-5 h-5 text-blue-600" />
                                    Evidence Comparison
                                </h3>
                                <p className="text-xs text-gray-500">{selectedAudit.task.taskId} - {selectedAudit.task.locationName}</p>
                            </div>
                            <button onClick={() => setSelectedAudit(null)} className="p-2 hover:bg-gray-200 rounded-full transition">
                                <X className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        {/* Comparison Content */}
                        <div className="flex-1 overflow-y-auto p-6 bg-gray-50/30">
                            <div className="flex flex-col md:flex-row gap-6 h-full">
                                {/* Standard */}
                                <div className="flex-1 flex flex-col">
                                    <div className="p-2 text-center text-xs font-bold text-gray-500 uppercase tracking-wider bg-gray-100 rounded-t-xl">Standard</div>
                                    <div className="flex-1 bg-gray-200 rounded-b-xl overflow-hidden border border-gray-100 flex items-center justify-center relative min-h-[300px]">
                                        {selectedAudit.task.standardImageUrl ? (
                                            <img
                                                src={selectedAudit.task.standardImageUrl}
                                                alt="Standard"
                                                className="absolute inset-0 w-full h-full object-contain"
                                            />
                                        ) : (
                                            <span className="text-gray-400 text-sm">No Standard Image</span>
                                        )}
                                    </div>
                                </div>

                                {/* Actual */}
                                <div className="flex-1 flex flex-col">
                                    <div className="p-2 text-center text-xs font-bold text-blue-600 uppercase tracking-wider bg-blue-50 rounded-t-xl">Your Evidence</div>
                                    <div className="flex-1 bg-gray-100 rounded-b-xl overflow-hidden border border-gray-100 flex items-center justify-center relative min-h-[300px]">
                                        <img
                                            src={selectedAudit.photoUrl}
                                            alt="Actual"
                                            className="absolute inset-0 w-full h-full object-contain"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 text-sm text-gray-600 bg-blue-50/50 p-4 rounded-xl border border-blue-50">
                                <span className="font-bold text-blue-800">Note:</span> Ensure your evidence clearly matches the standard shown on the left.
                            </div>
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
}

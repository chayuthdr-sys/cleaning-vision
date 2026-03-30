'use client';

import { useState } from 'react';
import { approveMonthlyClosing } from '@/app/lib/actions';
import { CheckCircle, AlertOctagon, Loader2, ShieldCheck } from 'lucide-react';
import { useFormStatus } from 'react-dom';

export default function ApprovalSection({
    monthYear,
    status,
    evidenceCount,
    missedCount = 0
}: {
    monthYear: string,
    status: string,
    evidenceCount: number,
    missedCount?: number
}) {
    const [year, month] = monthYear.split('-').map(Number);
    const isFutureMonth = new Date(year, month - 1, 1) > new Date();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleApprove = async () => {
        if (isFutureMonth) {
            setError('Cannot approve a future month.');
            return;
        }
        if (!confirm('Are you sure you want to approve this month? This action cannot be undone.')) return;

        setLoading(true);
        setError(null);

        try {
            const result = await approveMonthlyClosing(monthYear);
            if (!result.success) {
                setError(result.message || 'Failed to approve');
            }
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    if (status === 'Approved') {
        return (
            <div className="text-center py-8">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ShieldCheck className="w-10 h-10 text-green-600" />
                </div>
                <h4 className="text-xl font-bold text-gray-800">Approved</h4>
                <p className="text-gray-500">This month is closed.</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="space-y-4">
                <StatusItem
                    label="Evidence Collected (Optional)"
                    isValid={true}
                    text={evidenceCount > 0 ? `${evidenceCount} photos` : 'No photos yet'}
                />

                <StatusItem
                    label="Missed/Failed Tasks"
                    isValid={missedCount === 0}
                    text={missedCount === 0 ? "0 Tasks" : `${missedCount} Tasks`}
                />
            </div>

            {error && (
                <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm flex items-center gap-2">
                    <AlertOctagon className="w-4 h-4 flex-shrink-0" />
                    {error}
                </div>
            )}

            <button
                onClick={handleApprove}
                disabled={loading || missedCount > 0 || isFutureMonth}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition flex items-center justify-center gap-2 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                Approve Monthly Closing
            </button>
            {isFutureMonth ? (
                <p className="text-xs text-center text-orange-500 mt-1 font-medium italic">
                    ⚠️ ยังไม่สามารถปิดยอดล่วงหน้าได้
                </p>
            ) : (
                <p className="text-xs text-center text-gray-400">
                    Action requires <strong>0 Missed Tasks</strong>
                </p>
            )}
        </div>
    );
}

function StatusItem({ label, isValid, text }: { label: string, isValid: boolean, text: string }) {
    return (
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
            <span className="text-sm font-medium text-gray-600">{label}</span>
            <div className="flex items-center gap-2">
                <span className={`text-sm font-bold ${isValid ? 'text-green-600' : 'text-red-500'}`}>
                    {text}
                </span>
                {isValid ? (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                ) : (
                    <AlertOctagon className="w-4 h-4 text-red-400" />
                )}
            </div>
        </div>
    );
}

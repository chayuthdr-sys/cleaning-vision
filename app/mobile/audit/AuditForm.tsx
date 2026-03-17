'use client';

import { useState, useMemo } from 'react';
import { submitMonthlyAudit } from '@/app/lib/actions';
import { Upload, CheckCircle, Smartphone, XCircle, Camera } from 'lucide-react';
import CameraCapture from '@/app/components/CameraCapture';

export default function AuditForm({
    standards,
    selectedMonthStr
}: {
    standards: any[],
    selectedMonthStr?: string
}) {
    // AuditForm is now used for "Append" mode only (Evidence Collection)
    const [selectedTaskId, setSelectedTaskId] = useState<string>("");
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Group and Sort Standards
    const groupedStandards = useMemo(() => {
        const groups: Record<string, any[]> = {};

        standards.forEach(s => {
            const areaName = s.cleaningArea?.name || 'Unassigned';
            if (!groups[areaName]) groups[areaName] = [];
            groups[areaName].push(s);
        });

        // Sort areas by sequence number of the area? 
        // We might not have area seq here easily unless standards include cleaningArea.sequenceNumber
        // Let's assume standards include cleaningArea based on page.tsx query
        // "standards" comes from findMany include cleaningArea.

        const sortedAreaNames = Object.keys(groups).sort((a, b) => {
            const seqA = groups[a][0]?.cleaningArea?.sequenceNumber || 0;
            const seqB = groups[b][0]?.cleaningArea?.sequenceNumber || 0;
            return seqA - seqB; // Low to High
        });

        const result: { areaName: string, items: any[] }[] = [];

        sortedAreaNames.forEach(name => {
            // Sort items within area by sequenceNumber
            const items = groups[name].sort((a, b) => a.sequenceNumber - b.sequenceNumber);
            result.push({ areaName: name, items });
        });

        return result;
    }, [standards]);

    const handlePhotoCapture = (capturedFile: File) => {
        setFile(capturedFile);
        setPreview(URL.createObjectURL(capturedFile));
    };

    const handleSubmit = async () => {
        if (!selectedTaskId || !file) return;

        setLoading(true);
        setError(null);

        const formData = new FormData();
        formData.append('taskId', selectedTaskId);
        formData.append('photo', file);

        let dateToSend = new Date().toISOString().slice(0, 10);
        if (selectedMonthStr) {
            dateToSend = `${selectedMonthStr}-01`;
        }
        formData.append('date', dateToSend);

        try {
            await submitMonthlyAudit(formData);
            setSuccess(true);
        } catch (e: any) {
            setError(e.message || "Failed to submit audit");
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="text-center p-8 bg-white rounded-xl shadow-sm border border-green-100 flex flex-col items-center animate-in fade-in zoom-in duration-300">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-800">Evidence Saved!</h2>
                <p className="text-gray-500 mb-6">Your photo has been added to the monthly log.</p>
                <button
                    onClick={() => {
                        setSuccess(false);
                        setFile(null);
                        setPreview(null);
                        setSelectedTaskId("");
                    }}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition"
                >
                    Add More Evidence
                </button>
            </div>
        );
    }

    return (
        <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm">
            <h2 className="font-bold text-gray-700 mb-4 flex items-center gap-2 text-sm uppercase tracking-wide">
                <Camera className="w-4 h-4 text-blue-500" />
                Upload Evidence
            </h2>

            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Select Point</label>
                    <select
                        className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 bg-white text-sm"
                        value={selectedTaskId}
                        onChange={(e) => setSelectedTaskId(e.target.value)}
                    >
                        <option value="">-- Choose Standard Point --</option>
                        {groupedStandards.map((group) => (
                            <optgroup key={group.areaName} label={group.areaName}>
                                {group.items.map(s => (
                                    <option key={s.id} value={s.id}>
                                        {s.sequenceNumber} - {s.locationName.replace(' (Current)', '')} ({s.taskId})
                                    </option>
                                ))}
                            </optgroup>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Photo Proof</label>
                    <div className="w-full">
                        <CameraCapture onCapture={handlePhotoCapture} initialPreview={preview} />
                    </div>
                </div>

                {error && (
                    <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2">
                        <XCircle className="w-4 h-4" />
                        {error}
                    </div>
                )}

                <button
                    onClick={handleSubmit}
                    disabled={!selectedTaskId || !file || loading}
                    className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold disabled:bg-gray-300 disabled:cursor-not-allowed shadow-md hover:shadow-lg hover:bg-blue-700 transition"
                >
                    {loading ? 'Uploading...' : 'Submit Evidence'}
                </button>
            </div>
        </div>
    );
}

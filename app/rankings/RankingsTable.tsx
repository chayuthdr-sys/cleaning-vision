'use client';

import { useState } from 'react';
import { getMonthlyEvidence } from '@/app/lib/actions';
import { CheckCircle, AlertOctagon, Eye, X, Loader2, Camera, Trophy, Image as ImageIcon } from 'lucide-react';
import clsx from 'clsx';

type RankingData = {
    department: string;
    auditCount: number;
    missedCount: number;
    status: string;
    managerName: string;
};

export default function RankingsTable({
    data,
    monthYear
}: {
    data: RankingData[],
    monthYear: string
}) {
    const [selectedDept, setSelectedDept] = useState<string | null>(null);
    const [evidence, setEvidence] = useState<any[]>([]);
    const [loadingEvidence, setLoadingEvidence] = useState(false);

    const handleViewEvidence = async (dept: string) => {
        setSelectedDept(dept);
        setLoadingEvidence(true);
        try {
            const data = await getMonthlyEvidence(monthYear, dept);
            setEvidence(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoadingEvidence(false);
        }
    };

    const closeScan = () => {
        setSelectedDept(null);
        setEvidence([]);
    };

    return (
        <>
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="bg-gray-50 border-b border-gray-100/50 text-gray-500 uppercase tracking-wider font-semibold text-xs">
                            <th className="px-6 py-4 rounded-tl-2xl">อันดับ</th>
                            <th className="px-6 py-4">แผนก</th>
                            <th className="px-6 py-4">ผู้จัดการ</th>
                            <th className="px-6 py-4 text-center">สถานะ</th>
                            <th className="px-6 py-4 text-center">หลักฐาน (Optional)</th>
                            <th className="px-6 py-4 text-center rounded-tr-2xl">งานที่ขาดส่ง</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {data.map((row, index) => {
                            // ... rank icon logic ...
                            let rankIcon = <span className="text-gray-400 font-mono">#{index + 1}</span>;
                            if (index === 0) rankIcon = <Trophy className="w-5 h-5 text-yellow-500" />;
                            if (index === 1) rankIcon = <span className="font-bold text-gray-500">2nd</span>;
                            if (index === 2) rankIcon = <span className="font-bold text-orange-400">3rd</span>;

                            return (
                                <tr key={row.department} className="hover:bg-gray-50/50 transition duration-150">
                                    <td className="px-6 py-4 font-medium">{rankIcon}</td>
                                    <td className="px-6 py-4 font-bold text-gray-800">{row.department}</td>
                                    <td className="px-6 py-4 text-gray-600">
                                        {row.managerName !== '-' ? (
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                                                    {row.managerName.charAt(0)}
                                                </div>
                                                {row.managerName}
                                            </div>
                                        ) : (
                                            <span className="text-gray-300 italic">รออนุมัติ</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        {row.status === 'Approved' && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 border border-green-200">
                                                <CheckCircle className="w-3 h-3" /> อนุมัติแล้ว
                                            </span>
                                        )}
                                        {row.status === 'Missed' && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">
                                                <X className="w-3 h-3" /> เลยกำหนด
                                            </span>
                                        )}
                                        {row.status === 'Pending' && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-600 border border-gray-200">
                                                รออนุมัติ
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <button
                                            onClick={() => handleViewEvidence(row.department)}
                                            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium transition group"
                                        >
                                            <Camera className="w-4 h-4 group-hover:scale-110 transition" />
                                            {row.auditCount} Photos
                                        </button>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        {row.missedCount > 0 ? (
                                            <span className="inline-flex items-center gap-1 text-red-600 font-bold bg-red-50 px-2 py-1 rounded-md">
                                                <AlertOctagon className="w-4 h-4" /> {row.missedCount}
                                            </span>
                                        ) : (
                                            <span className="text-gray-300">-</span>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Evidence Modal */}
            {selectedDept && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                        {/* Modal Header */}
                        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <div>
                                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                    <ImageIcon className="w-5 h-5 text-blue-600" />
                                    Evidence: {selectedDept}
                                </h3>
                                <p className="text-xs text-gray-500">Month: {monthYear}</p>
                            </div>
                            <button onClick={closeScan} className="p-2 hover:bg-gray-200 rounded-full transition">
                                <X className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="flex-1 overflow-y-auto p-6 bg-gray-50/30">
                            {loadingEvidence ? (
                                <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                                    <Loader2 className="w-8 h-8 animate-spin mb-2" />
                                    Loading photos...
                                </div>
                            ) : evidence.length === 0 ? (
                                <div className="text-center py-12 text-gray-400">
                                    No evidence uploaded for this month.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-6">
                                    {evidence.map((item) => (
                                        <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row">
                                            {/* Standard Image (Left) */}
                                            <div className="w-full md:w-1/2 bg-gray-50 border-r border-gray-100 flex flex-col">
                                                <div className="p-2 border-b border-gray-100 bg-gray-100/50 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">
                                                    Standard
                                                </div>
                                                <div className="relative aspect-video bg-gray-200">
                                                    {item.task.standardImageUrl ? (
                                                        <img
                                                            src={item.task.standardImageUrl}
                                                            alt="Standard"
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex items-center justify-center h-full text-gray-400 text-xs">
                                                            No Standard Image
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Actual Evidence (Right) */}
                                            <div className="w-full md:w-1/2 flex flex-col">
                                                <div className="p-2 border-b border-gray-100 bg-blue-50/50 text-xs font-bold text-blue-600 uppercase tracking-wider text-center">
                                                    Actual Evidence
                                                </div>
                                                <div className="relative aspect-video bg-gray-100 border-b border-gray-50">
                                                    <img
                                                        src={item.photoUrl}
                                                        alt="Audit Proof"
                                                        className="w-full h-full object-contain bg-black/5"
                                                    />
                                                </div>

                                                {/* Info */}
                                                <div className="p-4 flex-1">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <h4 className="font-bold text-gray-800 text-sm">{item.task.locationName}</h4>
                                                        <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded border border-gray-200">
                                                            {item.task.taskId}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-gray-500 line-clamp-2">{item.task.description}</p>

                                                    <div className="mt-4 pt-3 border-t border-gray-50 flex justify-between items-center text-xs text-gray-400">
                                                        <span>By: {item.manager?.name || 'Unknown'}</span>
                                                        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

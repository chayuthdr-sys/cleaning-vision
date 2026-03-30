'use client';

import { useState } from 'react';
import exifr from 'exifr';
import { Upload, XCircle, CheckCircle, AlertTriangle, RefreshCw, Smartphone, Camera } from 'lucide-react';
import { submitInspection, revokeStaffLog } from './actions';
import CameraCapture from '@/app/components/CameraCapture';

export default function InspectionForm({
    taskId,
    taskName,
    areaStats,
    standardImageUrl,
    resultDescription,
    isSkippable,
    existingLog,
    isRetroactive,
    targetDate,
    hasLatePermission,
    staffLogId,
    userRole,
    isStaffCompleted,
    defaultStaffName

}: {
    taskId: string,
    taskName: string,
    areaStats: { total: number, completed: number, isComplete: boolean, areaName: string },
    standardImageUrl?: string,
    resultDescription?: string,
    isSkippable?: boolean,
    existingLog?: { photoUrl: string, timestamp: string, lateReason?: string, isSkipped?: boolean },
    isRetroactive?: boolean,
    targetDate?: string,
    hasLatePermission?: boolean,
    staffLogId?: string,
    userRole?: string,
    isStaffCompleted?: boolean,
    defaultStaffName?: string

}) {
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(existingLog?.photoUrl || null);
    const [isSkipped, setIsSkipped] = useState<boolean>(existingLog?.isSkipped || false);
    const [lateReason, setLateReason] = useState<string>(existingLog?.lateReason || "");
    const [staffName, setStaffName] = useState<string>(defaultStaffName || "");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const isUpdateMode = !!existingLog;
    const canRevoke = !!staffLogId && ['LEADER', 'MANAGER', 'QA', 'ADMIN'].includes(userRole || '');

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        setError(null);
        setFile(null);
        setLoading(true);

        try {
            const objectUrl = URL.createObjectURL(selectedFile);
            setPreview(objectUrl);

            const exifData = await exifr.parse(selectedFile);
            console.log('EXIF Data:', exifData);

            setFile(selectedFile);
        } catch (err: any) {
            setFile(selectedFile); // Allow anyway
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        if (!file && !isSkipped) {
            setError("กรุณาถ่ายรูปหรือเลือกข้ามงานหากไม่มีของ");
            return;
        }
        if (isRetroactive && !lateReason.trim()) {
            setError("กรุณาระบุเหตุผลที่ส่งล่าช้า");
            return;
        }

        setLoading(true);

        const formData = new FormData();
        formData.append('taskId', taskId);
        if (file) formData.append('photo', file);
        formData.append('isSkipped', isSkipped ? 'true' : 'false');
        if (targetDate) formData.append('date', targetDate);
        if (lateReason) formData.append('lateReason', lateReason);
        if (staffName) formData.append('staffName', staffName);

        try {
            const result = await submitInspection(formData);
            if (result.success) {
                setSuccess(true);
            } else {
                setError(result.message || "Failed to submit.");
            }
        } catch (e: any) {
            setError(e.message || "Failed to submit.");
        } finally {
            setLoading(false);
        }
    };

    const handleRevoke = async () => {
        if (!confirm('ยืนยันที่จะยกเลิกสถานะ "ทำเสร็จแล้ว" ของพนักงาน? พนักงานจะต้องส่งงานใหม่อีกครั้ง')) return;

        setLoading(true);
        try {
            await revokeStaffLog(taskId, targetDate);
            window.location.reload();
        } catch (e: any) {
            setError(e.message || "Failed to revoke.");
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="text-center p-8 bg-white rounded-xl shadow-sm border border-green-100 max-w-md mx-auto mt-4">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-gray-800">
                    {isUpdateMode ? "อัปเดตผลการตรวจแล้ว!" : "บันทึกผลการตรวจเรียบร้อย!"}
                </h2>
                <a href={`/mobile${targetDate ? `?date=${targetDate}` : ''}`} className="block mt-6 text-blue-600 underline font-medium hover:text-blue-800">กลับหน้ารายการ</a>
            </div>
        )
    }

    const isIncomplete = !areaStats.isComplete;

    return (
        <div className="p-4 bg-white rounded shadow-md max-w-md mx-auto mt-4">
            <h3 className="text-lg font-bold mb-4">
                {isUpdateMode ? "แก้ไขผลการตรวจ" : "บันทึกผลการตรวจ"}
            </h3>

            {isIncomplete && (
                <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-xl shadow-sm text-center space-y-4">
                    <div className="space-y-2">
                        <div className="flex items-center justify-center gap-2 text-yellow-700">
                            <AlertTriangle className="w-6 h-6" />
                            <h3 className="text-lg font-bold">พื้นที่ยังไม่ถูกตรวจ</h3>
                        </div>
                        <p className="text-yellow-600 text-sm">
                            พื้นที่นี้ทำความสะอาดไปแล้ว <strong>{areaStats.completed} / {areaStats.total}</strong> จุด
                        </p>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div
                                className="bg-yellow-500 h-2.5 rounded-full"
                                style={{ width: `${(areaStats.completed / areaStats.total) * 100}%` }}
                            ></div>
                        </div>
                    </div>
                </div>
            )}

            {isRetroactive && (
                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">เหตุผลที่ส่งล่าช้า <span className="text-red-500">*</span></label>
                    <textarea
                        className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-blue-500 focus:border-blue-500"
                        rows={2}
                        placeholder="ระบุสาเหตุ..."
                        value={lateReason}
                        onChange={(e) => setLateReason(e.target.value)}
                    ></textarea>
                </div>
            )}

            {standardImageUrl && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                    <div className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <Smartphone className="w-3 h-3" /> Standard Reference
                    </div>
                    <div className="relative h-40 w-full rounded-md overflow-hidden bg-white/50">
                        <img
                            src={standardImageUrl}
                            alt="Standard"
                            className="w-full h-full object-contain"
                        />
                    </div>
                </div>
            )}

            {resultDescription && (
                <div className="mb-4 p-3 bg-green-50 border border-green-100 rounded-lg">
                    <div className="text-xs font-bold text-green-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Expected Result
                    </div>
                    <p className="text-sm text-green-800 italic">"{resultDescription}"</p>
                </div>
            )}

            {isSkippable && (
                <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-center gap-3">
                    <input
                        type="checkbox"
                        id="skip-task"
                        checked={isSkipped}
                        onChange={(e) => {
                            setIsSkipped(e.target.checked);
                            if (e.target.checked) {
                                setFile(null);
                                setPreview(null);
                            }
                        }}
                        className="w-5 h-5 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                    />
                    <label htmlFor="skip-task" className="text-sm font-medium text-orange-800">
                        ไม่มี material ให้ทำความสะอาด (Skip)
                    </label>
                </div>
            )}

            <div className={`mb-6 ${isSkipped ? 'opacity-40 pointer-events-none' : ''}`}>
                {isUpdateMode && !file && (
                    <div className="text-xs text-orange-600 mb-2 flex items-center gap-1">
                        <RefreshCw className="w-3 h-3" />
                        กำลังแก้ไขผลตรวจเมื่อ {new Date(existingLog?.timestamp!).toLocaleTimeString()}
                    </div>
                )}

                <CameraCapture 
                    onCapture={(capturedFile) => {
                        setFile(capturedFile);
                        setPreview(URL.createObjectURL(capturedFile));
                        setIsSkipped(false); // Clear skip if photo captured
                    }}
                    onClear={() => {
                        setFile(null);
                        setPreview(null);
                    }}
                    initialPreview={preview}
                />
            </div>

            {error && (
                <div className="mb-4 p-3 bg-red-100 text-red-700 rounded flex items-center text-sm">
                    <XCircle className="w-5 h-5 mr-2 flex-shrink-0" />
                    {error}
                </div>
            )}

            {loading && <div className="text-center text-gray-500 mb-4">Processing...</div>}

            <button
                onClick={handleSubmit}
                disabled={
                    loading || 
                    (isRetroactive && !lateReason.trim()) || 
                    (!file && !isSkipped)
                }
                className="w-full bg-green-600 text-white py-3 rounded-lg font-bold disabled:bg-gray-300 disabled:cursor-not-allowed shadow-sm hover:bg-green-700 transition"
            >
                {isUpdateMode ? "ยืนยันการแก้ไข" : "ยืนยันผลการตรวจ"}
            </button>

            {canRevoke && (
                <div className="mt-6 border-t pt-4 text-center">
                    <button
                        type="button"
                        onClick={handleRevoke}
                        disabled={loading}
                        className="text-red-500 text-xs font-semibold hover:text-red-700 hover:bg-red-50 px-3 py-2 rounded transition"
                    >
                        ยกเลิกสถานะ "ทำเสร็จแล้ว" ของพนักงาน (Revoke)
                    </button>
                    <p className="text-[10px] text-gray-400 mt-1">ใช้เมื่อพนักงานกดผิด หรือต้องการให้ทำใหม่</p>
                </div>
            )}
        </div>
    );
}

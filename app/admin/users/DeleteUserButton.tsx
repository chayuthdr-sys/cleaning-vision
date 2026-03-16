'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, AlertTriangle } from 'lucide-react';
import { deleteUser } from '@/app/lib/actions';

export default function DeleteUserButton({ id }: { id: string }) {
    const [isOpen, setIsOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const handleDelete = async () => {
        setIsDeleting(true);
    };

    return (
        <>
            <button
                type="button"
                className="text-red-600 hover:text-red-900 ml-4 p-1 rounded hover:bg-red-50 transition-colors"
                onClick={() => setIsOpen(true)}
                title="Delete User"
            >
                <Trash2 className="w-4 h-4" />
            </button>

            {isOpen && mounted && createPortal(
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative animate-in fade-in zoom-in duration-200">
                        <div className="flex flex-col items-center text-center">
                            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4 border-4 border-white shadow-sm">
                                <AlertTriangle className="w-8 h-8" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">คำเตือน: ยืนยันการลบผู้ใช้งาน</h3>
                            <p className="text-gray-500 text-sm mb-6">
                                การดำเนินการนี้ <strong className="text-red-600">ไม่สามารถกู้คืนได้</strong><br />
                                ระบบจะทำการลบข้อมูลที่เกี่ยวข้องกับพนักงานคนนี้ <b>ทั้งหมด</b> ได้แก่:
                                <ul className="text-left mt-3 bg-red-50 p-3 rounded-lg text-red-800 text-xs space-y-1 w-full border border-red-100">
                                    <li>• ประวัติการลงพื้นที่ทำความสะอาด (Staff Logs)</li>
                                    <li>• ประวัติการตรวจงานและการอนุมัติ (Leader Logs/Approvals)</li>
                                    <li>• สิทธิ์การเปิดงานย้อนหลังทั้งหมดที่เคยอนุมัติไว้</li>
                                </ul>
                            </p>

                            <div className="flex gap-3 w-full">
                                <button
                                    type="button"
                                    onClick={() => setIsOpen(false)}
                                    className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 transition-colors"
                                    disabled={isDeleting}
                                >
                                    ยกเลิก
                                </button>
                                <form 
                                    action={async () => {
                                        await deleteUser(id);
                                    }} 
                                    className="flex-1" 
                                    onSubmit={handleDelete}
                                >
                                    <button
                                        type="submit"
                                        className="w-full px-4 py-2.5 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 transition-colors flex justify-center items-center gap-2"
                                        disabled={isDeleting}
                                    >
                                        {isDeleting ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            'ยืนยันการลบ'
                                        )}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
}

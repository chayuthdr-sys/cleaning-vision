'use client';

import { useState } from 'react';
import { createShift, updateShift, deleteShift } from '@/app/lib/actions';
import { Pencil, Trash2, Plus, X } from 'lucide-react';

type ShiftType = {
    id: string;
    name: string;
    startTime: string;
    endTime: string;
};

export default function ShiftList({ shifts }: { shifts: ShiftType[] }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingShift, setEditingShift] = useState<ShiftType | null>(null);

    const openCreate = () => {
        setEditingShift(null);
        setIsModalOpen(true);
    };

    const openEdit = (shift: ShiftType) => {
        setEditingShift(shift);
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (confirm('คุณแน่ใจหรือไม่ที่จะลบกะนี้? พนักงานที่ถูกมอบหมายกะนี้อาจได้รับผลกระทบ')) {
            await deleteShift(id);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">รายการกะที่มีอยู่</h2>
                <button
                    onClick={openCreate}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
                >
                    <Plus className="w-4 h-4" /> เพิ่มกะใหม่
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">ชื่อกะ</th>
                            <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">เวลาเริ่ม</th>
                            <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">เวลาสิ้นสุด</th>
                            <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase text-right">จัดการ</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {shifts.map((shift) => (
                            <tr key={shift.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 font-medium text-gray-900">{shift.name}</td>
                                <td className="px-6 py-4 text-gray-600 font-mono">{shift.startTime}</td>
                                <td className="px-6 py-4 text-gray-600 font-mono">{shift.endTime}</td>
                                <td className="px-6 py-4 text-right flex justify-end gap-2">
                                    <button
                                        onClick={() => openEdit(shift)}
                                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                                        title="แก้ไข"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(shift.id)}
                                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                        title="ลบ"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {shifts.length === 0 && (
                            <tr>
                                <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                                    ไม่พบข้อมูลกะการทำงาน กรุณาสร้างใหม่
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
                        <button
                            onClick={() => setIsModalOpen(false)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <h3 className="text-lg font-bold mb-4">
                            {editingShift ? 'แก้ไขกะการทำงาน' : 'สร้างกะใหม่'}
                        </h3>

                        <form action={async (formData) => {
                            if (editingShift) {
                                await updateShift(editingShift.id, formData);
                            } else {
                                await createShift(formData);
                            }
                            setIsModalOpen(false);
                        }} className="space-y-4">

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อกะ</label>
                                <input
                                    name="name"
                                    type="text"
                                    defaultValue={editingShift?.name}
                                    placeholder="เช่น กะบ่าย, กะพิเศษ"
                                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">เวลาเริ่ม</label>
                                    <input
                                        name="startTime"
                                        type="time"
                                        defaultValue={editingShift?.startTime}
                                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">เวลาสิ้นสุด</label>
                                    <input
                                        name="endTime"
                                        type="time"
                                        defaultValue={editingShift?.endTime}
                                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="pt-2 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                                >
                                    ยกเลิก
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                                >
                                    {editingShift ? 'บันทึกการแก้ไข' : 'สร้างกะ'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

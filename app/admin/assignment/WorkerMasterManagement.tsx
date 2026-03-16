
'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, Check, X, Loader2, Users } from 'lucide-react';

interface Worker {
    id: string;
    name: string;
    employeeId: string | null;
}

export default function WorkerMasterManagement() {
    const [workers, setWorkers] = useState<Worker[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [newName, setNewName] = useState('');
    const [newEmpId, setNewEmpId] = useState('');
    const [editName, setEditName] = useState('');
    const [editEmpId, setEditEmpId] = useState('');
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    useEffect(() => {
        fetchWorkers();
    }, []);

    const fetchWorkers = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/workers');
            if (res.ok) {
                const data = await res.json();
                setWorkers(data);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async () => {
        if (!newName.trim()) return;
        try {
            const res = await fetch('/api/admin/workers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'create', name: newName, employeeId: newEmpId })
            });
            if (res.ok) {
                setNewName('');
                setNewEmpId('');
                fetchWorkers();
            }
        } catch (err) {
            alert("Failed to create worker");
        }
    };

    const handleUpdate = async (id: string) => {
        try {
            const res = await fetch('/api/admin/workers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'update', id, name: editName, employeeId: editEmpId })
            });
            if (res.ok) {
                setEditingId(null);
                fetchWorkers();
            }
        } catch (err) {
            alert("Failed to update worker");
        }
    };

    const handleDelete = async (id: string) => {
        setDeletingId(id);
        try {
            const res = await fetch('/api/admin/workers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'delete', id })
            });
            
            if (res.ok) {
                setConfirmDeleteId(null);
                fetchWorkers();
            } else {
                const errorData = await res.json().catch(() => ({}));
                alert(`Failed to delete worker: ${errorData.error || res.statusText}`);
            }
        } catch (err: any) {
            alert("Failed to delete worker: " + err.message);
        } finally {
            setDeletingId(null);
        }
    };

    if (loading) return <div className="flex justify-center p-4"><Loader2 className="animate-spin text-gray-400" /></div>;

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <h3 className="font-semibold text-gray-700 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    รายชื่อพนักงานทั้งหมด (Worker Master)
                </h3>
            </div>

            <div className="p-4 bg-indigo-50/30 border-b border-gray-100 flex gap-3 flex-wrap">
                <input 
                    className="flex-1 min-w-[200px] text-sm border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="ชื่อ-นามสกุลพนักงาน"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                />
                <input 
                    className="w-32 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="รหัสพนักงาน"
                    value={newEmpId}
                    onChange={(e) => setNewEmpId(e.target.value)}
                />
                <button 
                    onClick={handleCreate}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" /> เพิ่มพนักงาน
                </button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-100">
                        <tr>
                            <th className="px-6 py-3">ชื่อพนักงาน</th>
                            <th className="px-6 py-3">รหัสพนักงาน</th>
                            <th className="px-6 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {workers.map(w => (
                            <tr key={w.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    {editingId === w.id ? (
                                        <input 
                                            className="w-full border border-gray-300 rounded px-2 py-1"
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                        />
                                    ) : (
                                        <span className="font-medium text-gray-900">{w.name}</span>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-gray-500">
                                    {editingId === w.id ? (
                                        <input 
                                            className="w-full border border-gray-300 rounded px-2 py-1"
                                            value={editEmpId}
                                            onChange={(e) => setEditEmpId(e.target.value)}
                                        />
                                    ) : (
                                        w.employeeId || '-'
                                    )}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex justify-end items-center gap-2">
                                        {editingId === w.id ? (
                                            <div className="flex gap-2">
                                                <button onClick={() => handleUpdate(w.id)} className="text-green-600 hover:text-green-700" title="บันทึก (Save)">
                                                    <Check className="w-5 h-5" />
                                                </button>
                                                <button onClick={() => setEditingId(null)} className="text-gray-400 hover:text-gray-500" title="ยกเลิก (Cancel)">
                                                    <X className="w-5 h-5" />
                                                </button>
                                            </div>
                                        ) : confirmDeleteId === w.id ? (
                                            <div className="flex items-center gap-2 bg-red-50 px-2 py-1 rounded-lg border border-red-100 animate-in fade-in slide-in-from-right-2 duration-200">
                                                <span className="text-[10px] font-bold text-red-600 whitespace-nowrap">ยืนยันการลบ?</span>
                                                <button 
                                                    onClick={() => handleDelete(w.id)}
                                                    disabled={deletingId === w.id}
                                                    className="p-1.5 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors shadow-sm disabled:opacity-50"
                                                    title="ยืนยัน (Confirm)"
                                                >
                                                    {deletingId === w.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                                </button>
                                                <button 
                                                    onClick={() => setConfirmDeleteId(null)}
                                                    disabled={deletingId === w.id}
                                                    className="p-1.5 bg-white text-gray-400 border border-gray-200 rounded-md hover:text-gray-600 hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50"
                                                    title="ยกเลิก (Cancel)"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <button 
                                                    onClick={() => {
                                                        setEditingId(w.id);
                                                        setEditName(w.name);
                                                        setEditEmpId(w.employeeId || '');
                                                    }}
                                                    className="p-2 hover:bg-indigo-50 hover:text-indigo-600 rounded-full transition-all"
                                                    title="แก้ไข (Edit)"
                                                >
                                                    <Edit2 className="w-5 h-5" />
                                                </button>
                                                <button 
                                                    onClick={() => setConfirmDeleteId(w.id)}
                                                    className="p-2 hover:bg-red-50 hover:text-red-600 rounded-full transition-all"
                                                    title="ลบ (Delete)"
                                                >
                                                    <Trash2 className="w-5 h-5" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

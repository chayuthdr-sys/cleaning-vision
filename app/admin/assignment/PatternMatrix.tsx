
'use client';

import { useState, useEffect } from 'react';
import { Calendar, Loader2, Check, UserPlus, UserMinus, Clock } from 'lucide-react';

interface Shift {
    id: string;
    name: string;
}

interface Worker {
    id: string;
    name: string;
}

interface Area {
    id: string;
    name: string;
}

interface Assignment {
    workerId: string;
    areaId: string;
    dayOfWeek: number;
    shiftId: string;
    worker: Worker;
}

export default function PatternMatrix({ areas }: { areas: Area[] }) {
    const [workers, setWorkers] = useState<Worker[]>([]);
    const [shifts, setShifts] = useState<Shift[]>([]);
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<string | null>(null);

    const DAYS = [
        { id: 1, name: 'Mon' },
        { id: 2, name: 'Tue' },
        { id: 3, name: 'Wed' },
        { id: 4, name: 'Thu' },
        { id: 5, name: 'Fri' },
        { id: 6, name: 'Sat' },
        { id: 7, name: 'Sun' },
    ];

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [workerRes, assignRes] = await Promise.all([
                fetch('/api/admin/workers'),
                fetch('/api/admin/worker-assignments')
            ]);
            
            if (workerRes.ok && assignRes.ok) {
                const workerData = await workerRes.json();
                const assignData = await assignRes.json();
                setWorkers(workerData);
                setAssignments(assignData.assignments);
                setShifts(assignData.shifts);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleAssign = async (areaId: string, dayId: number, shiftId: string, workerId: string | null) => {
        const updateKey = `${areaId}-${dayId}-${shiftId}`;
        setUpdating(updateKey);

        try {
            const res = await fetch('/api/admin/worker-assignments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ areaId, dayOfWeek: dayId, shiftId, workerId })
            });

            if (res.ok) {
                // Relativelty update local state
                if (workerId === null) {
                    setAssignments(prev => prev.filter(a => !(a.areaId === areaId && a.dayOfWeek === dayId && a.shiftId === shiftId)));
                } else {
                    const worker = workers.find(w => w.id === workerId)!;
                    setAssignments(prev => {
                        const filtered = prev.filter(a => !(a.areaId === areaId && a.dayOfWeek === dayId && a.shiftId === shiftId));
                        return [...filtered, { areaId, dayOfWeek: dayId, shiftId, workerId, worker }];
                    });
                }
            }
        } catch (err) {
            alert("Failed to update assignment");
        } finally {
            setUpdating(null);
        }
    };

    if (loading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin text-gray-400" /></div>;

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <h3 className="font-semibold text-gray-700 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    กำหนดตารางพนักงานประจำ (Pattern-based Assignment)
                </h3>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                    <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                            <th rowSpan={2} className="px-4 py-3 sticky left-0 bg-gray-50 z-10 border-r w-40">Area / Day</th>
                            {shifts.length > 0 && shifts.slice(0, 1).map(shift => (
                                <th key={shift.id} colSpan={7} className="px-4 py-2 text-center bg-indigo-50/50 border-r border-gray-200 last:border-r-0">
                                    <div className="flex flex-col items-center justify-center gap-1 text-indigo-700 font-bold uppercase tracking-wider">
                                        ชื่อผู้รับผิดชอบงานประจำวัน
                                    </div>
                                </th>
                            ))}
                        </tr>
                        <tr className="bg-gray-50/50 border-b border-gray-100">
                            {shifts.slice(0, 1).map(shift => (
                                DAYS.map(day => (
                                    <th key={`${shift.id}-${day.id}`} className="px-2 py-1 text-center font-medium text-gray-500 border-r border-gray-100 last:border-r-0 min-w-[100px]">
                                        {day.name}
                                    </th>
                                ))
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {areas.map(area => (
                            <tr key={area.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-4 py-3 sticky left-0 bg-white z-10 font-bold text-gray-700 border-r shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                    {area.name}
                                </td>
                                {shifts.slice(0,1).map(shift => (
                                    DAYS.map(day => {
                                        const assignment = assignments.find(a => a.areaId === area.id && a.dayOfWeek === day.id && a.shiftId === shift.id);
                                        const isUpdating = updating === `${area.id}-${day.id}-${shift.id}`;

                                        return (
                                            <td key={`${shift.id}-${day.id}`} className="px-1 py-2 text-center border-r border-gray-50 last:border-r-0">
                                                <div className="relative group">
                                                    <select
                                                        className={`w-full text-[10px] border rounded p-1 appearance-none focus:ring-1 focus:ring-indigo-500 outline-none truncate pr-4 ${assignment ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-white text-gray-400 border-gray-200'}`}
                                                        value={assignment?.workerId || ''}
                                                        onChange={(e) => handleAssign(area.id, day.id, shift.id, e.target.value || null)}
                                                        disabled={!!updating}
                                                    >
                                                        <option value="">- เลือก -</option>
                                                        {workers.map(w => (
                                                            <option key={w.id} value={w.id}>{w.name}</option>
                                                        ))}
                                                    </select>
                                                    {isUpdating && (
                                                        <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
                                                            <Loader2 className="w-3 h-3 animate-spin text-indigo-600" />
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        );
                                    })
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-100 text-[10px] text-gray-400">
                Note: ชื่อที่กำหนดที่นี่จะถูกนำไปใช้เป็นค่าเริ่มต้นในรายงานหาก Leader ไม่มีการเปลี่ยนตัวพนักงาน
            </div>
        </div>
    );
}

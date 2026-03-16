'use client';

import { useEffect, useState } from 'react';
import { Check, Loader2, User } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Staff {
    id: string;
    name: string | null;
    shiftType?: {
        name: string;
    } | null;
}

interface Area {
    id: string;
    name: string;
    sequenceNumber: number;
    assignedUsers: Staff[];
}

export default function AssignmentMatrix() {
    const [areas, setAreas] = useState<Area[]>([]);
    const [staffList, setStaffList] = useState<Staff[]>([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const router = useRouter();

    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const res = await fetch('/api/admin/assign-area');
            if (res.ok) {
                const data = await res.json();
                setAreas(data.areas);
                setStaffList(data.staff);
            } else {
                const text = await res.text();
                setError("Error " + res.status + ": " + text);
            }
        } catch (err) {
            setError(String(err));
        } finally {
            setLoading(false);
        }
    };

    const handleToggleAssign = async (areaId: string, staff: Staff, isCurrentlyAssigned: boolean) => {
        if (updatingId) return; // Prevent double clicks
        setUpdatingId(areaId);

        // Single Responsibility Logic:
        // If assigning (clicking empty circle): Unassign everyone else (Radio behavior) -> Assign this user.
        // If unassigning (clicking active circle): Just unassign.
        const action = isCurrentlyAssigned ? 'unassign' : 'assign';

        try {
            // If assigning, we might need a distinct API call or the API handles clearing?
            // The existing API likely adds/removes. 
            // To ensure "Single User", we can trust the Backend API IF we modify it, 
            // OR we can rely on this FE loop to be "smart" but that's risky if API appends.
            // Let's assume the API adds/removes row.
            // For "Radio" behavior, we might need to "unassign" the current person first if swapping.

            // Find currently assigned user (if any)
            const currentArea = areas.find(a => a.id === areaId);
            const currentOwner = currentArea?.assignedUsers[0];

            if (action === 'assign' && currentOwner && currentOwner.id !== staff.id) {
                // Swap: Unassign current owner first
                await fetch('/api/admin/assign-area', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ areaId, userId: currentOwner.id, action: 'unassign' })
                });
            }

            const res = await fetch('/api/admin/assign-area', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ areaId, userId: staff.id, action })
            });

            if (res.ok) {
                // Optimistic Update
                setAreas(prev => prev.map(a => {
                    if (a.id !== areaId) return a;

                    let newUsers = [...a.assignedUsers];

                    if (action === 'assign') {
                        // Radio: Clear all, add new
                        newUsers = [staff];
                    } else {
                        // Unassign
                        newUsers = newUsers.filter(u => u.id !== staff.id);
                    }

                    return { ...a, assignedUsers: newUsers };
                }));
            }
        } catch (err) {
            alert("Failed to update");
        } finally {
            setUpdatingId(null);
            router.refresh();
        }
    };

    if (loading) {
        return <div className="flex justify-center p-8"><Loader2 className="animate-spin text-indigo-600" /></div>;
    }

    if (error) {
        return (
            <div className="p-4 bg-red-100 text-red-700 rounded-lg">
                <p className="font-bold">Error Loading Data:</p>
                <pre>{error}</pre>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {/* Toolbar - Simplified (No Filter) */}
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <h3 className="font-semibold text-gray-700 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    การมอบหมายงาน (Single Responsibility)
                </h3>
                <div className="text-xs text-gray-500">
                    จำนวนผู้รับผิดชอบ: {staffList.length}
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b">
                        <tr>
                            <th className="px-6 py-3 font-bold w-16 text-center shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                No.
                            </th>
                            <th className="px-6 py-3 font-bold sticky left-0 bg-gray-50 z-10 w-1/3 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                Area Name
                            </th>
                            {staffList.map(staff => (
                                <th key={staff.id} className="px-4 py-3 text-center min-w-[100px]">
                                    <div className="flex flex-col items-center">
                                        <span>{staff.name || 'Unnamed'}</span>
                                        {/* Shift Name Removed as requested */}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {areas.length === 0 ? (
                            <tr>
                                <td colSpan={staffList.length + 1} className="px-6 py-8 text-center text-gray-500">
                                    No areas found in this department.
                                </td>
                            </tr>
                        ) : (
                            areas.map(area => {
                                const isUpdating = updatingId === area.id;
                                return (
                                    <tr key={area.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 text-center font-medium text-gray-500 bg-white border-r border-gray-100">
                                            {area.sequenceNumber}
                                        </td>
                                        <td className="px-6 py-4 font-medium text-gray-900 bg-white sticky left-0 z-10 border-r border-gray-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                            {area.name}
                                            {isUpdating && <Loader2 className="inline w-3 h-3 ml-2 animate-spin text-indigo-500" />}
                                        </td>
                                        {staffList.map(staff => {
                                            const isAssigned = area.assignedUsers?.some(u => u.id === staff.id);
                                            // Provide visual cue if someone ELSE is assigned (Radio inactive state)
                                            const isSomeoneElseAssigned = !isAssigned && area.assignedUsers.length > 0;

                                            return (
                                                <td key={staff.id} className="px-4 py-4 text-center">
                                                    <button
                                                        onClick={() => handleToggleAssign(area.id, staff, isAssigned)}
                                                        disabled={isUpdating}
                                                        title={isAssigned ? "Click to Unassign" : isSomeoneElseAssigned ? `Switch assignment to ${staff.name}` : `Assign to ${staff.name}`}
                                                        className={`w-6 h-6 rounded-full flex items-center justify-center transition-all mx-auto ${isAssigned
                                                            ? 'bg-indigo-600 text-white shadow-md scale-110 ring-2 ring-indigo-200'
                                                            : isSomeoneElseAssigned
                                                                ? 'bg-gray-50 text-gray-200 hover:bg-indigo-50 hover:text-indigo-300' // Dimmed if taken
                                                                : 'bg-gray-100 text-gray-300 hover:bg-indigo-100 hover:text-indigo-400' // Empty
                                                            }`}
                                                    >
                                                        {isAssigned && <Check className="w-4 h-4" />}
                                                    </button>
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Legend / Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-100 text-xs text-gray-500 flex justify-between items-center">
                <div className="flex gap-4">
                    <span className="flex items-center gap-1">
                        <div className="w-3 h-3 rounded-full bg-indigo-600"></div> Responsible
                    </span>
                    <span className="flex items-center gap-1">
                        <div className="w-3 h-3 rounded-full bg-gray-100 border border-gray-300"></div> Available
                    </span>
                </div>
                <div>
                    Note: <span className="font-bold">One Person Per Area.</span> Assigning a new person will automatically remove the previous one.
                </div>
            </div>
        </div>
    );
}

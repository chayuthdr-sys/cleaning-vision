'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Save } from 'lucide-react';
import { updateCleaningArea } from '@/app/lib/actions';

interface EditAreaFormProps {
    area: {
        id: string;
        name: string;
        sequenceNumber: number;
        department: string;
    };
    menuDepartments: string[];
    userRole: string;
    userDept: string;
}

export default function EditAreaForm({ area, menuDepartments, userRole, userDept }: EditAreaFormProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const handleSubmit = async (formData: FormData) => {
        startTransition(async () => {
            try {
                const result = await updateCleaningArea(area.id, formData);
                if (result && !result.success) {
                    alert(result.message);
                    return;
                }
                // Success path
                alert("Saved successfully.");
                // Router refresh/push if needed, or let server revalidate handle it. 
                // Since we use client transition, router.refresh is good practice.
                router.refresh();
            } catch (error: any) {
                console.error("Form Error:", error);
                alert("Failed to save area.");
            }
        });
    };

    return (
        <form action={handleSubmit} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-4">
            {/* Sequence Number - First as requested */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sequence Number</label>
                <input
                    type="number"
                    name="sequenceNumber"
                    defaultValue={area.sequenceNumber || 0}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    required
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Area Name</label>
                <input
                    type="text"
                    name="name"
                    defaultValue={area.name}
                    required
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                {(userRole === 'MANAGER' || userRole === 'DCC') ? (
                    <>
                        <input
                            type="text"
                            value={area.department}
                            disabled
                            className="w-full p-2 border rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
                        />
                        <input type="hidden" name="department" value={area.department} />
                    </>
                ) : (
                    <select
                        name="department"
                        defaultValue={area.department}
                        required
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                    >
                        {menuDepartments.map(dept => (
                            <option key={dept} value={dept}>{dept}</option>
                        ))}
                    </select>
                )}
            </div>

            <div className="pt-4 flex gap-3">
                <Link
                    href={`/admin/areas/${area.id}`}
                    className="flex-1 py-2 px-4 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 text-center"
                >
                    Cancel
                </Link>
                <button
                    type="submit"
                    disabled={isPending}
                    className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                    <Save className="w-4 h-4" />
                    {isPending ? 'Saving...' : 'Save Changes'}
                </button>
            </div>
        </form>
    );
}

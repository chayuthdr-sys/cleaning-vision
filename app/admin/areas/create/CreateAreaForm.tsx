'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Save } from 'lucide-react';
import { createCleaningArea } from '@/app/lib/actions';

export default function CreateAreaForm() {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const handleSubmit = async (formData: FormData) => {
        startTransition(async () => {
            try {
                const result = await createCleaningArea(formData);
                if (result && !result.success) {
                    alert(result.message);
                    return;
                }

                // On success, redirect to list
                router.push('/admin/areas');
                router.refresh();
            } catch (error: any) {
                console.error("Form Error:", error);
                alert("Failed to create area.");
            }
        });
    };

    return (
        <form action={handleSubmit} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="space-y-4">
                {/* Sequence Number - First as requested */}
                <div>
                    <label htmlFor="sequenceNumber" className="block text-sm font-medium text-gray-700 mb-1">
                        Sequence Number (Order)
                    </label>
                    <input
                        id="sequenceNumber"
                        name="sequenceNumber"
                        type="number"
                        placeholder="e.g. 1, 2, 3..."
                        className="block w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <p className="mt-1 text-xs text-gray-500">Determines the display order of this area.</p>
                </div>

                <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                        Area Name
                    </label>
                    <input
                        id="name"
                        name="name"
                        type="text"
                        placeholder="e.g. Line 1 Production, Warehouse Zone A"
                        className="block w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        required
                    />
                    <p className="mt-1 text-xs text-gray-500">This will group your cleaning standards together.</p>
                </div>
            </div>

            <div className="mt-8 flex justify-end gap-x-4">
                <Link
                    href="/admin/areas"
                    className="flex h-10 items-center rounded-lg bg-gray-100 px-4 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-200"
                >
                    Cancel
                </Link>
                <button
                    type="submit"
                    disabled={isPending}
                    className="flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
                >
                    <Save className="w-4 h-4 mr-2" />
                    {isPending ? 'Creating...' : 'Create Area'}
                </button>
            </div>
        </form>
    );
}

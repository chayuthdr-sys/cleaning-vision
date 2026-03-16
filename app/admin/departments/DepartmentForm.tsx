'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Save, X } from 'lucide-react';
import Link from 'next/link';

interface DepartmentFormProps {
    initialData?: {
        id: string;
        name: string;
        description: string | null;
    };
    action: (formData: FormData) => Promise<void>;
    title: string;
}

export default function DepartmentForm({ initialData, action, title }: DepartmentFormProps) {
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsLoading(true);
        const formData = new FormData(e.currentTarget);
        try {
            await action(formData);
        } catch (error) {
            console.error(error);
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-4 mb-8">
                <Link
                    href="/admin/departments"
                    className="p-2 rounded-xl hover:bg-white/50 text-gray-500 transition-colors"
                >
                    <X className="w-6 h-6" />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
                    <p className="text-gray-500 text-sm">Manage department details</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 p-8 space-y-6">
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Department Name</label>
                    <div className="relative">
                        <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            name="name"
                            defaultValue={initialData?.name}
                            placeholder="e.g. Production, Warehouse"
                            required
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Description (Optional)</label>
                    <textarea
                        name="description"
                        defaultValue={initialData?.description || ''}
                        rows={3}
                        className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        placeholder="Brief description of the department..."
                    />
                </div>

                <div className="pt-4 flex justify-end gap-3">
                    <Link
                        href="/admin/departments"
                        className="px-6 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-medium transition-all"
                    >
                        Cancel
                    </Link>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="px-6 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white font-medium hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        <Save className="w-4 h-4" />
                        {isLoading ? 'Saving...' : 'Save Department'}
                    </button>
                </div>
            </form>
        </div>
    );
}

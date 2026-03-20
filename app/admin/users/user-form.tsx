'use client';

import { useState } from 'react';
import { User } from '@prisma/client';
import Link from 'next/link';
import { Save, Eye, EyeOff } from 'lucide-react';
import { createUser, updateUser } from '@/app/lib/actions';

type ShiftType = {
    id: string;
    name: string;
    startTime: string;
    endTime: string;
};

export default function UserForm({
    user,
    fixedDepartment,
    departments,
    currentUserRole
}: {
    user?: User & { shiftId?: string | null },
    fixedDepartment?: string,
    departments: { id: string, name: string }[],
    currentUserRole?: string
}) {
    const isEdit = !!user;
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (formData: FormData) => {
        let result;
        if (isEdit && user) {
            result = await updateUser(user.id, formData);
        } else {
            result = await createUser(formData);
        }

        if (result && result.message) {
            alert(result.message);
        }
    };

    return (
        <form action={handleSubmit} className="rounded-md bg-gray-50 p-4 md:p-6">
            <div className="mb-4">
                <label htmlFor="name" className="mb-2 block text-sm font-medium">
                    Full Name
                </label>
                <div className="relative mt-2 rounded-md">
                    <input
                        id="name"
                        name="name"
                        type="text"
                        defaultValue={user?.name || ''}
                        placeholder="Enter full name"
                        className="peer block w-full rounded-md border border-gray-200 py-2 px-3 text-sm outline-2 placeholder:text-gray-500"
                        required
                    />
                </div>
            </div>

            <div className="mb-4">
                <label htmlFor="email" className="mb-2 block text-sm font-medium">
                    Email
                </label>
                <div className="relative mt-2 rounded-md">
                    <input
                        id="email"
                        name="email"
                        type="email"
                        defaultValue={user?.email || ''}
                        placeholder="Enter email address"
                        className="peer block w-full rounded-md border border-gray-200 py-2 px-3 text-sm outline-2 placeholder:text-gray-500"
                        required
                    />
                </div>
            </div>

            <div className="mb-4">
                <label htmlFor="password" className="mb-2 block text-sm font-medium">
                    {isEdit ? 'New Password (leave blank to keep current)' : 'Password'}
                </label>
                <div className="relative mt-2 rounded-md">
                    <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder={isEdit ? '••••••••' : 'Enter password'}
                        minLength={6}
                        className="peer block w-full rounded-md border border-gray-200 py-2 pl-3 pr-10 text-sm outline-2 placeholder:text-gray-500"
                        required={!isEdit}
                    />
                    <button
                        type="button"
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                        onClick={() => setShowPassword(!showPassword)}
                    >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                </div>
            </div>

            <div className="mb-4">
                <label htmlFor="role" className="mb-2 block text-sm font-medium">
                    Role
                </label>
                <div className="relative mt-2 rounded-md">
                    <select
                        id="role"
                        name="role"
                        defaultValue={user?.role || 'LEADER'}
                        className="peer block w-full rounded-md border border-gray-200 py-2 px-3 text-sm outline-2"
                        required
                    >

                        <option value="LEADER">Leader</option>
                        <option value="MANAGER">Manager</option>
                        {currentUserRole !== 'DCC' && <option value="QA">QA</option>}
                        <option value="DCC">DCC</option>
                    </select>
                </div>
            </div>

            <div className="mb-4">
                <label htmlFor="department" className="mb-2 block text-sm font-medium">
                    Department
                </label>
                <div className="relative mt-2 rounded-md">
                    <select
                        id="department"
                        name="department"
                        defaultValue={user?.department || fixedDepartment || ''}
                        disabled={!!fixedDepartment}
                        className={`peer block w-full rounded-md border border-gray-200 py-2 px-3 text-sm outline-2 ${fixedDepartment ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''}`}
                        required
                    >
                        <option value="" disabled>Select Department</option>
                        {departments.length > 0 ? (
                            departments.map(dept => (
                                <option key={dept.id} value={dept.name}>{dept.name}</option>
                            ))
                        ) : (
                            // Fallback if no departments found in DB yet
                            <>
                                <option value="Line A">Line A</option>
                                <option value="Line B">Line B</option>
                                <option value="Office">Office</option>
                                <option value="QA">QA</option>
                            </>
                        )}
                    </select>
                    {fixedDepartment && <input type="hidden" name="department" value={fixedDepartment} />}
                </div>
            </div>



            <div className="mt-6 flex justify-end gap-4">
                <Link
                    href="/admin/users"
                    className="flex h-10 items-center rounded-lg bg-gray-100 px-4 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-200"
                >
                    Cancel
                </Link>
                <button
                    type="submit"
                    className="flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                    <Save className="w-5 h-5 mr-2" />
                    Save User
                </button>
            </div>
        </form>
    );
}


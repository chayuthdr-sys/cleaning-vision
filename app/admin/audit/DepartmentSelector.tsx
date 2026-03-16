'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { ChangeEvent } from 'react';

type SelectorProps = {
    departments: { name: string }[];
    currentDept: string;
};

export default function DepartmentSelector({ departments, currentDept }: SelectorProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const pathname = usePathname();

    const handleChange = (e: ChangeEvent<HTMLSelectElement>) => {
        const selectedDepts = e.target.value;
        const params = new URLSearchParams(searchParams.toString());
        params.set('department', selectedDepts);

        // Use replace to update URL without adding history entry (optional)
        router.replace(`${pathname}?${params.toString()}`);
    };

    if (departments.length === 0) return null;

    return (
        <select
            value={currentDept}
            onChange={handleChange}
            className="w-full h-10 px-3 rounded-lg border-gray-200 bg-white text-sm font-medium text-gray-700 shadow-sm focus:border-blue-500 focus:ring-blue-500"
        >
            {departments.map(dept => (
                <option key={dept.name} value={dept.name}>{dept.name}</option>
            ))}
        </select>
    );
}

'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Building2 } from 'lucide-react';
import { useState, useEffect, Suspense } from 'react';

interface DepartmentFilterProps {
    departments: string[];
    selectedDept?: string;
}

export default function DepartmentFilter(props: DepartmentFilterProps) {
    return (
        <Suspense fallback={<div className="w-full h-10 bg-gray-100 rounded-lg animate-pulse" />}>
            <DepartmentFilterContent {...props} />
        </Suspense>
    );
}

function DepartmentFilterContent({ departments, selectedDept }: DepartmentFilterProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [value, setValue] = useState(selectedDept || 'ALL');

    useEffect(() => {
        setValue(selectedDept || 'ALL');
    }, [selectedDept]);

    const handleFilterChange = (dept: string) => {
        setValue(dept);
        const params = new URLSearchParams(searchParams.toString());
        if (dept && dept !== 'ALL') {
            params.set('department', dept);
        } else {
            params.delete('department');
        }
        router.push(`?${params.toString()}`);
    };

    return (
        <div className="relative">
            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <select
                value={value}
                onChange={(e) => handleFilterChange(e.target.value)}
                className="pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-700 outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer w-full transition-shadow"
            >
                <option value="ALL">ทุกแผนก (All Departments)</option>
                {departments.map((dept) => (
                    <option key={dept} value={dept}>
                        {dept}
                    </option>
                ))}
            </select>
        </div>
    );
}

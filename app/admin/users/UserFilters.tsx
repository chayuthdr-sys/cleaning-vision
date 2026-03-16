'use client';

import { useSearchParams, usePathname, useRouter } from 'next/navigation';

interface UserFiltersProps {
    departments: { id: string; name: string }[];
    showDepartmentFilter: boolean;
}

export default function UserFilters({ departments, showDepartmentFilter }: UserFiltersProps) {
    const searchParams = useSearchParams();
    const pathname = usePathname();
    const { replace } = useRouter();

    const handleFilterChange = (key: string, value: string) => {
        const params = new URLSearchParams(searchParams);
        if (value && value !== 'ALL') {
            params.set(key, value);
        } else {
            params.delete(key);
        }
        params.set('page', '1'); // Reset to page 1
        replace(`${pathname}?${params.toString()}`);
    };

    return (
        <div className="flex flex-wrap gap-2 md:gap-4 items-center w-full md:w-auto mt-2 md:mt-0">
            {/* Department Filter */}
            {showDepartmentFilter && (
                <div className="relative">
                    <select
                        className="block w-full rounded-md border-gray-200 py-2 pl-3 pr-8 text-sm outline-2 placeholder:text-gray-500"
                        defaultValue={searchParams.get('department') || ''}
                        onChange={(e) => handleFilterChange('department', e.target.value)}
                    >
                        <option value="">All Departments</option>
                        {departments.map((dept) => (
                            <option key={dept.id} value={dept.name}>
                                {dept.name}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {/* Role Filter */}
            <div className="relative">
                <select
                    className="block w-full rounded-md border-gray-200 py-2 pl-3 pr-8 text-sm outline-2 placeholder:text-gray-500"
                    defaultValue={searchParams.get('role') || ''}
                    onChange={(e) => handleFilterChange('role', e.target.value)}
                >
                    <option value="">All Roles</option>

                    <option value="LEADER">Leader</option>
                    <option value="DCC">DCC</option>
                    <option value="MANAGER">Manager</option>
                    <option value="QA">QA</option>
                </select>
            </div>

        </div>
    );
}

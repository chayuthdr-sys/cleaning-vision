'use client';

import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { useDebouncedCallback } from 'use-debounce';
import { Search } from 'lucide-react';

interface StandardsFiltersProps {
    departments: { id: string; name: string }[];
    showDepartmentFilter: boolean;
}

export default function StandardsFilters({ departments, showDepartmentFilter }: StandardsFiltersProps) {
    const searchParams = useSearchParams();
    const pathname = usePathname();
    const { replace } = useRouter();

    const handleSearch = useDebouncedCallback((term: string) => {
        const params = new URLSearchParams(searchParams);
        params.set('page', '1');
        if (term) {
            params.set('query', term);
        } else {
            params.delete('query');
        }
        replace(`${pathname}?${params.toString()}`);
    }, 500);

    const handleDepartmentChange = (dept: string) => {
        const params = new URLSearchParams(searchParams);
        params.set('page', '1');
        if (dept && dept !== 'ALL') {
            params.set('department', dept);
        } else {
            params.delete('department');
        }
        replace(`${pathname}?${params.toString()}`);
    };

    return (
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:min-w-[300px]">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                    type="text"
                    className="block w-full rounded-lg border-gray-200 py-2 pl-10 pr-3 text-sm placeholder:text-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition shadow-sm"
                    placeholder="Search area name or standard items..."
                    onChange={(e) => handleSearch(e.target.value)}
                    defaultValue={searchParams.get('query')?.toString()}
                />
            </div>

            {/* Department Filter */}
            {showDepartmentFilter && (
                <div className="relative min-w-[200px]">
                    <select
                        className="block w-full rounded-lg border-gray-200 py-2 pl-3 pr-8 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition shadow-sm cursor-pointer"
                        defaultValue={searchParams.get('department') || ''}
                        onChange={(e) => handleDepartmentChange(e.target.value)}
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
        </div>
    );
}

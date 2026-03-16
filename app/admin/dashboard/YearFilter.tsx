'use client';

import { useRouter, useSearchParams } from 'next/navigation';

export default function YearFilter({ selectedYear }: { selectedYear: number }) {
    const router = useRouter();
    const searchParams = useSearchParams();

    const currentYear = new Date().getFullYear();
    // Range: Current Year - 2 to + 1
    const years = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const year = e.target.value;
        const params = new URLSearchParams(searchParams.toString());
        params.set('year', year);
        params.delete('month'); // Reset month selection when year changes
        router.push(`?${params.toString()}`);
    };

    return (
        <form>
            <select
                name="year"
                value={selectedYear}
                onChange={handleChange}
                className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm cursor-pointer font-medium text-gray-700"
            >
                {years.map(y => (
                    <option key={y} value={y}>{y}</option>
                ))}
            </select>
        </form>
    );
}

'use client';

import { useRouter, useSearchParams } from 'next/navigation';

export default function MonthFilter({ selectedMonthStr }: { selectedMonthStr: string }) {
    const router = useRouter();
    const searchParams = useSearchParams();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('month', e.target.value);
        router.push(`?${params.toString()}`);
    };

    return (
        <form>
            <input
                type="month"
                name="month"
                defaultValue={selectedMonthStr}
                onChange={handleChange}
                className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm relative z-50 cursor-pointer"
            />
        </form>
    );
}

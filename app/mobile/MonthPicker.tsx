'use client';

import { useRouter, useSearchParams } from 'next/navigation';

export default function MonthPicker() {
    const router = useRouter();
    const searchParams = useSearchParams();

    // Default to current month if not specified
    const currentMonth = searchParams.get('month') || new Date().toISOString().slice(0, 7);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newMonth = e.target.value;
        const params = new URLSearchParams(searchParams);
        params.set('month', newMonth);
        router.push(`?${params.toString()}`);
    };

    return (
        <div className="flex items-center gap-2 bg-white p-1.5 rounded-lg border border-fuji-grey/30 shadow-sm">
            <span className="text-sm font-medium text-fuji-charcoal px-1">Month:</span>
            <input
                type="month"
                value={currentMonth}
                onChange={handleChange}
                max={new Date().toISOString().slice(0, 7)}
                className="text-sm border-none focus:ring-0 text-fuji-blue font-semibold bg-transparent cursor-pointer outline-none"
            />
        </div>
    );
}

'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';

export default function HistoryDatePicker() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [mounted, setMounted] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    // Initial state
    const [displayDate, setDisplayDate] = useState('');
    const dateParam = searchParams.get('date');

    // 1. Sync State with URL on Mount/Update
    useEffect(() => {
        setMounted(true);
        if (dateParam) {
            setDisplayDate(dateParam);
        } else {
            // Default to today if no param
            const d = new Date();
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            setDisplayDate(`${year}-${month}-${day}`);
        }
    }, [dateParam]);

    // 2. Debounced URL Update
    useEffect(() => {
        if (!mounted || displayDate === dateParam) return;
        if (!displayDate) return;

        const timer = setTimeout(() => {
            const params = new URLSearchParams(searchParams);
            params.set('date', displayDate);

            // Soft Refresh
            router.push(`?${params.toString()}`, { scroll: false });
            router.refresh();
        }, 600);

        return () => clearTimeout(timer);
    }, [displayDate, router, searchParams, mounted, dateParam]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setDisplayDate(e.target.value);
    };

    const handleContainerClick = (e: React.MouseEvent) => {
        // If the user clicked the input itself, let the native browser handle it
        if (e.target === inputRef.current) return;

        // Otherwise (clicked label or padding), force open the picker
        e.preventDefault();
        try {
            inputRef.current?.showPicker();
        } catch (err) {
            inputRef.current?.focus();
        }
    };

    if (!mounted) return null;

    return (
        <div
            onClick={handleContainerClick}
            className="flex items-center gap-2 bg-white p-2 rounded-lg border border-gray-200 shadow-sm hover:border-blue-300 transition-colors cursor-pointer group"
        >
            <span className="text-sm font-medium text-gray-700 whitespace-nowrap group-hover:text-blue-600 transition-colors">Select Date:</span>
            <input
                ref={inputRef}
                type="date"
                value={displayDate}
                onChange={handleChange}
                max={new Date().toISOString().split('T')[0]} // No future dates
                className="text-sm font-medium text-gray-800 border-none focus:ring-0 cursor-pointer bg-transparent"
                style={{ outline: 'none' }}
            />
        </div>
    );
}

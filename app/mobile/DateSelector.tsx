'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Calendar as CalendarIcon } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';

export default function DateSelector() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const inputRef = useRef<HTMLInputElement>(null);
    const [mounted, setMounted] = useState(false);

    // Initial state
    const [displayDate, setDisplayDate] = useState('');
    const dateParam = searchParams.get('date');

    // 1. Sync State with URL on Mount/Update
    useEffect(() => {
        setMounted(true);
        if (dateParam) {
            setDisplayDate(dateParam);
        } else {
            const d = new Date();
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            setDisplayDate(`${year}-${month}-${day}`);
        }
    }, [dateParam]);

    // 2. Debounced URL Update - REMOVED AUTOMATIC SYNC
    // This was causing navigation conflicts by pushing to the URL on mount.
    // We now only update when the user actually changes the date via the input.
    const updateUrl = (newDate: string) => {
        if (!newDate) return;
        const params = new URLSearchParams(searchParams);
        params.set('date', newDate);
        router.push(`/mobile?${params.toString()}`, { scroll: false });
        router.refresh();
    };

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setDisplayDate(val);
        // Direct update or debounce here if needed, but manual is better
        updateUrl(val);
    };

    const handleIconClick = () => {
        // Explicitly open picker when icon is clicked
        if (inputRef.current) {
            try {
                inputRef.current.showPicker();
            } catch (err) {
                inputRef.current.focus();
            }
        }
    };

    const getMaxDate = () => {
        if (!mounted) return undefined;
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const handleInputClick = (e: React.MouseEvent<HTMLInputElement>) => {
        e.preventDefault(); // Prevent default to ensure our logic runs
        if (inputRef.current) {
            try {
                inputRef.current.showPicker();
            } catch (err) {
                // Fallback
            }
        }
    };

    if (!mounted) {
        return (
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm opacity-50 pointer-events-none">
                <CalendarIcon className="w-4 h-4 text-fuji-grey" />
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Loading...</span>
            </div>
        );
    }

    return (
        <div className="relative inline-block">
            <div className="relative group">
                {/* Clickable Icon Button - Left Side */}
                <button
                    type="button"
                    onClick={handleIconClick}
                    className="absolute left-0 top-0 bottom-0 pl-3 pr-2 flex items-center justify-center z-20 cursor-pointer focus:outline-none"
                    title="Open Calendar"
                >
                    <CalendarIcon className="w-4 h-4 text-fuji-grey group-hover:text-fuji-blue transition-colors" />
                </button>

                <input
                    ref={inputRef}
                    type="date"
                    value={displayDate}
                    onChange={handleDateChange}
                    onClick={handleInputClick}
                    max={getMaxDate()}
                    className="
                        pl-10 pr-3 py-1.5
                        bg-white border border-gray-200 rounded-lg shadow-sm
                        text-sm text-fuji-charcoal font-medium
                        focus:outline-none focus:ring-2 focus:ring-fuji-blue focus:border-transparent
                        hover:border-fuji-blue transition-colors
                        cursor-pointer
                        appearance-none
                        min-h-[38px]
                        w-full
                        [&::-webkit-calendar-picker-indicator]:hidden
                        [&::-webkit-calendar-picker-indicator]:appearance-none
                    "
                    style={{
                        colorScheme: 'light',
                    }}
                />
            </div>
        </div>
    );
}

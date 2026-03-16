'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { toggleHoliday } from '@/app/lib/actions';

export default function CalendarClient({ existingHolidays }: { existingHolidays: any[] }) {
    const [currentDate, setCurrentDate] = useState(new Date());

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay(); // 0 = Sunday

    const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
    const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

    const getDayStatus = (day: number) => {
        const date = new Date(year, month, day);
        date.setUTCHours(0, 0, 0, 0); // Match server logic

        // 1. Check DB
        const isDbHoliday = existingHolidays.some(h => {
            const hDate = new Date(h.date);
            return hDate.getTime() === date.getTime(); // Timestamp match might be tricky with TZ
            // Easier: compare ISO strings YYYY-MM-DD
        });

        // Let's rely on string comparison for safety
        const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
        const isDbHolidayStr = existingHolidays.some(h => {
            const hDate = new Date(h.date);
            const hStr = hDate.toISOString().split('T')[0];
            return hStr === dateStr; // This assumes DB date is stored as UTC midnight and renders as such
        });

        // 2. Check Weekend (Sunday = 0)
        const dayOfWeek = new Date(year, month, day).getDay();
        const isSunday = dayOfWeek === 0;

        return { isDbHoliday: isDbHolidayStr, isSunday };
    };

    const handleToggle = async (day: number) => {
        const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
        // Optimistic update? Or just wait revalidate.
        // Wait revalidate is safer for consistency.
        await toggleHoliday(dateStr);
    };

    const days = [];
    for (let i = 0; i < firstDay; i++) {
        days.push(<div key={`empty-${i}`} className="h-24"></div>);
    }
    for (let i = 1; i <= daysInMonth; i++) {
        const { isDbHoliday, isSunday } = getDayStatus(i);
        const isHoliday = isDbHoliday || isSunday; // Visual logic: Sunday OR Marked

        days.push(
            <div
                key={i}
                onClick={() => handleToggle(i)}
                className={`h-24 border border-gray-100 p-2 rounded-lg cursor-pointer transition relative group
                    ${isHoliday ? 'bg-red-50 hover:bg-red-100 border-red-100' : 'hover:bg-blue-50 hover:border-blue-200'}
                `}
            >
                <div className="flex justify-between items-start">
                    <span className={`font-bold text-sm ${isHoliday ? 'text-red-500' : 'text-gray-700'}`}>{i}</span>
                    {isDbHoliday && <div className="w-2 h-2 rounded-full bg-red-500 shadow-sm" />}
                </div>
                {isSunday && !isDbHoliday && <span className="text-[10px] text-red-300 font-medium absolute bottom-2 right-2">SUN</span>}
                {isDbHoliday && <span className="text-[10px] text-red-600 font-bold absolute bottom-2 right-2">วันหยุด</span>}
            </div>
        );
    }

    const monthNames = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
        "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
    ];

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <button onClick={handlePrevMonth} className="p-2 hover:bg-gray-100 rounded-lg"><ChevronLeft /></button>
                <h3 className="text-xl font-bold text-gray-800">{monthNames[month]} {year + 543}</h3>
                <button onClick={handleNextMonth} className="p-2 hover:bg-gray-100 rounded-lg"><ChevronRight /></button>
            </div>

            <div className="grid grid-cols-7 gap-4 mb-2">
                {['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map(day => (
                    <div key={day} className={`text-center font-bold text-sm ${day === 'อา' ? 'text-red-500' : 'text-gray-400'}`}>
                        {day}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
                {days}
            </div>
        </div>
    );
}

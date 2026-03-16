
import { auth } from '@/auth';
import { getRankings } from '@/app/lib/actions';
import RankingsTable from './RankingsTable';
import YearFilter from '../admin/dashboard/YearFilter';
import { Trophy, Medal, Calendar } from 'lucide-react';
import Link from 'next/link';
import clsx from 'clsx';
import { prisma } from '@/app/lib/prisma'; // Optional if we need extra data, but action handles it

export default async function RankingsPage({ searchParams }: { searchParams: Promise<{ month?: string, year?: string }> }) {
    const session = await auth();
    // Public access (anyone logged in)
    if (!session?.user) return null;

    const params = await searchParams;
    const today = new Date();
    const currentYear = params.year ? parseInt(params.year) : today.getFullYear();
    const currentMonth = today.getMonth() + 1;

    // Default to current month if not specified, formatted as YYYY-MM
    let selectedMonthStr = params.month;
    if (!selectedMonthStr) {
        selectedMonthStr = `${currentYear}-${currentMonth.toString().padStart(2, '0')}`;
    }

    const rankings = await getRankings(selectedMonthStr);

    // Generate Month Links for the filtered year
    const months = Array.from({ length: 12 }, (_, i) => {
        const m = i + 1;
        return `${currentYear}-${m.toString().padStart(2, '0')}`;
    });

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
                <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-yellow-100 rounded-xl text-yellow-600">
                            <Trophy className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-800">Cleaning Vision Rankings</h1>
                            <p className="text-sm text-gray-500">Department Performance Leaderboard</p>
                        </div>
                    </div>

                    <div className="w-full md:w-auto flex items-center gap-3">
                        <YearFilter selectedYear={currentYear} />
                    </div>
                </div>

                {/* Month Scroller */}
                <div className="max-w-5xl mx-auto px-4 pb-0 overflow-x-auto no-scrollbar">
                    <div className="flex gap-2 py-3">
                        {months.map(m => {
                            const date = new Date(`${m}-01`);
                            const monthName = date.toLocaleString('en-US', { month: 'short' });
                            const isSelected = m === selectedMonthStr;

                            return (
                                <Link
                                    key={m}
                                    href={`?year=${currentYear}&month=${m}`}
                                    scroll={false}
                                    className={clsx(
                                        "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition border",
                                        isSelected
                                            ? "bg-blue-600 text-white border-blue-600 shadow-md transform scale-105"
                                            : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                                    )}
                                >
                                    {monthName}
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="max-w-5xl mx-auto px-4 py-8">
                <div className="flex items-center gap-2 mb-6">
                    <Medal className="w-5 h-5 text-blue-500" />
                    <h2 className="text-lg font-bold text-gray-700">
                        Rankings for {new Date(selectedMonthStr + '-01').toLocaleString('en-US', { month: 'long', year: 'numeric' })}
                    </h2>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <RankingsTable
                        data={rankings}
                        monthYear={selectedMonthStr}
                    />
                </div>
            </div>
        </div>
    );
}

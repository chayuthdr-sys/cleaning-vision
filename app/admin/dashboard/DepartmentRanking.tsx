'use client';

import { Trophy, Medal, Award, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface DepartmentRank {
    department: string;
    score: number; // 0-100
    rank: number;
    totalTasks: number;
    completed: number;
    trend?: 'up' | 'down' | 'same';
}

interface DepartmentRankingProps {
    rankings: DepartmentRank[];
}

export default function DepartmentRanking({ rankings }: DepartmentRankingProps) {
    const getTier = (score: number) => {
        if (score >= 95) return { label: 'S', color: 'bg-gradient-to-br from-yellow-400 to-orange-500 text-white border-yellow-200' };
        if (score >= 90) return { label: 'A', color: 'bg-gradient-to-br from-emerald-400 to-green-500 text-white border-green-200' };
        if (score >= 80) return { label: 'B', color: 'bg-blue-100 text-blue-700 border-blue-200' };
        return { label: 'C', color: 'bg-gray-100 text-gray-600 border-gray-200' };
    };

    return (
        <div className="bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-indigo-50 overflow-hidden flex flex-col h-full">
            {/* Header */}
            <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-indigo-50/50 to-white">
                <div className="flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-bold text-indigo-900 flex items-center gap-2">
                            <Trophy className="w-6 h-6 text-yellow-500" />
                            อันดับแผนกดีเด่น
                        </h3>
                        <p className="text-sm text-gray-500 mt-1 pl-8">วัดผลจาก % งานที่สำเร็จเทียบเป้าหมาย</p>
                    </div>
                </div>
            </div>

            {/* List Section */}
            <div className="p-0 flex-1 overflow-y-auto max-h-[340px]">
                {rankings.length === 0 ? (
                    <div className="text-center text-gray-400 py-10">ยังไม่มีข้อมูลการจัดอันดับ</div>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50/50 sticky top-0 z-10 text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            <tr>
                                <th className="px-3 py-3 text-center w-12">Rank</th>
                                <th className="px-3 py-3">Department</th>
                                <th className="px-3 py-3 text-right">Score</th>
                                <th className="px-3 py-3 text-center w-14">Grade</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {rankings.map((dept, index) => {
                                const tier = getTier(dept.score);
                                const isTop1 = dept.rank === 1;
                                const isTop2 = dept.rank === 2;
                                const isTop3 = dept.rank === 3;

                                let rowClass = "hover:bg-gray-50 transition-colors group";
                                let rankDisplay = <span className="text-gray-400 font-bold text-base">{dept.rank}</span>;

                                if (isTop1) {
                                    rowClass = "bg-gradient-to-r from-yellow-50/50 to-white hover:bg-yellow-50 transition-colors group";
                                    rankDisplay = (
                                        <div className="flex items-center justify-center gap-1 scale-110">
                                            <Trophy className="w-4 h-4 text-yellow-500 drop-shadow-sm" />
                                            <span className="text-yellow-700 font-black text-lg">1</span>
                                        </div>
                                    );
                                } else if (isTop2) {
                                    rowClass = "bg-gradient-to-r from-gray-50 to-white hover:bg-gray-100 transition-colors group";
                                    rankDisplay = (
                                        <div className="flex items-center justify-center gap-1">
                                            <Medal className="w-4 h-4 text-gray-400 drop-shadow-sm" />
                                            <span className="text-gray-600 font-black text-lg">2</span>
                                        </div>
                                    );
                                } else if (isTop3) {
                                    rowClass = "bg-gradient-to-r from-orange-50/30 to-white hover:bg-orange-50 transition-colors group";
                                    rankDisplay = (
                                        <div className="flex items-center justify-center gap-1">
                                            <Medal className="w-4 h-4 text-orange-400 drop-shadow-sm" />
                                            <span className="text-orange-600 font-black text-lg">3</span>
                                        </div>
                                    );
                                }

                                return (
                                    <tr key={dept.department} className={rowClass}>
                                        <td className="px-3 py-3 text-center align-middle">
                                            {rankDisplay}
                                        </td>
                                        <td className="px-3 py-3 align-middle">
                                            <div className="font-bold text-gray-800 text-sm truncate max-w-[100px] sm:max-w-none">{dept.department}</div>
                                            {isTop1 && <span className="text-[9px] text-yellow-700 font-bold px-1.5 py-0.5 bg-yellow-100 rounded-full inline-block mt-0.5 shadow-sm">Leading 👑</span>}
                                        </td>
                                        <td className="px-3 py-3 text-right align-middle">
                                            <div className="text-lg font-black text-indigo-900 tracking-tight leading-none">
                                                {dept.score.toFixed(0)}<span className="text-xs text-gray-400 ml-0.5">%</span>
                                            </div>
                                            <div className="text-[10px] text-gray-400 font-mono mt-0.5">
                                                {dept.completed}/{dept.totalTasks}
                                            </div>
                                        </td>
                                        <td className="px-3 py-3 text-center align-middle">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs border shadow-sm mx-auto ${tier.color}`}>
                                                {tier.label}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Footer Formula & Legend */}
            <div className="bg-gray-50 border-t border-gray-100 p-4 space-y-3">
                <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-4 text-gray-500">
                        <span className="font-bold text-gray-600">เกณฑ์คะแนน:</span>
                        <div className="flex gap-3">
                            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-yellow-400"></div> S: 95%+</span>
                            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> A: 90%+</span>
                            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500"></div> B: 80%+</span>
                            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-gray-400"></div> C: &lt;80%</span>
                        </div>
                    </div>
                </div>
                <div className="text-[10px] text-gray-400 pt-2 border-t border-gray-200">
                    <span>*วิธีคิดคะแนน: (งานที่ทำเสร็จจริง ÷ งานที่ต้องทำทั้งหมด) × 100</span>
                </div>
            </div>
        </div>
    );
}

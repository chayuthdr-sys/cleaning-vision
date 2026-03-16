'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface ChartProps {
    data: {
        date: string;
        completed: number;
        total: number;
        isHoliday?: boolean;
    }[];
    title?: string;
}

const CustomizedDot = (props: any) => {
    const { cx, cy, stroke, payload, value } = props;

    if (payload.isHoliday) {
        return (
            <svg x={cx - 6} y={cy - 6} width={12} height={12} fill="none" viewBox="0 0 12 12">
                <circle cx="6" cy="6" r="6" fill="#9333ea" stroke="#fff" strokeWidth="2" />
            </svg>
        );
    }

    return (
        <svg x={cx - 4} y={cy - 4} width={8} height={8} fill="none" viewBox="0 0 8 8">
            <circle cx="4" cy="4" r="4" fill="#00529B" stroke="#fff" strokeWidth="2" />
        </svg>
    );
};

export default function HistoryLineChart({ data, title = "Task Completion Trend" }: ChartProps) {
    if (!data || data.length === 0) {
        return <div className="text-center text-gray-400 py-10">No data available for graph</div>;
    }

    return (
        <div className="w-full bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex flex-col">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 px-2 shrink-0">{title}</h3>
            
            {/* Responsive Container without forced scroll */}
            <div className="w-full pb-4 flex-1">
                <div style={{ width: '100%', height: '300px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={data} margin={{ top: 10, right: 30, bottom: 20, left: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                            <XAxis
                                dataKey="date"
                                stroke="#64748B"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                                interval="preserveStartEnd" // Helps prevent overlapping labels
                            />
                            <YAxis
                                stroke="#64748B"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                                allowDecimals={false}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#FFFFFF',
                                    borderRadius: '8px',
                                    border: '1px solid #E2E8F0',
                                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                                }}
                            />
                            <Line
                                type="monotone"
                                dataKey="completed"
                                stroke="#00529B" /* fuji-blue */
                                strokeWidth={3}
                                dot={<CustomizedDot />}
                                activeDot={{ r: 6, fill: '#E60012' /* fuji-red */ }}
                                animationDuration={1500}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}

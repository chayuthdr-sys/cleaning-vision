'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import MobileTaskItem from './MobileTaskItem';

interface MobileTaskAccordionProps {
    areaName: string;
    tasksWithLogs: any[];
    isRetroactive: boolean;
    dateParam?: string;
    approvedAreaIdsArray: string[];
}

export default function MobileTaskAccordion({
    areaName,
    tasksWithLogs,
    isRetroactive,
    dateParam,
    approvedAreaIdsArray,
}: MobileTaskAccordionProps) {
    const [isOpen, setIsOpen] = useState(true);

    const areaTotal = tasksWithLogs.length;
    const areaCompleted = tasksWithLogs.filter(t => t.computedLogStatus === 'Completed').length;
    const isAreaDone = areaCompleted === areaTotal;

    return (
        <div>
            <div 
                className="bg-gray-50/80 px-4 py-3 border-b border-gray-100 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className="flex items-center gap-3">
                    <h3 className="text-sm font-bold text-fuji-blue uppercase tracking-wider">{areaName}</h3>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${isAreaDone ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>
                        {areaCompleted}/{areaTotal}
                    </span>
                </div>
                {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-gray-500" />
                ) : (
                    <ChevronDown className="w-5 h-5 text-gray-500" />
                )}
            </div>
            
            {isOpen && (
                <div className="animate-in slide-in-from-top-2 duration-200">
                    {tasksWithLogs.map(task => {
                        return (
                            <MobileTaskItem
                                key={task.id}
                                task={task}
                                status={task.computedLogStatus}
                                isRetroactive={isRetroactive}
                                targetDate={isRetroactive ? dateParam : undefined}
                                isApproved={approvedAreaIdsArray.includes(task.cleaningAreaId)}
                                completedBy={task.computedCompletedBy}
                            />
                        );
                    })}
                </div>
            )}
        </div>
    );
}

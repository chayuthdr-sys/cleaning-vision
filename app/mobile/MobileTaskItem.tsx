'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { CheckCircle, Circle, MessageSquare, AlertCircle } from 'lucide-react';
import ImageModal from '../ui/ImageModal';
import Link from 'next/link';
import { markStandardAsDone } from './actions';

interface MobileTaskItemProps {
    task: any;
    status?: string | null; // "Completed", "Failed", null
    isRetroactive?: boolean;
    targetDate?: string;
    isApproved?: boolean; // Revised from isPermitted
    completedBy?: string | null; // [NEW] Optional prop
}

export default function MobileTaskItem({ task, status, isRetroactive, targetDate, isApproved = false, completedBy }: MobileTaskItemProps) {
    const [showNote, setShowNote] = useState(false);
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const isCompleted = status === 'Completed';
    const isFailed = status === 'Failed';

    // Button Logic
    const buttonText = (isRetroactive && isApproved) ? "Late Submit" : "Take Photo";
    const buttonColor = (isRetroactive && isApproved)
        ? "bg-yellow-400 hover:bg-yellow-500 text-yellow-900 border border-yellow-500/20"
        : "bg-[#00529B] hover:bg-[#003366] text-white";

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const note = showNote ? (document.getElementsByName('note')[0] as HTMLInputElement)?.value : undefined;
            const result = await markStandardAsDone(task.taskId, targetDate, note);

            if (!result.success) {
                console.error("Server Action Returned Failure:", result);
                alert(result.message || "Failed to mark as done");
            } else {
                router.refresh();
            }
        } catch (e: any) {
            console.error("Submission CRASH (Client Catch):", e);
            if (e?.message?.includes('unexpected response')) {
                // Next.js Server Action internal boundary failure (often session drift or timeout)
                if (confirm("Session status might have changed. Would you like to refresh the page?")) {
                    window.location.reload();
                }
            } else {
                alert("An unexpected error occurred. Please check your connection.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={clsx(
            "p-4 flex flex-col sm:flex-row sm:items-center gap-4 transition border-b last:border-0 border-gray-50",
            isCompleted ? "bg-blue-50/30" : isFailed ? "bg-red-50/30" : "hover:bg-gray-50",
            !isCompleted && !isFailed && isRetroactive && false && "bg-gray-100/50 opacity-75 grayscale"
        )}>
            <div className="flex flex-1 gap-4 items-start min-w-0">
                {task.standardImageUrl && (
                    <div className="h-16 w-16 shrink-0 rounded overflow-hidden shadow-sm">
                        <ImageModal
                            src={task.standardImageUrl}
                            alt={task.locationName}
                            className="h-full w-full object-cover"
                        />
                    </div>
                )}
                <div className="flex-1 min-w-0">
                    <div className="font-semibold text-fuji-charcoal text-base">
                        {task.locationName}
                        {isRetroactive && isApproved && (
                            <span className="ml-2 inline-block align-middle text-[10px] bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">
                                Late Entry
                            </span>
                        )}
                    </div>
                    <div className="text-sm text-fuji-grey leading-relaxed mt-1 break-words">
                        {task.description}
                    </div>
                </div>
            </div>
            
            <div className="flex-shrink-0 flex items-center justify-end sm:justify-start">
                {isCompleted ? (
                    <span className="flex items-center text-emerald-600 font-medium bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100 text-sm">
                        <CheckCircle className="w-4 h-4 mr-1.5" />
                        Done
                    </span>
                ) : isFailed ? (
                    <span className="flex items-center text-red-600 font-medium bg-red-50 px-3 py-1.5 rounded-full border border-red-100 text-sm">
                        <AlertCircle className="w-4 h-4 mr-1.5" />
                        Missed
                    </span>
                ) : (
                    <div className="flex items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0">
                        {(!isRetroactive || isApproved) ? (
                            <Link
                                href={`/mobile/inspect/${task.taskId}${isRetroactive && targetDate ? `?date=${targetDate}` : ''}`}
                                className={clsx(
                                    "flex items-center justify-center px-3 py-2 sm:px-4 sm:py-2 rounded-lg active:scale-95 transition-all duration-200 shadow-sm text-sm font-bold w-full sm:w-auto whitespace-nowrap",
                                    buttonColor
                                )}
                            >
                                <Circle className="w-4 h-4 mr-1.5 sm:mr-2" />
                                {buttonText}
                            </Link>
                        ) : (
                            <span className="text-xs font-medium text-gray-400 italic px-2 w-full text-right sm:text-left">
                                Pending Approval
                            </span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

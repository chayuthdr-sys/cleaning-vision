'use client';

import { useState, useTransition, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, AlertTriangle, X } from 'lucide-react';

interface DeleteButtonProps {
    action: () => Promise<void>;
    label?: string;
    prompt?: string;
    className?: string; // Allow custom styling
    iconOnly?: boolean;
}

export default function DeleteButton({
    action,
    label = "Delete",
    prompt = "Are you sure you want to delete this item? This cannot be undone.",
    className,
    iconOnly = false
}: DeleteButtonProps) {
    const [isPending, startTransition] = useTransition();
    const [showModal, setShowModal] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (showModal) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [showModal]);

    const handleClickOpen = (e: React.MouseEvent) => {
        e.preventDefault();
        setShowModal(true);
    };

    const handleConfirm = () => {
        setShowModal(false);
        startTransition(async () => {
            try {
                await action();
            } catch (error: any) {
                if (error?.message === 'NEXT_REDIRECT' || error?.digest?.startsWith('NEXT_REDIRECT')) {
                    // Redirect is successful behavior
                    return;
                }
                console.error("Delete failed:", error);
                alert(error?.message || "Failed to delete item.");
            }
        });
    };

    const handleCancel = () => {
        if (!isPending) setShowModal(false);
    };

    const defaultClass = "text-red-500 hover:bg-red-50 p-2 rounded-lg transition text-sm flex items-center gap-1";

    return (
        <>
            <button
                onClick={handleClickOpen}
                disabled={isPending}
                className={`${className || defaultClass} ${isPending ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
                <Trash2 className="w-4 h-4" />
                {!iconOnly && (isPending ? "Deleting..." : label)}
            </button>

            {/* Aesthetic Confirmation Modal via Portal */}
            {mounted && showModal && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity"
                        onClick={handleCancel}
                    ></div>

                    {/* Modal Content */}
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        {/* Upper Color Bar */}
                        <div className="h-2 w-full bg-red-500"></div>

                        <button
                            onClick={handleCancel}
                            disabled={isPending}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="p-6 pt-8 flex flex-col items-center text-center">
                            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                                <AlertTriangle className="w-8 h-8 text-red-600" />
                            </div>

                            <h3 className="text-xl font-bold text-gray-900 mb-2">
                                Confirm Deletion
                            </h3>

                            <p className="text-sm text-gray-500 mb-8 max-w-[260px]">
                                {prompt}
                            </p>

                            <div className="flex flex-col sm:flex-row w-full gap-3">
                                <button
                                    onClick={handleCancel}
                                    disabled={isPending}
                                    className="w-full px-4 py-2.5 rounded-xl font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleConfirm}
                                    disabled={isPending}
                                    className="w-full px-4 py-2.5 rounded-xl font-semibold text-white bg-red-600 hover:bg-red-700 shadow-sm shadow-red-200 transition-colors flex justify-center items-center"
                                >
                                    {isPending ? (
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    ) : (
                                        "Delete"
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
}

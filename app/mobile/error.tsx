'use client';

import { useEffect } from 'react';
import { AlertCircle, RotateCw } from 'lucide-react';

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error('Mobile Module Error:', error);
    }, [error]);

    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
            <div className="bg-orange-50 p-4 rounded-full mb-4">
                <AlertCircle className="w-12 h-12 text-orange-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-800 mb-2">Application Error</h2>
            <p className="text-gray-600 mb-6">
                Something unexpected happened. Please try refreshing.
            </p>
            <button
                onClick={() => reset()}
                className="flex items-center gap-2 bg-orange-600 text-white px-6 py-3 rounded-xl font-semibold shadow-md active:scale-95 transition"
            >
                <RotateCw className="w-5 h-5" />
                Reload Application
            </button>
        </div>
    );
}

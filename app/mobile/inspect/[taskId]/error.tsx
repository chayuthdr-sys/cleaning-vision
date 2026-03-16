'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        // Log the error to an error reporting service
        console.error('Mobile Inspection Error:', error);
    }, [error]);

    return (
        <div className="flex flex-col items-center justify-center min-h-[50vh] p-6 text-center">
            <div className="bg-red-50 p-4 rounded-full mb-4">
                <AlertTriangle className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-800 mb-2">Something went wrong!</h2>
            <p className="text-gray-600 mb-6 max-w-xs">
                We encountered an error while loading the inspection form.
            </p>
            <div className="bg-gray-100 p-3 rounded-lg text-xs text-left w-full max-w-xs mb-6 overflow-x-auto">
                <p className="font-mono text-gray-700">{error.message || "Unknown Error"}</p>
                {error.digest && <p className="font-mono text-gray-500 mt-1">Digest: {error.digest}</p>}
            </div>
            <button
                onClick={
                    // Attempt to recover by trying to re-render the segment
                    () => reset()
                }
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold shadow-md active:scale-95 transition"
            >
                <RefreshCw className="w-5 h-5" />
                Try Again
            </button>
        </div>
    );
}

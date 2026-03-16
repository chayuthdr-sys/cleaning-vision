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
        console.error('Admin Audit Page Error:', error);
    }, [error]);

    return (
        <div className="flex h-[80vh] flex-col items-center justify-center p-4">
            <div className="bg-red-50 p-6 rounded-2xl border border-red-100 max-w-md w-full text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <AlertTriangle className="w-8 h-8 text-red-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-800 mb-2">Something went wrong!</h2>
                <p className="text-gray-600 mb-6 text-sm">
                    {error.message || 'An unexpected error occurred while loading this page.'}
                    {error.digest && <span className="block mt-2 text-xs text-gray-400 font-mono">ID: {error.digest}</span>}
                </p>
                <div className="flex gap-3 justify-center">
                    <button
                        onClick={reset}
                        className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-2 text-sm font-bold shadow-sm"
                    >
                        <RefreshCw className="w-4 h-4" />
                        Try again
                    </button>
                    <button
                        onClick={() => window.location.href = '/admin/dashboard'}
                        className="px-4 py-2 bg-red-600 rounded-lg text-white hover:bg-red-700 text-sm font-bold shadow-sm"
                    >
                        Go to Dashboard
                    </button>
                </div>
            </div>
        </div>
    );
}

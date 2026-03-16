'use client';

import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
    totalPages: number;
}

export default function Pagination({ totalPages }: PaginationProps) {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { replace } = useRouter();

    const currentPage = Number(searchParams.get('page')) || 1;

    const createPageURL = (pageNumber: number | string) => {
        const params = new URLSearchParams(searchParams);
        params.set('page', pageNumber.toString());
        return `${pathname}?${params.toString()}`;
    };

    const handlePageChange = (page: number) => {
        replace(createPageURL(page));
    };

    if (totalPages <= 1) return null;

    return (
        <div className="flex items-center justify-center space-x-2 mt-8">
            <button
                className={`p-2 rounded-lg transition ${currentPage <= 1 ? 'text-gray-300 pointer-events-none' : 'text-gray-600 hover:bg-gray-100'}`}
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage <= 1}
            >
                <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1">
                {[...Array(totalPages)].map((_, i) => {
                    const page = i + 1;
                    // Simple pagination logic: show all for now, can be optimized for large pages later
                    // Or implemented truncated logic if pages > 7
                    if (
                        totalPages > 7 &&
                        page !== 1 &&
                        page !== totalPages &&
                        (page < currentPage - 1 || page > currentPage + 1)
                    ) {
                        if (page === currentPage - 2 || page === currentPage + 2) {
                            return <span key={page} className="text-gray-400 px-2">...</span>
                        }
                        return null;
                    }

                    return (
                        <button
                            key={page}
                            onClick={() => handlePageChange(page)}
                            className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium transition ${currentPage === page
                                    ? 'bg-blue-600 text-white shadow-md'
                                    : 'text-gray-600 hover:bg-gray-100'
                                }`}
                        >
                            {page}
                        </button>
                    );
                })}
            </div>

            <button
                className={`p-2 rounded-lg transition ${currentPage >= totalPages ? 'text-gray-300 pointer-events-none' : 'text-gray-600 hover:bg-gray-100'}`}
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages}
            >
                <ChevronRight className="w-5 h-5" />
            </button>
        </div>
    );
}

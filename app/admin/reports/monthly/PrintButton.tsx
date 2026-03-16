
'use client';

import { Printer } from 'lucide-react';

export default function PrintButton() {
    return (
        <button
            onClick={() => window.print()}
            className="bg-gray-800 text-white px-4 py-2 rounded hover:bg-black font-bold flex items-center gap-2 transition-colors"
        >
            <Printer className="w-4 h-4" />
            กด Ctrl+P เพื่อพิมพ์
        </button>
    );
}

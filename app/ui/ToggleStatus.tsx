'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Power } from 'lucide-react';

interface ToggleStatusProps {
    id: string;
    initialStatus: boolean;
    type: 'area' | 'standard';
    onToggle: (id: string, currentStatus: boolean) => Promise<void>;
}

export default function ToggleStatus({ id, initialStatus, type, onToggle }: ToggleStatusProps) {
    const [isActive, setIsActive] = useState(initialStatus);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleToggle = async (e: React.MouseEvent) => {
        e.preventDefault(); // Prevent Link navigation
        e.stopPropagation();

        setLoading(true);
        const newStatus = !isActive;

        try {
            await onToggle(id, isActive); // Pass current status, action logic flips it
            setIsActive(newStatus);
            router.refresh();
        } catch (err) {
            console.error("Toggle failed", err);
            alert("Failed to update status");
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleToggle}
            disabled={loading}
            className={`p-2 rounded-full transition-all shadow-sm flex items-center justify-center border ${isActive
                    ? 'bg-green-100 text-green-600 border-green-200 hover:bg-green-200'
                    : 'bg-gray-100 text-gray-400 border-gray-200 hover:bg-gray-200'
                } ${loading ? 'opacity-50 cursor-wait' : ''}`}
            title={isActive ? "Disable" : "Enable"}
        >
            <Power className="w-4 h-4" />
        </button>
    );
}

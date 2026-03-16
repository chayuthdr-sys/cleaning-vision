'use client';

import { signOutAction } from '@/app/lib/actions';
import { LogOut } from 'lucide-react';

export default function LogoutButton({
    className = "bg-blue-700 hover:bg-blue-800 px-3 py-1 rounded text-white whitespace-nowrap",
    children
}: {
    className?: string,
    children?: React.ReactNode
}) {
    return (
        <button
            className={className}
            onClick={() => {
                import('next-auth/react').then(({ signOut }) => {
                    signOut({ callbackUrl: '/login' });
                });
            }}
        >
            {children || (
                <span className="flex items-center">
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                </span>
            )}
        </button>
    );
}

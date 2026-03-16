import DashboardContent from '@/app/admin/dashboard/DashboardContent';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function MobileDashboardPage(props: { searchParams?: Promise<{ month?: string; shift?: string; department?: string }> }) {
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link
                    href="/mobile"
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600"
                    title="Back to Dashboard"
                >
                    <ArrowLeft className="w-6 h-6" />
                </Link>
                <h2 className="text-xl font-bold text-gray-800">Leader Dashboard</h2>
            </div>
            <DashboardContent searchParams={props.searchParams} />
        </div>
    );
}

'use client';

import AssignmentMatrix from '@/app/admin/assignment/AssignmentMatrix';
import { Map } from 'lucide-react';

export default function MobileAssignmentPage() {
    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-1 mb-4">
                <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <Map className="w-5 h-5 text-indigo-600" />
                    Assign Staff
                </h1>
                <p className="text-xs text-gray-500">
                    Touch a circle to assign a staff member to an area.
                </p>
            </div>

            <AssignmentMatrix />

            <div className="p-4 rounded-lg bg-blue-50 text-xs text-blue-800 border border-blue-100 mt-4">
                <strong>Correct Usage:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1">
                    <li>Select the staff member who is responsible for each area.</li>
                    <li>Changing assignment immediately updates the system.</li>
                </ul>
            </div>
        </div>
    );
}

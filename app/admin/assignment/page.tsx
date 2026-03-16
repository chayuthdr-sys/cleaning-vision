'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Users, Map, ArrowLeft, ClipboardList } from 'lucide-react';
import AssignmentMatrix from './AssignmentMatrix';
import WorkerMasterManagement from './WorkerMasterManagement';
import PatternMatrix from './PatternMatrix';

async function getAreas() {
    // We can't use auth in Server Components easily here if redirecting? 
    // Actually this is a page, it's fine.
    // However, PatternMatrix needs Areas. Let's make the page async to fetch them or pass initial data.
    return []; // We will let the components fetch their own data for consistency with Existing AssignmentMatrix
}

export default function AssignmentPage() {
    // We need areas for the PatternMatrix. 
    // Let's modify PatternMatrix to fetch areas too? 
    // No, AssignmentMatrix already fetches areas. Let's make a Shared Hook or just let PatternMatrix fetch.
    // Actually, I'll pass a simple prop or let it fetch.
    
    return (
        <div className="p-6 max-w-7xl mx-auto space-y-12">
            <div className="flex flex-col gap-2">
                <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <Map className="w-6 h-6 text-indigo-600" />
                    Work Assignment
                </h1>
                <p className="text-gray-500">
                    จัดการสิทธิ์การมองเห็นงาน และกำหนดรายชื่อพนักงานอัตโนมัติประจำพื้นที่
                </p>
            </div>

            {/* Part 1: Account Visibility (Existing) */}
            <section className="space-y-4">
                <div className="flex items-center gap-2 text-indigo-900 font-bold">
                    <Users className="w-5 h-5" /> 1. สิทธิ์การมองเห็นงาน (Leader Accounts)
                </div>
                <AssignmentMatrix />
            </section>

            <hr className="border-gray-100" />

            {/* Part 2: Worker Master (New) */}
            <section className="space-y-4">
                <div className="flex items-center gap-2 text-indigo-900 font-bold">
                    <ClipboardList className="w-5 h-5" /> 2. จัดการรายชื่อพนักงานทำความสะอาด (Staff Master Data)
                </div>
                <WorkerMasterManagement />
            </section>

            {/* Part 3: Pattern Matrix (New) */}
            <section className="space-y-4">
                <div className="flex items-center gap-2 text-indigo-900 font-bold">
                    <Map className="w-5 h-5" /> 3. กำหนดพนักงานประจำพื้นที่ (Staff Assignment / Daily)
                </div>
                {/* We pass empty for now or let it fetch by itself */}
                <AssignmentWrapper />
            </section>


            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
                <strong>ข้อควรระวัง:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1">
                    <li><strong>ส่วนที่ 1:</strong> กำหนดว่า Leader "Account ไหน" จะเห็นงานในหน้าแอป</li>
                    <li><strong>ส่วนที่ 2-3:</strong> กำหนดว่า "ชื่อใคร" จะปรากฏในรายงานผลรายเดือนอัตโนมัติ โดยอิงตามกะงาน</li>
                </ul>
            </div>
        </div>
    );
}

// Small wrapper to fetch areas and pass to PatternMatrix
// Since we want to reuse the area list
function AssignmentWrapper() {
    const [areas, setAreas] = useState<any[]>([]);
    
    useEffect(() => {
        fetch('/api/admin/assign-area')
            .then(res => res.json())
            .then(data => setAreas(data.areas));
    }, []);

    if (areas.length === 0) return null;

    return <PatternMatrix areas={areas} />;
}

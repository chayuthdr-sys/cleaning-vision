// ... imports
'use client';

import { createStandard, updateStandard } from '@/app/lib/actions';
import Link from 'next/link';
import { Standard } from '@prisma/client';
import { useRef, useState } from 'react';
import { Image as ImageIcon, Trash2, Undo2, Save } from 'lucide-react';

export default function StandardForm({ standard, fixedDepartment, departments }: { standard?: Standard, fixedDepartment?: string, departments?: { id: string, name: string }[] }) {
    const isEdit = !!standard;
    const initialImageUrl = standard?.standardImageUrl;

    // --- Dynamic Form State ---
    const [selectedDept, setSelectedDept] = useState<string>(standard?.department || fixedDepartment || "");
    const [selectedFreq, setSelectedFreq] = useState<string>(standard?.frequency || "Daily");

    // --- Image Manager State ---
    const [isDeleted, setIsDeleted] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
            setIsDeleted(false);
        } else {
            setPreviewUrl(null);
        }
    };

    const handleRemoveCurrent = () => {
        setIsDeleted(true);
        setPreviewUrl(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleUndoRemove = () => {
        setIsDeleted(false);
        setPreviewUrl(null);
    };

    const showCurrent = initialImageUrl && !isDeleted && !previewUrl;
    const showPreview = previewUrl;

    const handleSubmit = async (formData: FormData) => {
        // We need to ensure the deleteImage flag is included if not using generic form action
        // But since we are using form action, the hidden input below handles it.
        // Wait, binding updateStandard might need a different approach if we want client side validation first?
        // No, server actions work fine with form action.
        if (isEdit) {
            await updateStandard(standard.id, formData);
        } else {
            await createStandard(formData);
        }
    };

    return (
        <form action={handleSubmit} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="space-y-4">
                {/* ... Task ID, Location, Dept, Description fields ... */}
                {/* Task ID */}
                <div>
                    <label htmlFor="taskId" className="block text-sm font-medium text-gray-700 mb-1">
                        Task ID
                    </label>
                    <input
                        id="taskId"
                        name="taskId"
                        type="text"
                        defaultValue={standard?.taskId || ''}
                        placeholder="e.g. T-001"
                        className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        required
                    />
                </div>

                {/* Location */}
                <div>
                    <label htmlFor="locationName" className="block text-sm font-medium text-gray-700 mb-1">
                        Location Name
                    </label>
                    <input
                        id="locationName"
                        name="locationName"
                        type="text"
                        defaultValue={standard?.locationName || ''}
                        placeholder="e.g. Main Conveyor Belt"
                        className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        required
                    />
                </div>

                {/* Department */}
                <div>
                    <label htmlFor="department" className="block text-sm font-medium text-gray-700 mb-1">
                        Department
                    </label>
                    <div className="relative">
                        <select
                            id="department"
                            name="department"
                            className={`block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 ${fixedDepartment ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''}`}
                            value={selectedDept}
                            onChange={(e) => setSelectedDept(e.target.value)}
                            disabled={!!fixedDepartment}
                            required
                        >
                            <option value="" disabled>Select Department</option>
                            {departments && departments.length > 0 ? (
                                departments.map(dept => (
                                    <option key={dept.id} value={dept.name}>{dept.name}</option>
                                ))
                            ) : (
                                <>
                                    <option value="Production">Production</option>
                                    <option value="Warehouse">Warehouse</option>
                                    <option value="Office">Office</option>
                                    <option value="Administrative">Administrative</option>
                                </>
                            )}
                        </select>
                        {fixedDepartment && <input type="hidden" name="department" value={fixedDepartment} />}
                    </div>
                </div>

                {/* Description */}
                <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                    </label>
                    <textarea
                        id="description"
                        name="description"
                        defaultValue={standard?.description || ''}
                        placeholder="Describe how to clean this area..."
                        rows={4}
                        className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        required
                    />
                </div>

                {/* Frequency & Day */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="frequency" className="block text-sm font-medium text-gray-700 mb-1">
                            Frequency
                        </label>
                        <select
                            id="frequency"
                            name="frequency"
                            value={selectedFreq}
                            onChange={(e) => setSelectedFreq(e.target.value)}
                            className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                            <option value="Daily">Daily</option>
                            <option value="Weekly">Weekly</option>
                            <option value="Monthly">Monthly</option>
                            <option value="Yearly">Yearly</option>
                            {selectedDept.toLowerCase() === 'administrative' && (
                                <option value="Bi-Weekly">Bi-Weekly (Week 1 & 2)</option>
                            )}
                        </select>
                    </div>

                    {selectedFreq === 'Yearly' ? (
                        <div>
                            <label htmlFor="frequencyMonth" className="block text-sm font-medium text-gray-700 mb-1">
                                Target Month
                            </label>
                            <select
                                id="frequencyMonth"
                                name="frequencyMonth"
                                defaultValue={(standard as any)?.frequencyMonth || 1}
                                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            >
                                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                                    <option key={m} value={m}>
                                        {new Date(2000, m - 1, 1).toLocaleString('default', { month: 'long' })}
                                    </option>
                                ))}
                            </select>
                            <p className="text-[10px] text-gray-400 mt-1">This task will appear as a Monthly task during this month.</p>
                        </div>
                    ) : selectedFreq === 'Weekly' || selectedFreq === 'Monthly' ? (
                        <div>
                            <label htmlFor={selectedFreq === 'Weekly' ? 'frequencyDay' : 'frequencyWeek'} className="block text-sm font-medium text-gray-700 mb-1">
                                {selectedFreq === 'Weekly' ? 'Target Day (1=Mon...7=Sun)' : 'Target Week (1-4)'}
                            </label>
                            <input
                                id={selectedFreq === 'Weekly' ? 'frequencyDay' : 'frequencyWeek'}
                                name={selectedFreq === 'Weekly' ? 'frequencyDay' : 'frequencyWeek'}
                                type="number"
                                min="1"
                                max={selectedFreq === 'Weekly' ? "7" : "4"}
                                defaultValue={selectedFreq === 'Weekly' ? ((standard as any)?.frequencyDay || 1) : ((standard as any)?.frequencyWeek || 1)}
                                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                            <p className="text-[10px] text-gray-400 mt-1">
                                {selectedFreq === 'Weekly' ? '1=Mon...7=Sun' : '1=Week 1 ... 4=Week 4'}
                            </p>
                        </div>
                    ) : selectedFreq === 'Bi-Weekly' ? (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1 text-gray-400">Target Weeks</label>
                            <input type="text" disabled value="Week 1 & Week 2" className="block w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500 cursor-not-allowed" />
                            <p className="text-[10px] text-gray-400 mt-1">Automatically splits into 2 deadlines per month.</p>
                        </div>
                    ) : (
                        <div></div>
                    )}
                </div>

                {/* Image Manager Section */}
                <div className="border rounded-lg p-4 bg-gray-50/50">
                    <label className="block text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                        <ImageIcon className="w-4 h-4" /> Standard Image
                    </label>

                    {/* Hidden Input to signal deletion to Server Action */}
                    <input type="hidden" name="deleteImage" value={isDeleted ? 'true' : 'false'} />

                    <div className="flex flex-col gap-4">
                        {/* 1. Show Current Image */}
                        {showCurrent && (
                            <div className="relative group w-fit">
                                <div className="relative h-40 w-64 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
                                    <img src={initialImageUrl!} alt="Current Standard" className="h-full w-full object-cover" />
                                </div>
                                <button
                                    type="button"
                                    onClick={handleRemoveCurrent}
                                    className="absolute -top-2 -right-2 bg-red-100 text-red-600 p-1.5 rounded-full shadow-md hover:bg-red-200 transition opacity-0 group-hover:opacity-100"
                                    title="Remove Image"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                                <p className="mt-1 text-xs text-gray-500 text-center">Current Image</p>
                            </div>
                        )}

                        {/* 2. Show New Preview */}
                        {showPreview && (
                            <div className="relative w-fit">
                                <div className="relative h-40 w-64 rounded-lg overflow-hidden border border-blue-200 shadow-sm ring-2 ring-blue-100">
                                    <img src={previewUrl!} alt="New Preview" className="h-full w-full object-cover" />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPreviewUrl(null);
                                        if (fileInputRef.current) fileInputRef.current.value = '';
                                    }}
                                    className="absolute -top-2 -right-2 bg-gray-100 text-gray-600 p-1 rounded-full shadow hover:bg-gray-200"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                                <p className="mt-1 text-xs text-blue-600 font-medium text-center">New Image Selected</p>
                            </div>
                        )}

                        {/* 3. Empty State / Deleted State */}
                        {isDeleted && !previewUrl && (
                            <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-100 rounded text-sm text-red-700 mb-2">
                                <Trash2 className="w-4 h-4" />
                                <span>Current image will be deleted.</span>
                                <button
                                    type="button"
                                    onClick={handleUndoRemove}
                                    className="ml-auto flex items-center gap-1 text-gray-600 hover:text-gray-900 underline decoration-dotted"
                                >
                                    <Undo2 className="w-3 h-3" /> Undo
                                </button>
                            </div>
                        )}

                        {/* File Input */}
                        <div className="relative">
                            <input
                                ref={fileInputRef}
                                id="image"
                                name="image"
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition cursor-pointer"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-6 flex justify-end gap-x-4">
                <Link
                    href="/admin/standards"
                    className="flex h-10 items-center rounded-lg bg-gray-100 px-4 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-200"
                >
                    Cancel
                </Link>
                <button
                    type="submit"
                    className="flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                    <Save className="w-5 h-5 mr-2" />
                    {isEdit ? 'Save Changes' : 'Create Standard'}
                </button>
            </div>
        </form>
    );
}

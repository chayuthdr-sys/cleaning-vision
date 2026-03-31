'use client';

import { createStandardItem, updateStandardItem } from '@/app/lib/actions';
import { Standard } from '@prisma/client';
import { Save, Image as ImageIcon, Trash2, Undo2, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';

type StandardItemFormProps = {
    areaId: string;
    department?: string;
    initialData?: Standard;
};

export default function StandardItemForm({ areaId, department: propDept, initialData }: StandardItemFormProps) {
    const department = propDept || initialData?.department || 'Housekeeping';

    const router = useRouter();
    const isEdit = !!initialData;
    const initialImageUrl = initialData?.standardImageUrl;
    const [isPending, startTransition] = useTransition();

    // --- State ---
    const [frequency, setFrequency] = useState(initialData?.frequency || 'Daily');
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isDeleted, setIsDeleted] = useState(false); // If true, we want to delete the existing image
    const fileInputRef = useRef<HTMLInputElement>(null);

    const showCurrent = !!initialImageUrl && !isDeleted && !imagePreview;

    // --- Handlers ---
    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 10 * 1024 * 1024) {
                alert("File too large. Max 10MB.");
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
                setIsDeleted(false); // If we upload new, we are technically "replacing", handled by backend
            };
            reader.readAsDataURL(file);
        } else {
            setImagePreview(null);
        }
    };

    const handleRemoveCurrent = () => {
        setIsDeleted(true);
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleUndoRemove = () => {
        setIsDeleted(false);
    };

    const handleClearPreview = () => {
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleSubmit = async (formData: FormData) => {
        startTransition(async () => {
            try {
                // Determine Action
                // We need to append areaId manually if it's create, or ensure it's in the form
                // The Server Actions expect specific fields.
                // createStandardItem expects: name, description, frequency, cleaningAreaId, image, etc.

                // Let's ensure areaId is passed
                if (!isEdit) {
                    formData.append('cleaningAreaId', areaId);
                } else {
                    formData.append('itemId', initialData.id);
                }

                // Pass deleteImage flag
                if (isDeleted) {
                    formData.append('deleteImage', 'true');
                }

                let result;
                if (isEdit) {
                    result = await updateStandardItem(areaId, initialData!.id, formData);
                } else {
                    result = await createStandardItem(areaId, formData);
                }

                if (result && !result.success) {
                    alert(result.message);
                    return;
                }

                router.refresh(); // Refresh server components
                router.back();    // Go back to area details
            } catch (error: any) {
                console.error("Form Error:", error);
                const msg = error?.message || "Failed to save standard.";
                alert(msg);
            }
        });
    };

    return (
        <form action={handleSubmit} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-5">
                {/* Pass context through to server action */}
                <input type="hidden" name="cleaningAreaId" value={areaId} />
                <input type="hidden" name="department" value={department} />


            <div className="flex items-center justify-between pb-4 border-b">
                <h3 className="text-lg font-semibold text-gray-800">
                    {isEdit ? 'Edit Standard Item' : 'New Standard Item'}
                </h3>
            </div>

            {/* Sequence Number - Moved to top as requested */}
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Sequence No.</label>
                <input
                    type="number"
                    name="sequenceNumber"
                    step="any"
                    defaultValue={initialData?.sequenceNumber || ''}
                    placeholder="e.g. 1.0, 1.5"
                    className="block w-full rounded-md border border-gray-300 px-3 py-2 focus:ring-blue-500 bg-white"
                    required
                />
                <p className="text-xs text-gray-500 mt-1">Order within Area (Decimals allowed)</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Item Name */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Item Name</label>
                    <input
                        type="text"
                        name="name"
                        defaultValue={initialData?.locationName || ''}
                        placeholder="e.g. Sink, Mirror, Floor"
                        className="block w-full rounded-md border border-gray-300 px-3 py-2 focus:ring-blue-500 bg-white"
                        required
                    />
                </div>
            </div>

            {/* Frequency Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
                        <select
                            name="frequency"
                            value={frequency}
                            onChange={(e) => setFrequency(e.target.value)}
                            className="block w-full rounded-md border border-gray-300 px-3 py-2 bg-white focus:ring-blue-500"
                        >
                            <option value="Daily">Daily</option>
                            <option value="Weekly">Weekly</option>
                            <option value="Monthly">Monthly</option>
                            <option value="Yearly">Yearly</option>
                            {department.toLowerCase() === 'administrative' && (
                                <option value="Bi-Weekly">Bi-Weekly (Week 1 & 2)</option>
                            )}
                        </select>

                </div>

                {frequency === 'Yearly' ? (
                    <div className="animate-in fade-in slide-in-from-top-1 duration-200">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Target Month</label>
                        <select
                            name="frequencyMonth"
                            defaultValue={(initialData as any)?.frequencyMonth || 1}
                            className="block w-full rounded-md border border-gray-300 px-3 py-2 bg-white focus:ring-blue-500"
                        >
                            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                                <option key={m} value={m}>
                                    {new Date(2000, m - 1, 1).toLocaleString('default', { month: 'long' })}
                                </option>
                            ))}
                        </select>
                        <p className="text-xs text-gray-500 mt-1">Task will only be required in this month.</p>
                    </div>
                ) : frequency === 'Weekly' && (

                    <div className="animate-in fade-in slide-in-from-top-1 duration-200">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Day of Week</label>
                        <select
                            name="frequencyDay"
                            defaultValue={(initialData as any)?.frequencyDay || 1}
                            className="block w-full rounded-md border border-gray-300 px-3 py-2 bg-white focus:ring-blue-500"
                        >
                            <option value="1">Monday</option>
                            <option value="2">Tuesday</option>
                            <option value="3">Wednesday</option>
                            <option value="4">Thursday</option>
                            <option value="5">Friday</option>
                            <option value="6">Saturday</option>
                            <option value="7">Sunday</option>
                        </select>
                        <p className="text-xs text-gray-500 mt-1">Task will only appear on this day.</p>
                    </div>
                )}

                {frequency === 'Monthly' && (
                    <div className="animate-in fade-in slide-in-from-top-1 duration-200">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Week of Month</label>
                        <select
                            name="frequencyWeek"
                            defaultValue={(initialData as any)?.frequencyWeek || 1}
                            className="block w-full rounded-md border border-gray-300 px-3 py-2 bg-white focus:ring-blue-500"
                        >
                            <option value="1">Week 1 (Starts 1st Monday)</option>
                            <option value="2">Week 2 (Starts 2nd Monday)</option>
                            <option value="3">Week 3 (Starts 3rd Monday)</option>
                            <option value="4">Week 4 (Starts 4th Monday)</option>
                        </select>
                        <p className="text-xs text-gray-500 mt-1">Task will appear daily during this week.</p>
                    </div>
                )}

                {frequency === 'Bi-Weekly' && (
                    <div className="animate-in fade-in slide-in-from-top-1 duration-200">
                        <label className="block text-sm font-medium text-gray-700 mb-1 text-gray-400">Target Weeks</label>
                        <input type="text" disabled value="Week 1 & Week 2" className="block w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500 cursor-not-allowed" />
                        <p className="text-xs text-gray-500 mt-1">Automatically splits into 2 deadlines per month.</p>
                    </div>
                )}
            </div>

            {/* Description */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description (Instructions)</label>
                <textarea
                    name="description"
                    rows={2}
                    defaultValue={initialData?.description || ''}
                    placeholder="Steps to clean..."
                    className="block w-full rounded-md border border-gray-300 px-3 py-2 focus:ring-blue-500 bg-white"
                    required
                />
            </div>

            {/* Result Description (New) */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Result Description (Expected Outcome)</label>
                <textarea
                    name="resultDescription"
                    rows={2}
                    defaultValue={initialData?.resultDescription || ''}
                    placeholder="e.g. Surface must be dry and free of dust."
                    className="block w-full rounded-md border border-gray-300 px-3 py-2 focus:ring-blue-500 bg-white"
                />
            </div>

            {/* Skippable Checkbox (New) */}
            <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                <input
                    type="checkbox"
                    id="isSkippable"
                    name="isSkippable"
                    defaultChecked={initialData?.isSkippable || false}
                    value="true"
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="isSkippable" className="text-sm font-medium text-blue-800">
                    Allow skipping if no material to clean (ไม่ต้องถ่ายรูปในวันที่ไม่มีของ)
                </label>
            </div>

            {/* Image Manager Section */}
            <div className="border rounded-lg p-4 bg-gray-50/50">
                <label className="block text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" /> Reference Image <span className="text-xs text-gray-400 font-normal">(Max: 10MB)</span>
                </label>

                <div className="flex flex-col gap-4">
                    {/* 1. Show Current Image */}
                    {showCurrent && (
                        <div className="relative group w-fit">
                            <div className="relative h-40 w-64 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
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

                    {/* 2. Show Deleted State */}
                    {isDeleted && !imagePreview && (
                        <div className="flex items-center gap-3 text-sm text-red-600 bg-red-50 p-3 rounded-md border border-red-100 w-fit">
                            <Trash2 className="w-4 h-4" />
                            <span>Image marked for deletion</span>
                            <button
                                type="button"
                                onClick={handleUndoRemove}
                                className="text-gray-600 hover:text-gray-900 underline flex items-center gap-1 ml-2"
                            >
                                <Undo2 className="w-3 h-3" /> Undo
                            </button>
                        </div>
                    )}

                    {/* 3. New Image Preview */}
                    {imagePreview && (
                        <div className="relative group w-fit">
                            <div className="relative h-40 w-64 rounded-lg overflow-hidden border border-blue-200 shadow-sm ring-2 ring-blue-100">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                            </div>
                            <button
                                type="button"
                                onClick={handleClearPreview}
                                className="absolute -top-2 -right-2 bg-gray-100 text-gray-600 p-1.5 rounded-full shadow-md hover:bg-gray-200 transition"
                                title="Clear Preview"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                            <p className="mt-1 text-xs text-blue-600 text-center font-medium">New Image</p>
                        </div>
                    )}

                    {/* File Input */}
                    <input
                        ref={fileInputRef}
                        type="file"
                        name="image"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition"
                    />
                </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={isPending}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {isEdit ? 'Save Changes' : 'Create Item'}
                </button>
            </div>
        </form >
    );
}

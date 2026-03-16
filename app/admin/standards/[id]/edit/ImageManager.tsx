'use client';

import { FileInput, Image as ImageIcon, Trash2, Undo2 } from 'lucide-react';
import Image from 'next/image';
import { useState, useRef } from 'react';

interface ImageManagerProps {
    initialImageUrl: string | null;
}

export default function ImageManager({ initialImageUrl }: ImageManagerProps) {
    // State to track if the user has marked the initial image for deletion
    const [isDeleted, setIsDeleted] = useState(false);
    // State to show preview of NEWLY selected file
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Create object URL for preview
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
            setIsDeleted(false); // If we pick a new file, we are effectively 'replacing', handled by backend
        } else {
            setPreviewUrl(null);
        }
    };

    const handleRemoveCurrent = () => {
        setIsDeleted(true);
        setPreviewUrl(null);
        if (fileInputRef.current) fileInputRef.current.value = ''; // Clear file input
    };

    const handleUndoRemove = () => {
        setIsDeleted(false);
        setPreviewUrl(null);
    };

    // Determine what to show
    const showCurrent = initialImageUrl && !isDeleted && !previewUrl;
    const showPreview = previewUrl;
    const showEmpty = (!initialImageUrl || isDeleted) && !previewUrl;

    return (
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
                            {/* Use img tag for direct compatibility or Image unoptimized */}
                            <img
                                src={initialImageUrl!}
                                alt="Current Standard"
                                className="h-full w-full object-cover"
                            />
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
                            <img
                                src={previewUrl!}
                                alt="New Preview"
                                className="h-full w-full object-cover"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setPreviewUrl(null);
                                if (fileInputRef.current) fileInputRef.current.value = '';
                                // If we had an initial image, revert to showing it? Or keep deleted?
                                // Let's assume verifying the file selection cancel brings back the 'state' before selection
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
    );
}

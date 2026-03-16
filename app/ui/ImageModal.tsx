'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ZoomIn } from 'lucide-react';

interface ImageModalProps {
    src: string;
    alt: string;
    className?: string;
}

export default function ImageModal({ src, alt, className }: ImageModalProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsOpen(false);
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEsc);
            document.body.style.overflow = 'hidden'; // Prevent scrolling
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.removeEventListener('keydown', handleEsc);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    return (
        <>
            {/* Thumbnail Trigger */}
            <div
                className={`relative cursor-pointer group hover:opacity-90 transition ${className}`}
                onClick={() => setIsOpen(true)}
            >
                <img
                    src={src}
                    alt={alt}
                    className="h-full w-full object-cover rounded-lg border border-gray-200 shadow-sm"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/10 transition rounded-lg">
                    <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 drop-shadow-md" />
                </div>
            </div>

            {/* Full Screen Modal via Portal */}
            {mounted && isOpen && createPortal(
                <div
                    className="fixed inset-0 z-[9999] bg-black/95 flex flex-col items-center justify-center p-0 backdrop-blur-md animate-in fade-in duration-200"
                    onClick={() => setIsOpen(false)}
                >
                    <button
                        className="absolute top-4 right-4 z-[10000] text-white/80 hover:text-white bg-black/50 hover:bg-white/20 p-2 sm:p-3 rounded-full transition shadow-xl"
                        onClick={() => setIsOpen(false)}
                    >
                        <X className="w-8 h-8 sm:w-10 sm:h-10" />
                    </button>

                    <img
                        src={src}
                        alt={alt}
                        className="w-full h-full max-h-screen object-contain sm:rounded-xl shadow-2xl animate-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()} // Prevent clicking image from closing
                    />
                </div>,
                document.body
            )}
        </>
    );
}

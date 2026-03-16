'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { Scan, X, Loader2, ArrowLeft } from 'lucide-react';

export default function FullScanner() {
    const [isInitializing, setIsInitializing] = useState(true);
    const router = useRouter();
    const scannerRef = useRef<Html5QrcodeScanner | null>(null);

    useEffect(() => {
        // Initialize scanner
        const timer = setTimeout(() => {
            try {
                const scanner = new Html5QrcodeScanner(
                    "reader",
                    {
                        fps: 10,
                        qrbox: { width: 250, height: 250 },
                        aspectRatio: 1.0,
                        showTorchButtonIfSupported: true,
                        showZoomSliderIfSupported: true,
                        defaultZoomValueIfSupported: 2
                    },
                    /* verbose= */ false
                );

                scanner.render(onScanSuccess, onScanFailure);
                scannerRef.current = scanner;
                setIsInitializing(false);
            } catch (err) {
                console.error("Scanner init error", err);
                setIsInitializing(false);
            }
        }, 500);

        return () => {
            clearTimeout(timer);
            if (scannerRef.current) {
                scannerRef.current.clear().catch(err => {
                    console.error("Failed to clear scanner", err);
                });
                scannerRef.current = null;
            }
        };
    }, []);

    const onScanSuccess = (decodedText: string) => {
        if (decodedText) {
            // Redirect back to mobile with the areaId
            router.push(`/mobile?areaId=${decodedText}`);
        }
    };

    const onScanFailure = () => {
        // Silent failure for continuous scanning
    };

    return (
        <>
            {/* Top Bar */}
            <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-50 bg-black/40 backdrop-blur-md border-b border-white/10">
                <button
                    onClick={() => router.push('/mobile')}
                    className="flex items-center gap-2 text-white font-bold"
                >
                    <ArrowLeft className="w-6 h-6" />
                    <span>Back to Home</span>
                </button>
                <div className="flex items-center gap-2 text-blue-400">
                    <Scan className="w-5 h-5" />
                    <span className="text-sm font-bold uppercase tracking-wider">Scanner</span>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 relative flex items-center justify-center bg-black overflow-hidden">
                {isInitializing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white z-20">
                        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                        <p className="text-sm font-medium">Starting camera...</p>
                    </div>
                )}

                <div id="reader" className="w-full h-full max-w-lg mx-auto !border-none"></div>

                {/* Frame UI Layer */}
                {!isInitializing && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <div className="w-64 h-64 border-2 border-blue-500/50 rounded-3xl relative">
                            {/* Corner Accents */}
                            <div className="absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4 border-blue-500 rounded-tl-xl"></div>
                            <div className="absolute -top-1 -right-1 w-8 h-8 border-t-4 border-right-4 border-blue-500 rounded-tr-xl"></div>
                            <div className="absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4 border-blue-500 rounded-bl-xl"></div>
                            <div className="absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-right-4 border-blue-500 rounded-br-xl"></div>

                            {/* Scanning Animation Line */}
                            <div className="absolute top-0 left-4 right-4 h-1 bg-blue-400/80 shadow-[0_0_15px_rgba(59,130,246,0.8)] rounded-full animate-scan-line"></div>
                        </div>

                        <div className="absolute bottom-24 text-center">
                            <p className="text-white/80 text-sm font-medium bg-black/40 backdrop-blur-sm px-6 py-2 rounded-full border border-white/10">
                                Point camera at the QR code
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Bottom Bar / Upload Instruction */}
            <div className="p-6 bg-black/80 backdrop-blur-xl border-t border-white/10 z-50">
                <div className="max-w-sm mx-auto text-center space-y-4">
                    <p className="text-gray-400 text-xs uppercase tracking-widest font-bold">
                        Trouble scanning?
                    </p>
                    <p className="text-white text-sm">
                        Use the <span className="text-blue-400 font-bold underline">"Select Image File"</span> button above the camera view to upload a photo instead.
                    </p>
                </div>
            </div>

            <style jsx global>{`
                @keyframes scan-line {
                    0% { top: 10%; opacity: 0; }
                    20% { opacity: 1; }
                    80% { opacity: 1; }
                    100% { top: 90%; opacity: 0; }
                }
                .animate-scan-line {
                    animation: scan-line 3s ease-in-out infinite;
                }
                #reader {
                    border: none !important;
                    background: transparent !important;
                }
                #reader video {
                    height: 100vh !important;
                    width: 100vw !important;
                    object-fit: cover !important;
                }
                #reader__dashboard {
                    padding: 10px !important;
                    background: rgba(0,0,0,0.6) !important;
                    color: white !important;
                    position: absolute !important;
                    top: 80px !important;
                    left: 0 !important;
                    right: 0 !important;
                    z-index: 60 !important;
                    border: none !important;
                    text-align: center !important;
                }
                #reader__dashboard_section_csr button {
                    background: #2563eb !important;
                    color: white !important;
                    border-radius: 99px !important;
                    padding: 10px 20px !important;
                    font-weight: 700 !important;
                    border: none !important;
                    margin: 5px !important;
                    font-size: 13px !important;
                    box-shadow: 0 4px 15px rgba(37, 99, 235, 0.4) !important;
                }
                #reader__camera_selection {
                    background: #333 !important;
                    color: white !important;
                    border-radius: 8px !important;
                    padding: 5px !important;
                    border: 1px solid #555 !important;
                    margin-bottom: 10px !important;
                    font-size: 13px !important;
                    width: 100% !important;
                    max-width: 250px !important;
                }
                #reader__status_span { display: none !important; }
                #reader__header_message { display: none !important; }
                #reader img {
                    display: block !important;
                    margin: 20px auto !important;
                    max-width: 70% !important;
                    border-radius: 16px !important;
                    border: 2px solid #2563eb !important;
                }
            `}</style>
        </>
    );
}

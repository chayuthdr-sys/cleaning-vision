'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Html5Qrcode } from 'html5-qrcode';
import { Scan, X, Loader2, ArrowLeft, Camera, AlertCircle, Info, ChevronDown, ChevronUp } from 'lucide-react';

export default function FullScanner() {
    const [isInitializing, setIsInitializing] = useState(true);
    const [isScanning, setIsScanning] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [cameras, setCameras] = useState<any[]>([]);
    const [selectedCameraId, setSelectedCameraId] = useState<string>('');
    const [showDebug, setShowDebug] = useState(false);
    
    const router = useRouter();
    const scannerRef = useRef<Html5Qrcode | null>(null);

    useEffect(() => {
        // Initialize the Html5Qrcode instance
        const scanner = new Html5Qrcode("reader");
        scannerRef.current = scanner;
        
        // Fetch available cameras
        Html5Qrcode.getCameras().then(devices => {
            if (devices && devices.length > 0) {
                setCameras(devices);
                // Prefer back camera
                const backCamera = devices.find(d => 
                    d.label.toLowerCase().includes('back') || 
                    d.label.toLowerCase().includes('environment') || 
                    d.label.toLowerCase().includes('rear')
                );
                setSelectedCameraId(backCamera ? backCamera.id : devices[0].id);
            }
            setIsInitializing(false);
        }).catch(err => {
            console.error("Failed to get cameras", err);
            // Don't set hard error yet, startScanning can try fallback
            setIsInitializing(false);
        });

        return () => {
            if (scannerRef.current && scannerRef.current.isScanning) {
                scannerRef.current.stop().catch(console.error);
            }
        };
    }, []);

    const startScanning = async (cameraId: string) => {
        if (!scannerRef.current) return;
        
        setError(null);
        setIsInitializing(true);
        
        const config = {
            fps: 10,
            qrbox: { width: 250, height: 250 },
        };

        try {
            // Priority 1: Use specific Camera ID if provided
            if (cameraId) {
                console.log("Starting with camera ID:", cameraId);
                await scannerRef.current.start(
                    cameraId,
                    config,
                    onScanSuccess,
                    onScanFailure
                );
            } else {
                // Priority 2: Fallback to facingMode if no ID or ID fails
                console.log("Starting with facingMode fallback");
                await scannerRef.current.start(
                    { facingMode: "environment" },
                    config,
                    onScanSuccess,
                    onScanFailure
                );
            }
            setIsScanning(true);
        } catch (err: any) {
            console.error("Scanner Error:", err);
            
            // Final Attempt: If ID failed, try facingMode directly
            if (cameraId) {
                try {
                    console.log("ID failed, trying facingMode fallback...");
                    await scannerRef.current.start(
                        { facingMode: "environment" },
                        config,
                        onScanSuccess,
                        onScanFailure
                    );
                    setIsScanning(true);
                    return;
                } catch (fallbackErr: any) {
                    setError(`Camera Error: ${fallbackErr.message || "Failed to start"}`);
                }
            } else {
                setError(`Camera Error: ${err.message || "Failed to start"}`);
            }
        } finally {
            setIsInitializing(false);
        }
    };

    const stopScanning = async () => {
        if (scannerRef.current && scannerRef.current.isScanning) {
            try {
                await scannerRef.current.stop();
                setIsScanning(false);
            } catch (err) {
                console.error("Stop scanning error", err);
            }
        }
    };

    const onScanSuccess = (decodedText: string) => {
        if (decodedText) {
            // Stop scanner and redirect
            stopScanning().then(() => {
                router.push(`/mobile?areaId=${decodedText}`);
            });
        }
    };

    const onScanFailure = () => {
        // Silent failure for continuous scanning
    };

    return (
        <div className="fixed inset-0 bg-black flex flex-col overflow-hidden">
            {/* Top Bar */}
            <div className="p-4 flex justify-between items-center z-50 bg-black/40 backdrop-blur-md border-b border-white/10">
                <button
                    onClick={() => router.push('/mobile')}
                    className="flex items-center gap-2 text-white font-bold"
                >
                    <ArrowLeft className="w-6 h-6" />
                    <span>Back</span>
                </button>
                <div className="flex items-center gap-2 text-blue-400">
                    <Scan className="w-5 h-5" />
                    <span className="text-sm font-bold uppercase tracking-wider">Scanner</span>
                </div>
            </div>

            {/* Main Area */}
            <div className="flex-1 relative flex items-center justify-center bg-black">
                {/* The Video Element */}
                <div id="reader" className="w-full h-full max-w-lg mx-auto"></div>

                {/* Overlays */}
                {isInitializing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white z-20 bg-black">
                        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                        <p className="text-sm font-medium">Initializing...</p>
                    </div>
                )}

                {/* Custom "Start Camera" Button (Resilient Version) */}
                {!isScanning && !isInitializing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 text-white z-30 bg-black/80 px-8 text-center overscroll-none">
                        <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/20">
                            <Camera className="w-10 h-10" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold mb-2 uppercase tracking-tight">Ready to Scan</h2>
                            <p className="text-gray-400 text-sm">Please click the button to activate your PDA's camera.</p>
                        </div>
                        
                        <button
                            onClick={() => startScanning(selectedCameraId)}
                            className="w-full max-w-xs bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-2xl shadow-xl active:scale-95 transition-all text-lg flex items-center justify-center gap-2 border border-blue-400/30"
                        >
                            <Scan className="w-6 h-6" />
                            Start Scanning
                        </button>

                        {cameras.length > 0 && (
                            <div className="w-full max-w-xs space-y-2">
                                <label className="text-[10px] text-gray-500 uppercase font-black tracking-[0.2em]">Select Camera Device</label>
                                <select 
                                    value={selectedCameraId}
                                    onChange={(e) => setSelectedCameraId(e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 text-white p-3 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                >
                                    <option value="">Auto Detect (Default)</option>
                                    {cameras.map(c => (
                                        <option key={c.id} value={c.id}>{c.label || `Camera ${c.id.substring(0, 5)}`}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {error && (
                            <div className="mt-4 p-4 bg-red-900/40 border border-red-500/50 rounded-xl text-red-200 text-sm flex items-start gap-3 text-left">
                                <AlertCircle className="w-5 h-5 shrink-0" />
                                <div>
                                    <p className="font-bold">Camera Permission Issue</p>
                                    <p className="opacity-80 text-xs">{error}</p>
                                    <p className="mt-2 text-[10px] bg-red-800/50 p-1 rounded">Ensure HTTPS and check browser settings.</p>
                                </div>
                            </div>
                        )}

                        {/* Debug Info Toggle */}
                        <div className="mt-4">
                            <button 
                                onClick={() => setShowDebug(!showDebug)}
                                className="text-[10px] text-gray-600 flex items-center gap-1 mx-auto hover:text-gray-400 transition-colors"
                            >
                                <Info className="w-3 h-3" />
                                {showDebug ? "Hide Debug Info" : "Show Debug Info"}
                                {showDebug ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            </button>
                            
                            {showDebug && (
                                <div className="mt-2 p-3 bg-gray-900/80 border border-gray-800 rounded-lg text-[8px] text-left font-mono text-gray-400 max-h-40 overflow-auto w-full max-w-xs">
                                    <p>Agent: {typeof navigator !== 'undefined' ? navigator.userAgent : 'N/A'}</p>
                                    <p>Protocol: {typeof window !== 'undefined' ? window.location.protocol : 'N/A'}</p>
                                    <p>HTTPS: {typeof window !== 'undefined' ? (window.location.protocol === 'https:' ? 'YES' : 'NO') : 'N/A'}</p>
                                    <p>MediaDevices: {typeof navigator !== 'undefined' && !!navigator.mediaDevices ? 'YES' : 'NO'}</p>
                                    <p>Camera Count: {cameras.length}</p>
                                    <p>Selected ID: {selectedCameraId || 'None'}</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Scan Target Frame */}
                {isScanning && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
                        <div className="w-64 h-64 border-2 border-blue-500/50 rounded-3xl relative">
                            {/* Corner Accents */}
                            <div className="absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4 border-blue-500 rounded-tl-xl"></div>
                            <div className="absolute -top-1 -right-1 w-8 h-8 border-t-4 border-r-4 border-blue-500 rounded-tr-xl"></div>
                            <div className="absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4 border-blue-500 rounded-bl-xl"></div>
                            <div className="absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-r-4 border-blue-500 rounded-br-xl"></div>

                            {/* Scanning Animation Line */}
                            <div className="absolute top-0 left-4 right-4 h-1 bg-blue-400/80 shadow-[0_0_15px_rgba(59,130,246,0.8)] rounded-full animate-scan-line"></div>
                        </div>

                        <div className="absolute bottom-24 bg-black/40 backdrop-blur-md px-6 py-2 rounded-full border border-white/10">
                            <p className="text-white font-bold text-sm tracking-wide">Scanning Area QR Code...</p>
                        </div>

                        <button
                            onClick={stopScanning}
                            style={{ pointerEvents: 'auto' }}
                            className="absolute bottom-8 bg-white/10 hover:bg-white/20 text-white/80 p-3 rounded-full backdrop-blur-md transition-all active:scale-95"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                )}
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
                    background: black !important;
                }
                #reader video {
                    height: 100% !important;
                    width: 100% !important;
                    object-fit: cover !important;
                }
            `}</style>
        </div>
    );
}

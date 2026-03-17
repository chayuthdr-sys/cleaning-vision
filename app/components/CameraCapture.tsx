'use client';

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Camera, RefreshCw, X, AlertCircle, Loader2 } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (file: File) => void;
  onClear?: () => void;
  initialPreview?: string | null;
}

export default function CameraCapture({ onCapture, onClear, initialPreview }: CameraCaptureProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialPreview || null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const constraints = {
        video: {
          facingMode: 'environment', // Use rear camera if available
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };
      
      let newStream;
      try {
        newStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (e: any) {
        if (e.name === 'OverconstrainedError' || e.name === 'NotFoundError') {
          // Fallback for desktop/laptops that don't have a rear camera
          const fallbackConstraints = {
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 }
            }
          };
          newStream = await navigator.mediaDevices.getUserMedia(fallbackConstraints);
        } else {
          throw e;
        }
      }
      
      setStream(newStream);
      setIsCameraActive(true);
    } catch (err: any) {
      console.error('Error accessing camera:', err);
      if (err.name === 'NotAllowedError') {
        setError('ไม่ได้รับอนุญาตให้เข้าถึงกล้อง กรุณาเปิดสิทธิ์ในตั้งค่าเบราว์เซอร์');
      } else {
        setError('ไม่สามารถเข้าถึงกล้องได้ กรุณาตรวจสอบว่าไม่มีแอปอื่นใช้งานอยู่');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  }, [stream]);

  const takePhoto = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], `capture_${Date.now()}.jpg`, { type: 'image/jpeg' });
            const url = URL.createObjectURL(blob);
            setPreviewUrl(url);
            onCapture(file);
            stopCamera();
          }
        }, 'image/jpeg', 0.8);
      }
    }
  }, [onCapture, stopCamera]);

  const handleRetake = useCallback(() => {
    setPreviewUrl(null);
    if (onClear) onClear();
    startCamera();
  }, [onClear, startCamera]);

  const handleCancel = useCallback(() => {
    stopCamera();
    setIsCameraActive(false);
  }, [stopCamera]);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  // Bind stream to video element once it is mounted
  useEffect(() => {
    if (isCameraActive && videoRef.current && stream) {
      const video = videoRef.current;
      video.srcObject = stream;
      video.setAttribute('playsinline', 'true');
      video.setAttribute('muted', 'true');
      video.play().catch(e => console.error('Video play error:', e));
    }
  }, [isCameraActive, stream]);

  if (previewUrl && !isCameraActive) {
    return (
      <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden group">
        <img src={previewUrl} alt="Captured" className="w-full h-full object-contain" />
        <button
          onClick={handleRetake}
          className="absolute top-3 right-3 bg-white/80 backdrop-blur-md text-gray-800 px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5 shadow-lg hover:bg-white transition-all active:scale-95 z-20 text-xs"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          ถ่ายใหม่ (Retake)
        </button>
      </div>
    );
  }

  if (isCameraActive) {
    return (
      <div className="fixed inset-0 z-[100] bg-black flex flex-col">
        {/* Header */}
        <div className="p-4 flex justify-between items-center bg-black/50 backdrop-blur-md">
          <h2 className="text-white font-bold">ถ่ายรูปภาพ (สดเท่านั้น)</h2>
          <button onClick={handleCancel} className="text-white p-2">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Video Frame */}
        <div className="flex-1 relative overflow-hidden flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />
          
          {/* Viewfinder Overlay */}
          <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none">
            <div className="w-full h-full border-2 border-white/30 rounded-lg relative">
              <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-md"></div>
              <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-md"></div>
              <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-md"></div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-md"></div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="p-8 flex items-center justify-center bg-black pb-12">
          <button
            onClick={takePhoto}
            className="w-20 h-20 bg-white rounded-full flex items-center justify-center border-4 border-gray-300 active:scale-90 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.3)]"
          >
            <div className="w-16 h-16 rounded-full border-2 border-gray-800"></div>
          </button>
        </div>
      </div>
    );
  }

  // Check if navigator.mediaDevices is supported (Available in secure contexts only)
  const isSecureContext = typeof window !== 'undefined' && !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia;

  return (
    <div className="space-y-4">
      {!isSecureContext ? (
        <div className="relative">
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="absolute inset-0 opacity-0 cursor-pointer z-10"
            onChange={(e) => {
              const selectedFile = e.target.files?.[0];
              if (selectedFile) {
                onCapture(selectedFile);
                setPreviewUrl(URL.createObjectURL(selectedFile));
              }
            }}
          />
          <div className="w-full aspect-video bg-blue-50 border-2 border-dashed border-blue-300 rounded-2xl flex flex-col items-center justify-center gap-3 hover:bg-blue-100 transition-all group overflow-hidden relative">
            <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center">
              <Camera className="w-8 h-8 text-blue-600" />
            </div>
            <div className="text-center px-4">
              <span className="block font-bold text-gray-700 text-sm">แตะเพื่อถ่ายรูป (Fallback Mode)</span>
              <span className="text-[10px] text-orange-600 mt-1 block">
                การเชื่อมต่อไม่ปลอดภัย (HTTP) จึงต้องใช้กล้องผ่านระบบมือถือโดยตรง
              </span>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={startCamera}
          disabled={loading}
          className="w-full aspect-video bg-blue-50 border-2 border-dashed border-blue-300 rounded-2xl flex flex-col items-center justify-center gap-3 hover:bg-blue-100 transition-all group overflow-hidden relative active:scale-[0.98]"
        >
          {loading ? (
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
          ) : (
            <>
              <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                <Camera className="w-8 h-8 text-blue-600" />
              </div>
              <div className="text-center">
                <span className="block font-bold text-gray-700">แตะเพื่อถ่ายรูป</span>
                <span className="text-xs text-red-500 font-medium mt-1 inline-block bg-white px-2 py-0.5 rounded-full border border-red-100 shadow-sm">
                  * ถ่ายรูปจากกล้องสดเท่านั้น
                </span>
              </div>
            </>
          )}
        </button>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 animate-shake">
          <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
          <div className="text-sm text-red-700">
            <p className="font-bold">Access Error</p>
            <p className="opacity-90">{error}</p>
            <div className="mt-2 text-[10px] bg-white/50 p-2 rounded">
              <p>💡 คำแนะนำ: หากท่านใช้งานผ่าน IP โดยตรง (HTTP) เบราว์เซอร์จะบล็อกการเข้าถึงกล้องโดยตรง</p>
              <p className="mt-1 font-semibold text-blue-700 underline cursor-pointer relative z-20">
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={(e) => {
                    const selectedFile = e.target.files?.[0];
                    if (selectedFile) {
                      onCapture(selectedFile);
                      setPreviewUrl(URL.createObjectURL(selectedFile));
                      setError(null);
                    }
                  }}
                />
                คลิกที่นี่เพื่อใช้โหมดถ่ายรูปสำรอง
              </p>
            </div>
          </div>
        </div>
      )}
      
      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
        .animate-shake {
          animation: shake 0.2s ease-in-out 0s 2;
        }
      `}</style>
    </div>
  );
}

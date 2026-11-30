'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, CameraOff, AlertCircle, Upload, CheckCircle2, RefreshCw } from 'lucide-react';

interface QRScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onScanError?: (errorMessage: string) => void;
}

export default function QRScanner({ onScanSuccess, onScanError }: QRScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const qrRegionId = 'html5qr-code-full-region';
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const cleanupScanner = async () => {
    if (html5QrCodeRef.current) {
      if (html5QrCodeRef.current.isScanning) {
        try {
          await html5QrCodeRef.current.stop();
        } catch {
          // ignore
        }
      }
      try {
        await html5QrCodeRef.current.clear();
      } catch {
        // ignore
      }
      html5QrCodeRef.current = null;
    }
  };

  const startScanner = async () => {
    try {
      setErrorMessage(null);
      await cleanupScanner();

      const scanner = new Html5Qrcode(qrRegionId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });
      html5QrCodeRef.current = scanner;

      const config = {
        fps: 15,
        qrbox: { width: 240, height: 240 },
        aspectRatio: 1.0,
      };

      const handleSuccess = (decodedText: string) => {
        onScanSuccess(decodedText);
        // Auto stop camera on detection
        void cleanupScanner();
        setIsScanning(false);
      };

      const handleError = (error: any) => {
        if (onScanError) onScanError(String(error));
      };

      // Camera strategy: Environment (rear) -> User (webcam) -> First available device ID
      try {
        await scanner.start({ facingMode: 'environment' }, config, handleSuccess, handleError);
      } catch {
        try {
          await scanner.start({ facingMode: 'user' }, config, handleSuccess, handleError);
        } catch {
          const cameras = await Html5Qrcode.getCameras();
          if (cameras && cameras.length > 0) {
            await scanner.start(cameras[0].id, config, handleSuccess, handleError);
          } else {
            throw new Error('No camera hardware found on this device.');
          }
        }
      }

      setIsScanning(true);
    } catch (err: unknown) {
      console.error('Camera startup error:', err);
      const msg = err instanceof Error ? err.message : 'Unable to access camera';
      setErrorMessage(`${msg}. You can upload a photo of the QR code or enter the 6-digit code below.`);
      setIsScanning(false);
      void cleanupScanner();
    }
  };

  const stopScanner = async () => {
    await cleanupScanner();
    setIsScanning(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    setErrorMessage(null);

    try {
      await cleanupScanner();
      const scanner = new Html5Qrcode(qrRegionId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });

      const decoded = await scanner.scanFile(file, true);
      if (decoded) {
        onScanSuccess(decoded);
      } else {
        setErrorMessage('Could not recognize any valid QR code in this image.');
      }
    } catch (err: unknown) {
      console.error('File scan error:', err);
      setErrorMessage('No valid QR code was detected in the selected image. Please try another photo or enter the 6-digit pin.');
    } finally {
      setIsProcessingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full flex flex-col items-center">
      <div 
        id={qrRegionId} 
        className="w-full max-w-sm aspect-square bg-slate-950 rounded-2xl overflow-hidden relative border-2 border-slate-700 shadow-inner flex items-center justify-center"
      >
        {!isScanning && (
          <div className="text-center p-6 text-white flex flex-col items-center">
            <div className="relative mb-3">
              <Camera className="w-12 h-12 text-[#92d40e] opacity-90 animate-pulse" />
            </div>
            <p className="text-sm font-bold tracking-tight">Camera Scanner</p>
            <p className="text-[11px] text-gray-300 mt-1 max-w-[240px] leading-relaxed">
              Scan the live dynamic attendance QR displayed on faculty&apos;s projector screen.
            </p>
            
            <div className="mt-5 flex flex-col sm:flex-row items-center gap-2.5 w-full max-w-xs">
              <button
                type="button"
                onClick={startScanner}
                className="w-full py-2.5 px-4 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs hover:bg-[#82c00c] transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Start Live Camera</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessingFile}
                className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors border border-white/20 flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4 text-[#92d40e]" />
                <span>{isProcessingFile ? 'Scanning Photo...' : 'Scan From Photo'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Hidden file input for photo QR scanning */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileUpload}
        />
      </div>

      {isScanning && (
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={stopScanner}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold transition-colors shadow-xs"
          >
            <CameraOff className="w-4 h-4" />
            <span>Stop Camera</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition-colors shadow-xs"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Photo Instead</span>
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="mt-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5 max-w-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span className="leading-relaxed">{errorMessage}</span>
        </div>
      )}
    </div>
  );
}

import React, { useState, useRef, useEffect, useCallback } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CameraOff,
  ScanLine,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Upload,
  SwitchCamera,
  Lock,
  KeyRound,
  Store,
  ArrowRight,
  Eye,
  Clock,
  FileCheck2,
  QrCode,
} from 'lucide-react';
import { Voucher } from '../types';
import { sounds } from '../utils/soundEffects';
import { generateQrDataUrl } from '../utils/crypto';
import {
  buildEncryptedVoucherQrPayload,
  verifyAndDecryptVoucherQr,
  QrVerificationResult,
} from '../utils/voucherQrVerifier';

interface QrVoucherScannerProps {
  vouchers: Voucher[];
  onRedeemVoucher: (voucher: Voucher) => void;
  onViewDetails: (voucher: Voucher) => void;
  onShowToast?: (message: string) => void;
  startScanSignal?: number;
}

type CameraStatus =
  | 'IDLE'
  | 'REQUESTING'
  | 'ACTIVE'
  | 'PERMISSION_DENIED'
  | 'NOT_SUPPORTED'
  | 'ERROR';

export const QrVoucherScanner: React.FC<QrVoucherScannerProps> = ({
  vouchers,
  onRedeemVoucher,
  onViewDetails,
  onShowToast,
  startScanSignal = 0,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanCheckRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scannerSectionRef = useRef<HTMLDivElement | null>(null);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('IDLE');
  const [cameraErrorMsg, setCameraErrorMsg] = useState<string>('');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);

  const [verificationResult, setVerificationResult] = useState<QrVerificationResult | null>(
    null
  );
  const [recentScans, setRecentScans] = useState<QrVerificationResult[]>([]);

  // Manual payload input & live encrypted sample preview for headless/desktop testing
  const [manualPayloadInput, setManualPayloadInput] = useState<string>('');
  const [previewVoucherId, setPreviewVoucherId] = useState<string>(
    () => vouchers[0]?.id || ''
  );
  const [previewQrDataUrl, setPreviewQrDataUrl] = useState<string>('');
  const [previewEncryptedPayload, setPreviewEncryptedPayload] = useState<string>('');

  const stopCameraStream = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Ensure camera hardware stops when component unmounts
  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  // Keep preview QR synced with selected sample voucher
  useEffect(() => {
    const selected = vouchers.find((v) => v.id === previewVoucherId) || vouchers[0];
    if (!selected) return;

    let active = true;
    buildEncryptedVoucherQrPayload(selected).then(async (payload) => {
      if (!active) return;
      setPreviewEncryptedPayload(payload);
      const dataUrl = await generateQrDataUrl(payload, {
        darkColor: '#064e3b',
        lightColor: '#ffffff',
        width: 180,
        margin: 1,
      });
      if (active) setPreviewQrDataUrl(dataUrl);
    });

    return () => {
      active = false;
    };
  }, [previewVoucherId, vouchers]);

  const processDecodedQrText = useCallback(
    async (rawText: string, sourceLabel: string) => {
      if (!rawText.trim()) return;
      setIsDecrypting(true);
      const result = await verifyAndDecryptVoucherQr(rawText, vouchers);
      setIsDecrypting(false);
      setVerificationResult(result);

      setRecentScans((prev) => {
        const filtered = prev.filter((item) => item.rawQrText !== result.rawQrText);
        return [result, ...filtered].slice(0, 5);
      });

      if (result.isAuthentic) {
        sounds.playSuccess();
        onShowToast?.(
          `QR terverifikasi (${sourceLabel}): ${result.decryptedSummary.voucherCode} dinyatakan asli.`
        );
      } else {
        sounds.playClick();
        onShowToast?.(result.headline);
      }
    },
    [vouchers, onShowToast]
  );

  // Real-time QR decoding loop from active video feed
  const scanFrameLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || !streamRef.current) return;

    const now = performance.now();
    if (
      now - lastScanCheckRef.current >= 120 &&
      video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA &&
      video.videoWidth > 0 &&
      video.videoHeight > 0
    ) {
      lastScanCheckRef.current = now;
      const width = video.videoWidth;
      const height = video.videoHeight;

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const decoded = jsQR(imageData.data, width, height, {
          inversionAttempts: 'attemptBoth',
        });

        if (decoded && decoded.data) {
          stopCameraStream();
          setCameraStatus('IDLE');
          void processDecodedQrText(decoded.data, 'Kamera');
          return;
        }
      }
    }

    rafRef.current = requestAnimationFrame(scanFrameLoop);
  }, [processDecodedQrText, stopCameraStream]);

  const startCamera = useCallback(
    async (requestedFacing: 'environment' | 'user' = facingMode) => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraStatus('NOT_SUPPORTED');
        setCameraErrorMsg(
          'Peramban atau perangkat ini tidak mendukung akses MediaDevices Camera API.'
        );
        onShowToast?.('Kamera tidak didukung. Gunakan unggah gambar QR atau input payload.');
        return;
      }

      stopCameraStream();
      setCameraStatus('REQUESTING');
      setCameraErrorMsg('');
      sounds.playClick();

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: requestedFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch {
          // Fallback to any available default camera if exact facing constraint fails
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        setCameraStatus('ACTIVE');

        // Attach stream safely once <video> renders
        requestAnimationFrame(async () => {
          const videoEl = videoRef.current;
          if (!videoEl) return;
          videoEl.srcObject = stream;
          try {
            await videoEl.play();
            rafRef.current = requestAnimationFrame(scanFrameLoop);
          } catch {
            setCameraStatus('ERROR');
            setCameraErrorMsg('Gagal memulai pratinjau aliran video kamera.');
          }
        });
      } catch (err) {
        stopCameraStream();
        const errorObj = err as DOMException | Error;
        if (
          errorObj.name === 'NotAllowedError' ||
          errorObj.name === 'PermissionDeniedError'
        ) {
          setCameraStatus('PERMISSION_DENIED');
          setCameraErrorMsg(
            'Izin kamera ditolak oleh pengguna atau dibatasi browser. Anda tetap dapat memindai lewat unggah foto QR.'
          );
        } else if (errorObj.name === 'NotFoundError' || errorObj.name === 'DevicesNotFoundError') {
          setCameraStatus('NOT_SUPPORTED');
          setCameraErrorMsg(
            'Tidak ada perangkat kamera yang terdeteksi pada perangkat ini. Unggah gambar QR atau uji dengan QR Pass terenkripsi.'
          );
        } else {
          setCameraStatus('ERROR');
          setCameraErrorMsg(
            errorObj.message || 'Terjadi kendala saat mengakses kamera perangkat.'
          );
        }
      }
    },
    [facingMode, onShowToast, scanFrameLoop, stopCameraStream]
  );

  // Allow external mobile mockup button to scroll to & start camera scanner
  useEffect(() => {
    if (startScanSignal > 0) {
      scannerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      void startCamera(facingMode);
    }
  }, [startScanSignal]);

  const handleToggleCameraFacing = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    if (cameraStatus === 'ACTIVE') {
      void startCamera(nextFacing);
    } else {
      sounds.playClick();
    }
  };

  const handleUploadQrImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    sounds.playClick();

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, img.width, img.height);
        const imageData = ctx.getImageData(0, 0, img.width, img.height);
        const decoded = jsQR(imageData.data, img.width, img.height, {
          inversionAttempts: 'attemptBoth',
        });

        if (decoded && decoded.data) {
          stopCameraStream();
          setCameraStatus('IDLE');
          void processDecodedQrText(decoded.data, 'Gambar QR');
        } else {
          onShowToast?.(
            'QR Code tidak terdeteksi pada gambar tersebut. Pastikan gambar QR tajam dan tidak terpotong.'
          );
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleManualVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualPayloadInput.trim()) {
      onShowToast?.('Masukkan payload QR terenkripsi atau kode voucher terlebih dahulu.');
      return;
    }
    sounds.playClick();
    void processDecodedQrText(manualPayloadInput, 'Input Payload');
  };

  const handleDecodeSampleQrImage = async () => {
    if (!previewEncryptedPayload) return;
    sounds.playClick();
    // Decode actual generated QR image via jsQR canvas pipeline when available, or fallback to payload
    if (previewQrDataUrl) {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(img, 0, 0, img.width, img.height);
          const imageData = ctx.getImageData(0, 0, img.width, img.height);
          const decoded = jsQR(imageData.data, img.width, img.height);
          if (decoded?.data) {
            void processDecodedQrText(decoded.data, 'QR Terenkripsi');
            return;
          }
        }
        void processDecodedQrText(previewEncryptedPayload, 'QR Terenkripsi');
      };
      img.src = previewQrDataUrl;
    } else {
      void processDecodedQrText(previewEncryptedPayload, 'QR Terenkripsi');
    }
  };

  const activeCameraLabel =
    facingMode === 'environment' ? 'Kamera Belakang' : 'Kamera Depan';

  return (
    <div
      ref={scannerSectionRef}
      id="mobile-wallet-qr-scanner"
      className="bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-white/[0.08] p-5 sm:p-6 space-y-5"
    >
      {/* Hidden offscreen canvas for frame/image QR decoding & hidden file input */}
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleUploadQrImage}
        className="hidden"
      />

      {/* Scanner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/[0.08]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              Verifikasi Keaslian Voucher
            </span>
            <span aria-hidden="true">·</span>
            <span>Dekripsi AES-256 &amp; Audit DSN-MUI</span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <ScanLine className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Pemindai QR Code Kamera &amp; Dekriptor Voucher</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Arahkan kamera perangkat ke QR Code voucher untuk memeriksa keaslian tanda tangan digital dan mendekripsi rincian voucher secara instan.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {cameraStatus === 'ACTIVE' ? (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                stopCameraStream();
                setCameraStatus('IDLE');
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <CameraOff className="w-4 h-4" />
              <span>Matikan Kamera</span>
            </button>
          ) : (
            <button
              id="start-qr-camera-btn"
              type="button"
              onClick={() => startCamera(facingMode)}
              disabled={cameraStatus === 'REQUESTING'}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4" />
              <span>
                {cameraStatus === 'REQUESTING' ? 'Mengaktifkan...' : 'Aktifkan Kamera QR'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Camera Viewport + Quick Controls Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Live Camera Viewfinder */}
        <div className="xl:col-span-6 space-y-3">
          <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
            {cameraStatus === 'ACTIVE' ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-cover"
                />

                {/* Scanning Reticle Overlay */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-48 h-48 sm:w-52 sm:h-52 relative">
                    <span className="absolute top-0 left-0 w-7 h-7 border-t-3 border-l-3 border-emerald-400 rounded-tl-lg" />
                    <span className="absolute top-0 right-0 w-7 h-7 border-t-3 border-r-3 border-emerald-400 rounded-tr-lg" />
                    <span className="absolute bottom-0 left-0 w-7 h-7 border-b-3 border-l-3 border-emerald-400 rounded-bl-lg" />
                    <span className="absolute bottom-0 right-0 w-7 h-7 border-b-3 border-r-3 border-emerald-400 rounded-br-lg" />
                    <div className="absolute inset-x-2 top-1/2 h-0.5 bg-emerald-400/80 shadow-[0_0_12px_rgba(52,211,153,0.9)] animate-pulse" />
                  </div>
                </div>

                {/* Camera Mode Status Overlay */}
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-black/70 text-emerald-300 text-[11px] font-mono">
                    {activeCameraLabel} · Memindai QR...
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleCameraFacing}
                    className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-black/75 hover:bg-black/90 text-white text-[11px] font-bold flex items-center gap-1.5 border border-white/15"
                    title="Ganti kamera depan/belakang"
                  >
                    <SwitchCamera className="w-3.5 h-3.5" />
                    <span>Balik Kamera</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="p-6 text-center space-y-3 max-w-xs">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                  {cameraStatus === 'PERMISSION_DENIED' || cameraStatus === 'ERROR' ? (
                    <CameraOff className="w-7 h-7 text-amber-400" />
                  ) : (
                    <QrCode className="w-7 h-7" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="text-sm font-bold text-white">
                    {cameraStatus === 'REQUESTING'
                      ? 'Menghubungkan ke Kamera Perangkat...'
                      : cameraStatus === 'PERMISSION_DENIED'
                        ? 'Izin Kamera Diperlukan'
                        : cameraStatus === 'NOT_SUPPORTED'
                          ? 'Kamera Tidak Tersedia'
                          : 'Kamera Pemindai Siap Digunakan'}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {cameraErrorMsg ||
                      'Klik tombol di bawah untuk memindai QR Code voucher langsung lewat kamera, atau unggah gambar QR.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => startCamera(facingMode)}
                    disabled={cameraStatus === 'REQUESTING'}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Buka Kamera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold border border-white/15 flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah Foto QR</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Secondary Camera Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Pindai dari File Gambar QR</span>
            </button>

            <button
              type="button"
              onClick={handleToggleCameraFacing}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <SwitchCamera className="w-3.5 h-3.5 text-slate-500" />
              <span>{activeCameraLabel}</span>
            </button>
          </div>

          {/* Encrypted QR Pass Test Bench & Manual Payload Verification */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Verifikasi Payload / Uji QR Terenkripsi</span>
              </span>
              <span className="text-[11px] font-mono text-slate-400">AES-256 · jsQR</span>
            </div>

            {vouchers.length > 0 && (
              <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.08]">
                {previewQrDataUrl && (
                  <img
                    src={previewQrDataUrl}
                    alt="Pratinjau QR Voucher Terenkripsi"
                    className="w-16 h-16 rounded-md border border-slate-200 shrink-0 bg-white"
                  />
                )}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <select
                    aria-label="Pilih voucher untuk diuji QR terenkripsi"
                    value={previewVoucherId}
                    onChange={(e) => setPreviewVoucherId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#16161A] text-slate-900 dark:text-white text-[11px] font-semibold"
                  >
                    {vouchers.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.code} — {v.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleDecodeSampleQrImage}
                    className="w-full py-1.5 px-3 rounded-lg bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ScanLine className="w-3.5 h-3.5" />
                    <span>Pindai &amp; Dekripsi QR Terenkripsi Ini</span>
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleManualVerifySubmit} className="flex gap-2">
              <input
                type="text"
                value={manualPayloadInput}
                onChange={(e) => setManualPayloadInput(e.target.value)}
                placeholder="Tempel payload QR (ISLAMICITYPAY://... atau kode)"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121215] text-slate-900 dark:text-white font-mono text-[11px] focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold whitespace-nowrap shrink-0"
              >
                Dekripsi
              </button>
            </form>
          </div>
        </div>

        {/* Right: Instant Decrypted Voucher & Authenticity Verification Panel */}
        <div className="xl:col-span-6 space-y-4">
          {isDecrypting ? (
            <div className="p-8 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16161A] text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin mx-auto" />
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Mendekripsi &amp; Memvalidasi Tanda Tangan Voucher...
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Memeriksa integritas SHA-256, payload AES-256-GCM, dan registry DSN-MUI.
              </p>
            </div>
          ) : verificationResult ? (
            <div className="space-y-4">
              {/* Verification Status Banner */}
              <div
                className={`p-4 rounded-xl border space-y-2 ${
                  verificationResult.status === 'VERIFIED'
                    ? 'bg-emerald-500/[0.08] border-emerald-500/35'
                    : verificationResult.status === 'WARNING'
                      ? 'bg-amber-500/[0.08] border-amber-500/35'
                      : 'bg-rose-500/[0.08] border-rose-500/35'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {verificationResult.status === 'VERIFIED' ? (
                      <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : verificationResult.status === 'WARNING' ? (
                      <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    ) : (
                      <ShieldAlert className="w-6 h-6 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {verificationResult.headline}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                        {verificationResult.subheadline}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Unboxed Metadata Line */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-1">
                  <span>{verificationResult.payloadFormat}</span>
                  <span aria-hidden="true">·</span>
                  <span>Pukul {verificationResult.verifiedAt}</span>
                  <span aria-hidden="true">·</span>
                  <span>{verificationResult.latencyMs} ms</span>
                </div>
              </div>

              {/* Decrypted Voucher Details */}
              {verificationResult.voucher && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] space-y-3">
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/[0.08]">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 block">
                        {verificationResult.voucher.shariaContract} ·{' '}
                        {verificationResult.voucher.securityLevel}
                      </span>
                      <h4 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                        {verificationResult.voucher.title}
                      </h4>
                      <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        Kode: {verificationResult.voucher.code}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] text-slate-400 block">Sisa Saldo</span>
                      <span className="text-base font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        Rp{' '}
                        {verificationResult.voucher.remainingBalance.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Penerima (Mustahiq)</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {verificationResult.voucher.beneficiaryName}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Nilai Awal</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                        Rp {verificationResult.voucher.faceValue.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Masa Berlaku</span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {verificationResult.voucher.expiryDate}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Kuota Pemakaian</span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {verificationResult.voucher.totalUsageCount} /{' '}
                        {verificationResult.voucher.maxUsageCount} kali
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-white/[0.08] text-xs space-y-1">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Store className="w-3.5 h-3.5" />
                      <span>Merchant Halal Terdaftar:</span>
                    </span>
                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                      {verificationResult.voucher.merchantsAllowed.join(' · ')}
                    </div>
                  </div>

                  {/* Decrypted Plaintext Payload Inspector */}
                  {verificationResult.decryptedSummary.decryptedPlaintext && (
                    <div className="p-2.5 rounded-lg bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.06] space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1">
                          <Lock className="w-3 h-3 text-emerald-500" />
                          <span>Payload Terdekripsi (Plaintext):</span>
                        </span>
                        {verificationResult.decryptedSummary.cipherIv && (
                          <span className="font-mono">
                            IV: {verificationResult.decryptedSummary.cipherIv.substring(0, 12)}
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300 break-all">
                        {verificationResult.decryptedSummary.decryptedPlaintext}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Cryptographic Verification Checklist */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#16161A] border border-slate-200 dark:border-white/[0.08] space-y-2.5">
                <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Hasil Audit Kriptografi &amp; Keaslian</span>
                </div>
                <div className="space-y-2">
                  {verificationResult.checks.map((check) => (
                    <div
                      key={check.id}
                      className="flex items-start justify-between gap-2 text-xs pb-2 last:pb-0 border-b last:border-b-0 border-slate-200/70 dark:border-white/[0.06]"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        {check.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="font-bold text-slate-800 dark:text-slate-200">
                            {check.label}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono break-all">
                            {check.detail}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold shrink-0 ${
                          check.passed
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {check.passed ? 'SAH' : 'GAGAL'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {verificationResult.voucher && verificationResult.isAuthentic && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      onRedeemVoucher(verificationResult.voucher!);
                    }}
                    className="flex-1 min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Tebus Voucher Sekarang</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                {verificationResult.voucher && (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      onViewDetails(verificationResult.voucher!);
                    }}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#16161A] hover:bg-slate-50 dark:hover:bg-white/[0.05] text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Detail Lengkap</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setVerificationResult(null);
                    void startCamera(facingMode);
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Pindai Lagi</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-white/[0.12] bg-slate-50/70 dark:bg-white/[0.02] space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Hasil Dekripsi &amp; Verifikasi Akan Muncul di Sini
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Saat kamera mendeteksi QR Code IslamiCityPay, sistem langsung mendekripsi payload AES-256, memvalidasi hash SHA-256 &amp; tanda tangan DSN-MUI, serta menampilkan saldo dan rincian penerima secara instan.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-600 dark:text-slate-300 pt-1">
                <div className="p-3 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.06] space-y-1">
                  <div className="font-bold text-slate-800 dark:text-slate-100">
                    Protokol Didukung
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Dynamic TOTP QR, URI Terenkripsi AES-256, dan Pass Digital PNG.
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/[0.06] space-y-1">
                  <div className="font-bold text-slate-800 dark:text-slate-100">
                    Perlindungan Anti-Pemalsuan
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Deteksi cepat hash rusak, kupon kedaluwarsa, atau TOTP tidak aktif.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Recent Verified Scans History (Session) */}
          {recentScans.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-white/[0.08] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Riwayat Pemindaian Sesi Ini ({recentScans.length})</span>
                </span>
              </div>
              <div className="space-y-1.5">
                {recentScans.map((scan, idx) => (
                  <button
                    key={`${scan.verifiedAt}-${idx}`}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setVerificationResult(scan);
                    }}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-[#16161A] hover:border-emerald-500/40 border border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-2 text-left text-xs transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {scan.isAuthentic ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="font-mono font-bold text-slate-900 dark:text-white truncate">
                          {scan.decryptedSummary.voucherCode}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {scan.voucher?.title || scan.headline}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                      {scan.verifiedAt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, RefreshCw, RotateCcw, Upload, X } from "lucide-react";

export function CameraModal({
  open,
  onClose,
  onCapture,
}: {
  open: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
}) {
  if (!open) return null;
  return <CameraModalInner onClose={onClose} onCapture={onCapture} />;
}

function CameraModalInner({
  onClose,
  onCapture,
}: {
  onClose: () => void;
  onCapture: (file: File) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(true);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const capturedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    capturedUrlRef.current = capturedUrl;
  }, [capturedUrl]);

  useEffect(() => {
    return () => {
      if (capturedUrlRef.current) URL.revokeObjectURL(capturedUrlRef.current);
    };
  }, []);

  function stopStream() {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  useEffect(() => {
    if (capturedUrl) {
      stopStream();
      return;
    }

    let cancelled = false;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) {
          setError(
            "Live camera preview is unavailable in this browser context. Use the device camera option below.",
          );
          setStarting(false);
        }
        return;
      }

      try {
        stopStream();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof Error && err.name === "NotAllowedError"
              ? "Camera permission was denied. Allow camera access or use the device camera fallback below."
              : "Could not access a camera on this device. You can still use the device camera fallback below.";
          setError(msg);
        }
      } finally {
        if (!cancelled) setStarting(false);
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facingMode, capturedUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function takeSnapshot() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const maxDim = 1600;
    let width = video.videoWidth;
    let height = video.videoHeight;
    if (width > maxDim || height > maxDim) {
      const scale = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const stamp = new Date()
          .toISOString()
          .replace(/[:.]/g, "-")
          .slice(0, 19);
        const file = new File([blob], `bill-${stamp}.jpg`, {
          type: "image/jpeg",
          lastModified: Date.now(),
        });
        const url = URL.createObjectURL(blob);
        setCapturedFile(file);
        setCapturedUrl(url);
      },
      "image/jpeg",
      0.85,
    );
  }

  function retake() {
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl(null);
    setCapturedFile(null);
    setError("");
    setStarting(true);
  }

  function acceptCapture() {
    if (!capturedFile) return;
    onCapture(capturedFile);
    onClose();
  }

  function handleFallbackChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      onCapture(file);
      onClose();
    }
    e.target.value = "";
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Take bill photo"
    >
      <div className="w-full max-w-xl rounded-2xl bg-[#1c1915] text-white overflow-hidden shadow-2xl border border-white/10">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Camera className="size-4 text-[#e8c07a]" />
            <h3 className="text-sm font-medium">
              {capturedUrl ? "Review bill photo" : "Capture bill photo"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-full bg-white/10 grid place-items-center hover:bg-white/20"
            aria-label="Close camera"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="relative bg-black aspect-[4/3] sm:aspect-video flex items-center justify-center overflow-hidden">
          {capturedUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={capturedUrl}
              alt="Captured bill preview"
              className="h-full w-full object-contain"
            />
          ) : error ? (
            <div className="p-6 text-center space-y-4 max-w-sm">
              <p className="text-sm text-white/85">{error}</p>
              <button
                type="button"
                onClick={() => fallbackInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#e8c07a] px-4 py-2.5 text-sm font-medium text-[#2c2416] hover:bg-[#f0cf93]"
              >
                <Upload className="size-4" />
                Open device camera
              </button>
              <input
                ref={fallbackInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFallbackChange}
                className="hidden"
              />
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className="h-full w-full object-cover"
              />
              {starting ? (
                <div className="absolute inset-0 grid place-items-center bg-black/50 text-xs text-white/80">
                  Starting camera…
                </div>
              ) : null}
            </>
          )}
        </div>

        <div className="px-4 py-3.5 flex items-center justify-between gap-3 bg-[#24201b]">
          {capturedUrl ? (
            <>
              <button
                type="button"
                onClick={retake}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm hover:bg-white/10"
              >
                <RotateCcw className="size-4" />
                Retake
              </button>
              <button
                type="button"
                onClick={acceptCapture}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#4d6f3c] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#5b8247]"
              >
                <Check className="size-4" />
                Use photo
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStarting(true);
                  setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
                }}
                disabled={Boolean(error)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-3 py-2.5 text-xs sm:text-sm hover:bg-white/10 disabled:opacity-40"
              >
                <RefreshCw className="size-4" />
                <span className="hidden sm:inline">Flip camera</span>
                <span className="sm:hidden">Flip</span>
              </button>
              <button
                type="button"
                onClick={takeSnapshot}
                disabled={starting || Boolean(error)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#e8c07a] px-4 py-2.5 text-sm font-medium text-[#2c2416] hover:bg-[#f0cf93] disabled:opacity-40"
              >
                <Camera className="size-4" />
                Capture photo
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

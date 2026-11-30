"use client";

import { useEffect, useRef, useState } from "react";
import { readPatientCode } from "@/lib/visit";
import messages from "@/messages/en.json";

const t = messages.visit.scan;

/** How often a video frame is decoded, in milliseconds. */
const SCAN_INTERVAL_MS = 200;

/** Which message to show when the camera cannot be opened. */
export function cameraProblem(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return t.denied;
  if (name === "NotFoundError" || name === "OverconstrainedError") return t.noCamera;
  return t.failed;
}

/**
 * Reads the patient's QR code with the camera. Frames are decoded in the
 * browser with jsQR (loaded only when scanning starts); nothing leaves it.
 */
export function QrScanner({ onPatient, onClose }: { onPatient: (address: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  // The camera starts once; a new callback from the parent must not restart it.
  const found = useRef(onPatient);
  useEffect(() => {
    found.current = onPatient;
  }, [onPatient]);
  const [problem, setProblem] = useState<string | null>(null);
  const [wrongCode, setWrongCode] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let stopped = false;

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("no camera API", "NotFoundError");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        const { default: jsQR } = await import("jsqr");
        if (stopped || !video.current) return;
        video.current.srcObject = stream;
        await video.current.play();

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true });
        timer = setInterval(() => {
          const frame = video.current;
          if (!frame || !context || frame.videoWidth === 0) return;
          canvas.width = frame.videoWidth;
          canvas.height = frame.videoHeight;
          context.drawImage(frame, 0, 0);
          const image = context.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" });
          if (!code) return;
          const address = readPatientCode(code.data);
          if (!address) {
            setWrongCode(true);
            return;
          }
          clearInterval(timer);
          found.current(address);
        }, SCAN_INTERVAL_MS);
      } catch (error) {
        if (!stopped) setProblem(cameraProblem(error));
      }
    }

    void start();
    return () => {
      stopped = true;
      clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="mt-4 rounded-md border border-line bg-card p-4">
      {problem ? (
        <p role="alert" className="text-pulse">
          {problem}
        </p>
      ) : (
        <>
          <video ref={video} muted playsInline aria-label={t.videoLabel} className="aspect-square w-full max-w-sm rounded-sm bg-ink object-cover" />
          <p role="status" className={`mt-3 ${wrongCode ? "text-pulse" : "text-chart"}`}>
            {wrongCode ? t.wrongCode : t.pointCamera}
          </p>
        </>
      )}
      <button type="button" onClick={onClose} className="mt-3 min-h-11 rounded-md border border-line px-6">
        {t.close}
      </button>
    </div>
  );
}

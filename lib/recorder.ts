/**
 * Ride-along audio capture.
 *
 * Real mode: MediaRecorder over getUserMedia. iOS Safari 14.5+ supports
 * MediaRecorder with audio/mp4; older versions and denied permissions fall
 * back to SIMULATED mode where the session is tracked (timer, notes, AI
 * pipeline) without actual audio bytes. The two modes are explicitly
 * separated so the UI can label them honestly.
 */

export type CaptureMode = "real" | "simulated";

export interface RecorderHandle {
  mode: CaptureMode;
  mimeType: string | null;
  pause(): void;
  resume(): void;
  /** Stops capture and resolves with the audio blob (null in simulated mode). */
  stop(): Promise<Blob | null>;
}

export type RecorderStartResult =
  | { ok: true; handle: RecorderHandle }
  | { ok: false; reason: "denied" | "unsupported" | "error" };

function pickMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c)) return c;
  }
  return "";
}

export function isRealCaptureSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== "undefined"
  );
}

export async function startAudioCapture(): Promise<RecorderStartResult> {
  if (!isRealCaptureSupported()) {
    return { ok: false, reason: "unsupported" };
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    const name = err instanceof DOMException ? err.name : "";
    return {
      ok: false,
      reason: name === "NotAllowedError" || name === "SecurityError" ? "denied" : "error",
    };
  }

  try {
    const mimeType = pickMimeType();
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.start(1000);

    const handle: RecorderHandle = {
      mode: "real",
      mimeType: recorder.mimeType || mimeType || null,
      pause() {
        if (recorder.state === "recording") recorder.pause();
      },
      resume() {
        if (recorder.state === "paused") recorder.resume();
      },
      stop() {
        return new Promise<Blob | null>((resolve) => {
          recorder.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
            resolve(new Blob(chunks, { type: recorder.mimeType || "audio/mp4" }));
          };
          if (recorder.state !== "inactive") {
            recorder.stop();
          } else {
            stream.getTracks().forEach((t) => t.stop());
            resolve(null);
          }
        });
      },
    };
    return { ok: true, handle };
  } catch {
    stream.getTracks().forEach((t) => t.stop());
    return { ok: false, reason: "error" };
  }
}

/** Simulated capture: same interface, no audio bytes. Never fails. */
export function startSimulatedCapture(): RecorderHandle {
  return {
    mode: "simulated",
    mimeType: null,
    pause() {},
    resume() {},
    stop: () => Promise.resolve(null),
  };
}

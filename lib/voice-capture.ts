"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Mic capture pipeline for ChatGPT-style voice chat.
 *
 * One getUserMedia stream feeds BOTH:
 *   1. MediaRecorder → records the whole utterance into a Blob
 *   2. AnalyserNode  → live levels for the voice-meter UI
 *
 * Sharing the stream avoids two permission prompts AND keeps level
 * meter perfectly in sync with what actually gets uploaded.
 *
 * Lifecycle:
 *   start()  → opens mic, begins recording, starts level updates
 *   stop()   → stops the recorder + closes the mic, returns the Blob
 *
 * `level` is an array of 5 numbers [0..1] updated via rAF. Drawn by
 * <VoiceMeter />.
 */
export function useVoiceCapture() {
  const [recording, setRecording] = useState(false);
  const [level, setLevel] = useState<number[]>([0.1, 0.1, 0.1, 0.1, 0.1]);
  const [supported, setSupported] = useState(true);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      !navigator.mediaDevices ||
      typeof MediaRecorder === "undefined" ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setSupported(false);
    }
  }, []);

  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    try {
      void ctxRef.current?.close();
    } catch {}
    ctxRef.current = null;
    recorderRef.current = null;
    setLevel([0.1, 0.1, 0.1, 0.1, 0.1]);
  }, []);

  const start = useCallback(async (): Promise<boolean> => {
    if (recording) return true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      streamRef.current = stream;

      // ── Recorder ────────────────────────────────────────────────
      // Try the best codec available. iOS will use mp4/aac, most
      // others will pick webm/opus. Whisper accepts both.
      const tryTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/mp4;codecs=mp4a.40.2",
      ];
      let mimeType: string | undefined;
      for (const t of tryTypes) {
        if (
          typeof MediaRecorder.isTypeSupported === "function" &&
          MediaRecorder.isTypeSupported(t)
        ) {
          mimeType = t;
          break;
        }
      }
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.start(250); // periodic chunks so stop is fast
      recorderRef.current = recorder;

      // ── Analyser ───────────────────────────────────────────────
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new Ctx();
      ctxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const ana = ctx.createAnalyser();
      ana.fftSize = 256;
      ana.smoothingTimeConstant = 0.4;
      src.connect(ana);
      const timeBuf = new Uint8Array(ana.fftSize);

      const tick = () => {
        if (!ctxRef.current) return;
        // Use TIME-DOMAIN data → instantaneous waveform → far more
        // responsive than frequency bucketing (which fixed only 2 of
        // the 5 bars per user's earlier complaint). We compute peak
        // amplitude over 5 equal time slices.
        ana.getByteTimeDomainData(timeBuf as unknown as Uint8Array<ArrayBuffer>);
        const N = timeBuf.length;
        const slice = Math.floor(N / 5);
        const out: number[] = [];
        for (let i = 0; i < 5; i++) {
          let peak = 0;
          for (let j = 0; j < slice; j++) {
            // Each sample is 0..255 centered at 128. Distance from 128
            // = amplitude.
            const dev = Math.abs((timeBuf[i * slice + j] ?? 128) - 128);
            if (dev > peak) peak = dev;
          }
          // Normalize to 0..1, then boost low end so quiet voices
          // still show movement.
          const v = peak / 128;
          out.push(Math.min(1, Math.pow(v, 0.55) * 1.6));
        }
        setLevel(out);
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      setRecording(true);
      return true;
    } catch (err) {
      console.error("[voice-capture] start failed", err);
      cleanup();
      return false;
    }
  }, [recording, cleanup]);

  const stop = useCallback(async (): Promise<Blob | null> => {
    const rec = recorderRef.current;
    if (!rec || !recording) {
      cleanup();
      setRecording(false);
      return null;
    }
    return new Promise<Blob | null>((resolve) => {
      rec.onstop = () => {
        const type = rec.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        chunksRef.current = [];
        cleanup();
        setRecording(false);
        resolve(blob.size > 0 ? blob : null);
      };
      try {
        rec.stop();
      } catch {
        cleanup();
        setRecording(false);
        resolve(null);
      }
    });
  }, [recording, cleanup]);

  // Unmount safety — release the mic if the component disappears mid-
  // recording (e.g., user tabs away).
  useEffect(() => {
    return () => {
      try {
        recorderRef.current?.stop();
      } catch {}
      cleanup();
    };
  }, [cleanup]);

  return { recording, level, supported, start, stop };
}

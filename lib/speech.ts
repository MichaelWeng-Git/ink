"use client";

import { useEffect, useRef, useState } from "react";

type SR = {
  start: () => void;
  stop: () => void;
  abort: () => void;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((e: { results: { 0: { transcript: string } }[] }) => void)
    | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

/**
 * Browser SpeechRecognition wrapper. Continuous + interim — same trick
 * Typeless uses: tap to start, tap to stop, transcript accumulates
 * while user speaks.
 *
 * Returns:
 *   supported  — true if the platform has SpeechRecognition at all
 *   listening  — true while the mic is open
 *   transcript — what's been heard so far (resets between sessions)
 *   start/stop — toggle the mic
 *   setTranscript — caller can clear it after sending
 *   error      — last error code, or null
 */
export function useSpeechRecognition(lang = "zh-CN") {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SR | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: new () => SR;
      webkitSpeechRecognition?: new () => SR;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    setSupported(true);
    const r = new Ctor();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      const parts: string[] = [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const results = e.results as unknown as any[];
      for (let i = 0; i < results.length; i++) {
        const t = results[i][0]?.transcript;
        if (t) parts.push(t);
      }
      setTranscript(parts.join(""));
    };
    r.onend = () => setListening(false);
    r.onerror = (e) => {
      setError(e.error);
      setListening(false);
    };
    recRef.current = r;
    return () => {
      try {
        r.abort();
      } catch {}
    };
  }, [lang]);

  const start = () => {
    if (!recRef.current) return;
    setError(null);
    setTranscript("");
    try {
      recRef.current.start();
      setListening(true);
    } catch {
      // Already listening — fine, no-op
    }
  };

  const stop = () => {
    if (!recRef.current) return;
    try {
      recRef.current.stop();
    } catch {}
    setListening(false);
  };

  return { supported, listening, transcript, error, start, stop, setTranscript };
}

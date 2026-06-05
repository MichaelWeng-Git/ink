"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

type SR = {
  start: () => void;
  stop: () => void;
  abort: () => void;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type SREvent = {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string; confidence: number };
  }>;
};

declare global {
  interface Window {
    webkitSpeechRecognition?: new () => SR;
    SpeechRecognition?: new () => SR;
  }
}

type Result = "ok" | "close" | "off" | null;

export function SpeakingPractice({ hanzi }: { hanzi: string }) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState<string>("");
  const [result, setResult] = useState<Result>(null);
  const recRef = useRef<SR | null>(null);

  useEffect(() => {
    const Ctor =
      typeof window !== "undefined"
        ? (window.SpeechRecognition || window.webkitSpeechRecognition)
        : undefined;
    setSupported(!!Ctor);
  }, []);

  const start = () => {
    const Ctor =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "zh-CN";
    rec.interimResults = false;
    rec.continuous = false;
    setHeard("");
    setResult(null);
    setListening(true);

    rec.onresult = (e: SREvent) => {
      const last = e.results[e.results.length - 1];
      const text = last[0].transcript.trim();
      setHeard(text);

      const norm = (s: string) =>
        s.replace(/[\s.，。！？!?,]/g, "").toLowerCase();
      const target = norm(hanzi);
      const said = norm(text);
      if (said === target) setResult("ok");
      else if (said.includes(target) || target.includes(said))
        setResult("close");
      else setResult("off");
    };
    rec.onerror = () => {
      setListening(false);
      setResult("off");
    };
    rec.onend = () => setListening(false);

    rec.start();
    recRef.current = rec;
  };

  const stop = () => {
    recRef.current?.stop();
    setListening(false);
  };

  if (supported === null) return null;
  if (supported === false) {
    return (
      <Button variant="outline" size="sm" disabled>
        Mic not supported
      </Button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {!listening ? (
        <Button variant="outline" size="sm" onClick={start}>
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" />
            <line x1="8" y1="23" x2="16" y2="23" />
          </svg>
          Speak
        </Button>
      ) : (
        <Button variant="cinnabar" size="sm" onClick={stop}>
          ● Listening…
        </Button>
      )}
      {heard && (
        <div className="text-xs text-muted-foreground">
          Heard: <span className="font-hanzi">{heard}</span>
        </div>
      )}
      {result === "ok" && <Badge variant="cinnabar">✓ Match</Badge>}
      {result === "close" && <Badge variant="secondary">Close — try again</Badge>}
      {result === "off" && <Badge variant="outline">Didn&apos;t catch that</Badge>}
    </div>
  );
}

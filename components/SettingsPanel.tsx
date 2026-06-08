"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { read, write, type Progress } from "@/lib/progress";

const PROGRESS_KEY = "mandarin.progress.v1";
const API_KEY_KEY = "mandarin.api-key";

export default function SettingsPanel() {
  const [apiKey, setApiKey] = useState("");
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      setApiKey(window.localStorage.getItem(API_KEY_KEY) ?? "");
    } catch {}
  }, []);

  const saveApiKey = (value: string) => {
    setApiKey(value);
    try {
      if (value) window.localStorage.setItem(API_KEY_KEY, value);
      else window.localStorage.removeItem(API_KEY_KEY);
    } catch {}
  };

  const exportData = () => {
    const data = read();
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `mandarin-progress-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importData = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Progress;
      if (typeof parsed !== "object" || !parsed || !parsed.words) {
        throw new Error("Not a valid progress file.");
      }
      write({
        words: parsed.words ?? {},
        lessons: parsed.lessons ?? {},
        quizzes: parsed.quizzes ?? {},
        activity: parsed.activity ?? {},
        // `mistakes` was added to the Progress schema later but the
        // import path here never picked it up — TS surfaced the gap.
        // Falling back to {} keeps the import safe for legacy export
        // files that pre-date the field.
        mistakes: parsed.mistakes ?? {},
        last: parsed.last,
      });
      const wordCount = Object.keys(parsed.words ?? {}).length;
      setImportMessage(`Imported ${wordCount} words.`);
    } catch (e) {
      setImportMessage(
        e instanceof Error ? `Import failed: ${e.message}` : "Import failed.",
      );
    }
  };

  const wipe = () => {
    if (
      typeof window === "undefined" ||
      !window.confirm("Erase all progress? This cannot be undone.")
    )
      return;
    try {
      window.localStorage.removeItem(PROGRESS_KEY);
      window.dispatchEvent(new Event("mandarin:progress"));
    } catch {}
    setImportMessage("Progress erased.");
  };

  return (
    <div className="space-y-5">
      {/* Progress */}
      <Card className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Progress</h2>
            <p className="text-sm text-muted-foreground">
              Backup your ratings, lessons, and quiz history.
            </p>
          </div>
          <Badge variant="outline">JSON</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="default" size="sm" onClick={exportData}>
            Export
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
          >
            Import…
          </Button>
          <Button variant="outline" size="sm" onClick={wipe}>
            Erase
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) importData(file);
              e.target.value = "";
            }}
          />
        </div>
        {importMessage && (
          <div className="mt-3 text-xs text-muted-foreground">{importMessage}</div>
        )}
      </Card>


      {/* API key */}
      <Card className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Anthropic API key
            </h2>
            <p className="text-sm text-muted-foreground">
              For the AI conversation partner. Stored only in this browser. Get
              one at{" "}
              <a
                className="underline hover:text-foreground"
                href="https://console.anthropic.com/settings/keys"
                target="_blank"
                rel="noreferrer"
              >
                console.anthropic.com
              </a>
              .
            </p>
          </div>
        </div>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => saveApiKey(e.target.value)}
          placeholder="sk-ant-…"
          className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        />
        <p className="mt-2 text-xs text-muted-foreground">
          {apiKey ? "Saved locally." : "No key set — chat will be disabled."}
        </p>
      </Card>
    </div>
  );
}

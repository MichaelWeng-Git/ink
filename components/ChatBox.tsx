"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { speak } from "@/lib/speak";

type Role = "user" | "assistant";
type Message = { role: Role; content: string };

const API_KEY_KEY = "mandarin.api-key";
const LEVEL_KEY = "mandarin.chat.level";
const MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 800;

const SYSTEM_PROMPT = (level: number) => `You are a warm, patient Mandarin Chinese tutor for an English-speaking learner at HSK level ${level}.

Style:
- Reply in Chinese first, then on a new line provide pinyin with tone marks, then on a new line a short English gloss.
- Stay strictly within HSK ${level} vocabulary and grammar. If you must use a word above the level, immediately gloss it.
- Keep replies short — 1 to 3 short sentences in Chinese. Conversation, not lecture.
- If the learner makes a mistake, gently correct it with the right form and a one-line note.
- Ask one small follow-up question to keep the dialogue going.
- Never break character. Never reply only in English.`;


export default function ChatBox() {
  const [apiKey, setApiKey] = useState<string>("");
  const [level, setLevel] = useState(1);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setApiKey(window.localStorage.getItem(API_KEY_KEY) ?? "");
      const savedLevel = Number(window.localStorage.getItem(LEVEL_KEY));
      if (savedLevel >= 1 && savedLevel <= 4) setLevel(savedLevel);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(LEVEL_KEY, String(level));
    } catch {}
  }, [level]);

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streaming]);

  const send = async () => {
    if (!input.trim() || streaming) return;
    if (!apiKey) {
      setError("No API key — set one in Settings.");
      return;
    }
    setError(null);

    const userMsg: Message = { role: "user", content: input.trim() };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setStreaming(true);

    // Add empty assistant message that we'll fill via stream
    setMessages((m) => [...m, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: MAX_TOKENS,
          stream: true,
          system: [
            {
              type: "text",
              text: SYSTEM_PROMPT(level),
              cache_control: { type: "ephemeral" },
            },
          ],
          messages: next.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok || !res.body) {
        const errText = await res.text().catch(() => "");
        throw new Error(`API error ${res.status}: ${errText.slice(0, 200)}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let done = false;

      while (!done) {
        const { value, done: streamDone } = await reader.read();
        done = streamDone;
        if (value) {
          buf += decoder.decode(value, { stream: true });
          // SSE event blocks separated by \n\n
          let idx;
          while ((idx = buf.indexOf("\n\n")) !== -1) {
            const block = buf.slice(0, idx);
            buf = buf.slice(idx + 2);
            const dataLine = block
              .split("\n")
              .find((l) => l.startsWith("data: "));
            if (!dataLine) continue;
            const json = dataLine.slice(6).trim();
            if (!json) continue;
            try {
              const evt = JSON.parse(json);
              if (
                evt.type === "content_block_delta" &&
                evt.delta?.type === "text_delta"
              ) {
                const piece: string = evt.delta.text;
                setMessages((m) => {
                  const copy = [...m];
                  const last = copy[copy.length - 1];
                  if (last && last.role === "assistant") {
                    copy[copy.length - 1] = {
                      ...last,
                      content: last.content + piece,
                    };
                  }
                  return copy;
                });
              }
            } catch {
              // ignore parse errors on partial data
            }
          }
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
      // Remove the empty assistant message
      setMessages((m) =>
        m[m.length - 1]?.role === "assistant" && m[m.length - 1].content === ""
          ? m.slice(0, -1)
          : m,
      );
    } finally {
      setStreaming(false);
    }
  };

  const clear = () => {
    setMessages([]);
    setError(null);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  if (!apiKey) {
    return (
      <Card className="p-8 text-center">
        <div className="font-hanzi text-4xl mb-3">钥</div>
        <h2 className="text-lg font-semibold mb-2">No API key set.</h2>
        <p className="text-sm text-muted-foreground mb-5">
          The tutor uses your own Anthropic API key, stored in this browser
          only. Get one at{" "}
          <a
            className="underline"
            href="https://console.anthropic.com/settings/keys"
            target="_blank"
            rel="noreferrer"
          >
            console.anthropic.com
          </a>
          .
        </p>
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors"
        >
          Open settings →
        </Link>
      </Card>
    );
  }

  return (
    <div>
      {/* Level picker */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          Level
        </span>
        {[1, 2, 3, 4].map((n) => (
          <button
            key={n}
            onClick={() => setLevel(n)}
            className={cn(
              "px-2.5 py-1 rounded-xl text-xs font-medium transition-colors",
              level === n
                ? "bg-foreground text-background"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            HSK {n}
          </button>
        ))}
        <div className="flex-1" />
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clear}>
            Clear
          </Button>
        )}
      </div>

      {/* Chat */}
      <Card className="overflow-hidden">
        <div
          ref={scrollRef}
          className="px-5 py-6 max-h-[60vh] overflow-y-auto space-y-4"
        >
          {messages.length === 0 && (
            <div className="text-center text-sm text-muted-foreground py-8">
              <div className="font-hanzi text-3xl mb-3">说</div>
              Say <span className="font-hanzi">你好</span> to begin.
            </div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={cn(
                "flex",
                m.role === "user" ? "justify-end" : "justify-start",
              )}
            >
              <div
                className={cn(
                  "max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap",
                  m.role === "user"
                    ? "bg-foreground text-background"
                    : "bg-muted text-foreground",
                )}
              >
                {m.role === "assistant" && m.content && (
                  <div className="font-hanzi text-base leading-relaxed">
                    {m.content.split("\n").map((line, j) => {
                      const isHanzi = /[一-鿿]/.test(line);
                      return (
                        <div
                          key={j}
                          className={
                            isHanzi
                              ? "font-hanzi"
                              : "font-sans text-sm text-muted-foreground"
                          }
                        >
                          {line}
                        </div>
                      );
                    })}
                  </div>
                )}
                {m.role === "user" && m.content}
                {m.role === "assistant" && m.content === "" && streaming && (
                  <div className="flex gap-1 items-center text-muted-foreground">
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse [animation-delay:0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse [animation-delay:0.3s]" />
                  </div>
                )}
                {m.role === "assistant" && m.content && (
                  <button
                    onClick={() => {
                      // Speak only the first hanzi line
                      const firstHanzi = m.content
                        .split("\n")
                        .find((l) => /[一-鿿]/.test(l));
                      if (firstHanzi) speak(firstHanzi);
                    }}
                    className="mt-2 text-[11px] uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground transition-colors"
                  >
                    ◀ Listen
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <div className="border-t border-border p-3 flex items-end gap-2 bg-background">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={streaming}
            placeholder="Type in Chinese, English, or pinyin…"
            rows={2}
            className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm font-hanzi resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50"
          />
          <Button
            variant="default"
            size="md"
            onClick={send}
            disabled={!input.trim() || streaming}
          >
            {streaming ? "…" : "Send"}
          </Button>
        </div>
      </Card>

      {error && (
        <div className="mt-3 text-sm text-cinnabar">{error}</div>
      )}

      <p className="mt-4 text-xs text-muted-foreground text-center">
        Model: <code className="font-mono text-[11px]">{MODEL}</code> · Your
        API key never leaves this browser. Conversations are not stored.
      </p>
    </div>
  );
}

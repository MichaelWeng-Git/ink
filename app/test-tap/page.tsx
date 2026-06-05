"use client";

import { useState } from "react";

/**
 * Sanity-test page for iOS Safari tap debugging. Strictly the
 * minimum: one big button, one counter. No layouts, no portals, no
 * heroes, no sounds. If THIS button doesn't fire on iPhone, the
 * problem is not in our app — it's in the Safari instance.
 */
export default function TestTap() {
  const [count, setCount] = useState(0);
  const [last, setLast] = useState<string>("(never)");
  return (
    <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Tap test</h1>
      <p style={{ marginBottom: 8 }}>Count: <strong>{count}</strong></p>
      <p style={{ marginBottom: 24, color: "#555" }}>Last tap: {last}</p>

      <button
        type="button"
        onClick={() => {
          setCount((c) => c + 1);
          setLast(new Date().toLocaleTimeString());
        }}
        style={{
          display: "block",
          width: "100%",
          height: 80,
          fontSize: 22,
          fontWeight: 800,
          background: "#cc3838",
          color: "white",
          border: "none",
          borderRadius: 12,
          marginBottom: 12,
        }}
      >
        Tap me (onClick)
      </button>

      <button
        type="button"
        onPointerUp={() => {
          setCount((c) => c + 100);
          setLast("pointerup @ " + new Date().toLocaleTimeString());
        }}
        style={{
          display: "block",
          width: "100%",
          height: 80,
          fontSize: 22,
          fontWeight: 800,
          background: "#2a8755",
          color: "white",
          border: "none",
          borderRadius: 12,
          marginBottom: 12,
        }}
      >
        Tap me (onPointerUp — adds 100)
      </button>

      <a
        href="/today"
        style={{
          display: "block",
          width: "100%",
          height: 80,
          lineHeight: "80px",
          textAlign: "center",
          fontSize: 22,
          fontWeight: 800,
          background: "#2c3a8c",
          color: "white",
          textDecoration: "none",
          borderRadius: 12,
        }}
      >
        Navigate to /today (plain &lt;a&gt;)
      </a>
    </div>
  );
}

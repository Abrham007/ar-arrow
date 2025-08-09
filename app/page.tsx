"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const [room, setRoom] = useState(cryptoRandom());
  const router = useRouter();
  return (
    <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ background: "#0f172a", color: "white", padding: 24, borderRadius: 16, width: 380, maxWidth: "100%", display: "grid", gap: 12 }}>
        <h1 style={{ margin: 0 }}>AR Arrow Locator</h1>
        <p style={{ margin: 0, opacity: 0.8 }}>Share a room and point your phone to find each other.</p>
        <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
          Room ID
          <input value={room} onChange={(e) => setRoom(e.target.value)} style={input()} />
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <button style={btn()} onClick={() => router.push(`/r/${encodeURIComponent(room)}?side=a`)}>Join as A</button>
          <button style={btn("#06b6d4")} onClick={() => router.push(`/r/${encodeURIComponent(room)}?side=b`)}>Join as B</button>
        </div>
        <p style={{ fontSize: 12, opacity: 0.8, marginTop: 8 }}>
          Tip: On iOS, after pressing <b>Start</b>, you may need to confirm motion & camera permissions.
        </p>
      </div>
    </main>
  );
}

function cryptoRandom(len = 6) {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const a = new Uint8Array(len);
  crypto.getRandomValues(a);
  return Array.from(a).map((n) => alphabet[n % alphabet.length]).join("");
}

function btn(bg = "#22c55e") { return { background: bg, color: "white", border: 0, borderRadius: 10, padding: "10px 14px", fontWeight: 600, cursor: "pointer" as const }; }
function input() { return { background: "#111827", border: "1px solid #374151", padding: "8px 10px", borderRadius: 8, color: "white" }; }

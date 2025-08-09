"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { bearingDegrees, distanceMeters, norm360 } from "@/lib/geo";

type Coords = { lat: number; lng: number };

export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const side = (search.get("side") === "b" ? "b" : "a") as "a" | "b";
  const otherSide = side === "a" ? "b" : "a";

  const [self, setSelf] = useState<Coords | null>(null);
  const [other, setOther] = useState<(Coords & { heading?: number }) | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);

  const requestOrientationPermission = useCallback(async () => {
    try {
      // @ts-ignore
      if (typeof DeviceOrientationEvent !== "undefined" && typeof (DeviceOrientationEvent as any).requestPermission === "function") {
        const res = await (DeviceOrientationEvent as any).requestPermission();
        if (res !== "granted") throw new Error("Motion permission denied");
      }
    } catch (e: any) {
      setError(e?.message || "Orientation permission failed");
    }
  }, []);

  useEffect(() => {
    const handler = (ev: DeviceOrientationEvent) => {
      const anyEv: any = ev as any;
      let hdg: number | null = null;
      if (typeof anyEv.webkitCompassHeading === "number") {
        hdg = Number(anyEv.webkitCompassHeading);
      } else if (typeof ev.alpha === "number") {
        hdg = 360 - ev.alpha;
      }
      if (hdg != null && !Number.isNaN(hdg)) setHeading(norm360(hdg));
    };
    window.addEventListener("deviceorientation", handler as any, { passive: true });
    return () => window.removeEventListener("deviceorientation", handler as any);
  }, []);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (e: any) {
      setError(e?.message || "Camera access failed");
    }
  }, []);

  useEffect(() => {
    if (!sharing) return;
    if (!("geolocation" in navigator)) {
      setError("Geolocation not supported");
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const loc = { lat: latitude, lng: longitude };
        setSelf(loc);
        fetch(`/api/room/${id}/location`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ side, lat: loc.lat, lng: loc.lng, heading }),
        }).catch(() => {});
      },
      (err) => setError(err.message),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [sharing, id, side, heading]);

  useEffect(() => {
    if (!sharing) return;
    let stopped = false;
    async function poll() {
      try {
        const res = await fetch(`/api/room/${id}/location?side=${side}`);
        const data = await res.json();
        const o = data.other as { lat: number; lng: number; heading?: number } | undefined;
        if (o && !stopped) setOther(o);
      } catch {}
      if (!stopped) setTimeout(poll, 1000);
    }
    poll();
    return () => { stopped = true; };
  }, [sharing, id, side]);

  const inviteUrl = useMemo(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("side", otherSide);
    return url.toString();
  }, [otherSide]);

  const distance = useMemo(() => (self && other ? distanceMeters(self, other) : null), [self, other]);
  const bearingToOther = useMemo(() => (self && other ? bearingDegrees(self, other) : null), [self, other]);
  const arrowRotation = useMemo(() => {
    if (bearingToOther == null || heading == null) return 0;
    const diff = norm360(bearingToOther - heading);
    return diff;
  }, [bearingToOther, heading]);

  const start = async () => {
    await requestOrientationPermission();
    await startCamera();
    setSharing(true);
  };
  const stop = () => {
    setSharing(false);
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      videoRef.current.srcObject = null;
    }
  };

  return (
    <div style={{ height: "100svh", width: "100vw", position: "relative", background: "black" }}>
      <video ref={videoRef} playsInline muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }} />

      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
        <div
          aria-label="direction-arrow"
          style={{
            width: 0,
            height: 0,
            borderLeft: "30px solid transparent",
            borderRight: "30px solid transparent",
            borderBottom: "80px solid rgba(255,255,255,0.9)",
            transform: `translateY(-20px) rotate(${arrowRotation}deg)`,
            transition: "transform 120ms linear",
            filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.5))",
          }}
        />
      </div>

      <div style={{ position: "absolute", top: 12, left: 12, right: 12, display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between", pointerEvents: "auto" }}>
        <div style={{ color: "white", fontSize: 14, lineHeight: 1.4 }}>
          <div><b>Room:</b> {String(id)} — You are <b>{side.toUpperCase()}</b></div>
          <div>
            {distance != null ? (
              <span><b>Distance:</b> {distance < 1000 ? `${distance.toFixed(1)} m` : `${(distance/1000).toFixed(2)} km`}</span>
            ) : (
              <span>Waiting for other user…</span>
            )}
          </div>
          <div><b>Heading:</b> {heading != null ? `${Math.round(heading)}°` : "—"}</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {!sharing ? (
            <button onClick={start} style={btn()}>Start</button>
          ) : (
            <button onClick={stop} style={btn("#ef4444")}>Stop</button>
          )}
          <button onClick={() => navigator.clipboard.writeText(inviteUrl)} style={btn("#06b6d4")}>Copy Invite</button>
        </div>
      </div>

      {error && (
        <div style={{ position: "absolute", bottom: 12, left: 12, right: 12, color: "#fecaca", background: "#7f1d1d", padding: 12, borderRadius: 8 }}>
          {error}
        </div>
      )}

      <div style={{ position: "absolute", bottom: 12, left: 12, right: 12, color: "#e5e7eb", fontSize: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
        <span>Share this room with your friend. They should open the link and press <b>Start</b>.</span>
      </div>
    </div>
  );
}

function btn(bg = "#22c55e") {
  return {
    background: bg,
    color: "white",
    border: 0,
    borderRadius: 10,
    padding: "10px 14px",
    fontWeight: 600,
    cursor: "pointer" as const,
  };
}

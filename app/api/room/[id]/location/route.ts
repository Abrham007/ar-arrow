import { NextRequest, NextResponse } from "next/server";
import { getRoom, putLocation } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const roomId = params.id;
  const side = (new URL(req.url).searchParams.get("side") || "a") as "a" | "b";
  const room = getRoom(roomId);
  const other = side === "a" ? room.b : room.a;
  return NextResponse.json({ other });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const roomId = params.id;
  const body = await req.json();
  const { side, lat, lng, heading } = body as { side: "a" | "b"; lat: number; lng: number; heading?: number };
  putLocation(roomId, side, { lat, lng, heading, updatedAt: Date.now() });
  return NextResponse.json({ ok: true });
}

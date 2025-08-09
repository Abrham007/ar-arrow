// lib/store.ts – ultra-simple in-memory store (dev/demo only)
type RoomLocation = {
  lat: number;
  lng: number;
  heading?: number;
  updatedAt: number;
};

type RoomData = {
  a?: RoomLocation;
  b?: RoomLocation;
};

const rooms = new Map<string, RoomData>();

export function putLocation(roomId: string, who: "a" | "b", loc: RoomLocation) {
  const current = rooms.get(roomId) || {};
  (current as any)[who] = loc;
  rooms.set(roomId, current);
}

export function getRoom(roomId: string) {
  return rooms.get(roomId) || {};
}

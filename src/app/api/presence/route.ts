import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const TTL_MS = 45_000;

const globalPresence = globalThis as typeof globalThis & {
  __ba8akaPresence?: Map<string, number>;
};

if (!globalPresence.__ba8akaPresence) {
  globalPresence.__ba8akaPresence = new Map();
}

function pruneAndCount(): number {
  const map = globalPresence.__ba8akaPresence!;
  const now = Date.now();
  for (const [k, ts] of map.entries()) {
    if (now - ts > TTL_MS) {
      map.delete(k);
    }
  }
  return Math.max(1, map.size);
}

export async function GET() {
  return NextResponse.json({ success: true, online: pruneAndCount() });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      sid?: string;
      leave?: boolean;
    };
    const sid = String(body.sid || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
    const map = globalPresence.__ba8akaPresence!;

    if (sid) {
      if (body.leave) {
        map.delete(sid);
      } else {
        map.set(sid, Date.now());
      }
    }

    return NextResponse.json({ success: true, online: pruneAndCount() });
  } catch {
    return NextResponse.json({ success: true, online: pruneAndCount() });
  }
}

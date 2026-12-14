import express from "express";
import { createServer as createViteServer } from "vite";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const ROOM_CODE_REGEX = /^[A-Z0-9]{4,12}$/;
const ALLOWED_DIRECTIONS = new Set(["sales_to_admin", "admin_to_sales"]);
const MAX_ROOMS = 100;
const ROOM_TTL_MS = 24 * 60 * 60 * 1000;

interface StoredSyncSlot {
  packet: Record<string, unknown>;
  storedAt: number;
}

interface SyncRoom {
  sales_to_admin?: StoredSyncSlot;
  admin_to_sales?: StoredSyncSlot;
  updatedAt: number;
}

const syncRooms = new Map<string, SyncRoom>();

function pruneRooms() {
  const now = Date.now();
  for (const [code, room] of syncRooms.entries()) {
    if (now - room.updatedAt > ROOM_TTL_MS) {
      syncRooms.delete(code);
    }
  }
  while (syncRooms.size > MAX_ROOMS) {
    const oldestKey = syncRooms.keys().next().value;
    if (!oldestKey) break;
    syncRooms.delete(oldestKey);
  }
}

function getLocalIPv4Addresses(): string[] {
  const interfaces = os.networkInterfaces();
  const addresses: string[] = [];
  for (const group of Object.values(interfaces)) {
    if (!group) continue;
    for (const iface of group) {
      if (iface.family === "IPv4" && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  return addresses;
}

function isValidSyncPacketEnvelope(packet: unknown): packet is Record<string, unknown> {
  if (!packet || typeof packet !== "object" || Array.isArray(packet)) return false;
  const obj = packet as Record<string, unknown>;
  if (obj.protocolVersion !== 1) return false;
  if (typeof obj.packetId !== "string" || obj.packetId.length < 4 || obj.packetId.length > 100) {
    return false;
  }
  if (typeof obj.direction !== "string" || !ALLOWED_DIRECTIONS.has(obj.direction)) {
    return false;
  }
  if (typeof obj.createdAt !== "number" || !Number.isFinite(obj.createdAt)) {
    return false;
  }
  return true;
}

async function startServer() {
  const app = express();

  // CORS for mobile Hotspot LAN sync (supports Capacitor WebView & LAN browsers)
  app.use("/api/sync", (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use("/api/sync", express.json({ limit: "5mb" }));

  app.get("/api/sync/info", (_req, res) => {
    const addresses = getLocalIPv4Addresses();
    res.json({
      ok: true,
      port: PORT,
      localAddresses: addresses,
      suggestedUrls: addresses.map((ip) => `http://${ip}:${PORT}`),
      serverTime: Date.now(),
    });
  });

  app.post("/api/sync/push", (req, res) => {
    pruneRooms();
    const body = req.body as { roomCode?: unknown; packet?: unknown };
    const rawCode = typeof body?.roomCode === "string" ? body.roomCode.trim().toUpperCase() : "";

    if (!ROOM_CODE_REGEX.test(rawCode)) {
      res.status(400).json({ ok: false, error: "Invalid pairing code (use 4-12 letters/numbers)." });
      return;
    }

    if (!isValidSyncPacketEnvelope(body?.packet)) {
      res.status(400).json({ ok: false, error: "Invalid sync packet structure." });
      return;
    }

    const direction = body.packet.direction as "sales_to_admin" | "admin_to_sales";
    const existing = syncRooms.get(rawCode) ?? { updatedAt: Date.now() };
    const storedAt = Date.now();
    existing[direction] = {
      packet: body.packet,
      storedAt,
    };
    existing.updatedAt = storedAt;
    syncRooms.set(rawCode, existing);

    res.json({
      ok: true,
      roomCode: rawCode,
      direction,
      storedAt,
    });
  });

  app.get("/api/sync/pull", (req, res) => {
    pruneRooms();
    const rawCode =
      typeof req.query.roomCode === "string" ? req.query.roomCode.trim().toUpperCase() : "";
    const rawDirection =
      typeof req.query.direction === "string" ? req.query.direction.trim() : "";

    if (!ROOM_CODE_REGEX.test(rawCode)) {
      res.status(400).json({ ok: false, error: "Invalid pairing code." });
      return;
    }
    if (!ALLOWED_DIRECTIONS.has(rawDirection)) {
      res.status(400).json({ ok: false, error: "Invalid sync direction." });
      return;
    }

    const room = syncRooms.get(rawCode);
    const slot = room?.[rawDirection as "sales_to_admin" | "admin_to_sales"] ?? null;

    res.json({
      ok: true,
      roomCode: rawCode,
      direction: rawDirection,
      packet: slot?.packet ?? null,
      storedAt: slot?.storedAt ?? null,
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Bruktawit Boutique server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

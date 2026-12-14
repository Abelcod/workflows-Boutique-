import { format } from "date-fns";
import { Category, Customer, Item, Sale, Shop } from "../store";
import { formatETB } from "../utils";

export type UserRole = "admin" | "sales";

export type PendingChangeType =
  | "stock_edit"
  | "item_edit"
  | "item_create"
  | "item_delete";

export type PendingChangeStatus = "pending" | "approved" | "rejected";

export interface PendingChangeRequest {
  id: string;
  changeType: PendingChangeType;
  itemId: string;
  itemNumber: string;
  itemName: string;
  shopId: string;
  createdAt: number;
  createdByDeviceId: string;
  originalSnapshot: Partial<Item> | null;
  proposedSnapshot: Partial<Item> | null;
  summaryEn: string;
  summaryAm: string;
  status: PendingChangeStatus;
  reviewedAt?: number;
  adminNote?: string;
  adminAuthoritativeStock?: number;
  adminAuthoritativeItem?: Item | null;
}

export type SyncScheduleMode = "daily" | "interval" | "weekly";

export interface SyncSchedule {
  enabled: boolean;
  mode: SyncScheduleMode;
  dailyTime: string; // HH:mm
  intervalHours: number; // 1..72
  weekdays: number[]; // 0=Sun..6=Sat
  weeklyTime: string; // HH:mm
  updatedAt: number;
}

export const DEFAULT_SYNC_SCHEDULE: SyncSchedule = {
  enabled: true,
  mode: "daily",
  dailyTime: "19:30",
  intervalHours: 4,
  weekdays: [1, 2, 3, 4, 5, 6],
  weeklyTime: "19:30",
  updatedAt: 0,
};

export interface BetweenSyncItemBreakdown {
  itemId: string;
  itemNumber: string;
  name: string;
  quantity: number;
  revenue: number;
  belowBaseUnits: number;
}

export interface BetweenSyncSalesSummary {
  fromTimestamp: number | null;
  toTimestamp: number;
  transactionCount: number;
  totalUnitsSold: number;
  totalRevenue: number;
  totalProfit: number;
  belowBaseCount: number;
  itemBreakdown: BetweenSyncItemBreakdown[];
}

export type SyncDirection = "sales_to_admin" | "admin_to_sales";

export interface SyncPacket {
  protocolVersion: 1;
  packetId: string;
  direction: SyncDirection;
  createdAt: number;
  sinceTimestamp: number | null;
  senderDeviceId: string;
  senderRole: UserRole;
  compact?: boolean;
  salesDelta: Sale[];
  knownSaleIds: string[];
  betweenSyncSummary: BetweenSyncSalesSummary;
  pendingChanges: PendingChangeRequest[];
  approvalDecisions: PendingChangeRequest[];
  catalogSnapshot?: {
    shops: Shop[];
    categories: Category[];
    items: Item[];
    customers: Customer[];
  };
  syncSchedule?: SyncSchedule;
}

export interface SyncHistoryEntry {
  id: string;
  timestamp: number;
  direction: SyncDirection;
  channel: "hotspot" | "whatsapp_json" | "qr_code";
  salesCount: number;
  revenue: number;
  changesCount: number;
  decisionsCount: number;
}

export interface ReconciliationNotice {
  id: string;
  itemNumber: string;
  itemName: string;
  status: "approved" | "rejected";
  detailEn: string;
  detailAm: string;
  adminNote?: string;
}

export function computeBetweenSyncSummary(
  sales: Sale[],
  items: Item[],
  sinceTimestamp: number | null,
  shopId?: string | null
): BetweenSyncSalesSummary {
  const now = Date.now();
  const itemMap = new Map(items.map((i) => [i.id, i]));

  const filtered = sales.filter((s) => {
    if (shopId && s.shopId !== shopId) return false;
    if (sinceTimestamp && s.date <= sinceTimestamp) return false;
    return true;
  });

  let totalUnitsSold = 0;
  let totalRevenue = 0;
  let totalProfit = 0;
  let belowBaseCount = 0;

  const breakdownMap = new Map<string, BetweenSyncItemBreakdown>();

  for (const sale of filtered) {
    for (const line of sale.items) {
      const storeItem = itemMap.get(line.itemId);
      const basePrice = storeItem?.basePrice ?? storeItem?.price ?? 0;
      const unitCost =
        typeof line.costAtSale === "number"
          ? line.costAtSale
          : storeItem?.costPrice ?? 0;
      const isBelowBase = basePrice > 0 && line.priceAtSale < basePrice;

      totalUnitsSold += line.quantity;
      totalRevenue += line.priceAtSale * line.quantity;
      totalProfit += (line.priceAtSale - unitCost) * line.quantity;
      if (isBelowBase) belowBaseCount += line.quantity;

      const existing = breakdownMap.get(line.itemId);
      if (existing) {
        existing.quantity += line.quantity;
        existing.revenue += line.priceAtSale * line.quantity;
        if (isBelowBase) existing.belowBaseUnits += line.quantity;
      } else {
        breakdownMap.set(line.itemId, {
          itemId: line.itemId,
          itemNumber: storeItem?.itemNumber ?? "—",
          name: storeItem?.description ?? "Deleted Item",
          quantity: line.quantity,
          revenue: line.priceAtSale * line.quantity,
          belowBaseUnits: isBelowBase ? line.quantity : 0,
        });
      }
    }
  }

  return {
    fromTimestamp: sinceTimestamp,
    toTimestamp: now,
    transactionCount: filtered.length,
    totalUnitsSold,
    totalRevenue,
    totalProfit,
    belowBaseCount,
    itemBreakdown: Array.from(breakdownMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    ),
  };
}

function parseHHMM(timeStr: string): { hours: number; minutes: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec((timeStr || "").trim());
  if (!match) return { hours: 19, minutes: 30 };
  const hours = Math.min(23, Math.max(0, parseInt(match[1], 10)));
  const minutes = Math.min(59, Math.max(0, parseInt(match[2], 10)));
  return { hours, minutes };
}

export function computeNextSyncDue(
  schedule: SyncSchedule,
  lastSyncAt: number | null,
  now: number = Date.now()
): { nextDueAt: number | null; isDue: boolean; overdueMs: number } {
  if (!schedule.enabled) {
    return { nextDueAt: null, isDue: false, overdueMs: 0 };
  }

  const baseTime = lastSyncAt ?? now - 24 * 60 * 60 * 1000;

  if (schedule.mode === "interval") {
    const hours = Math.min(72, Math.max(1, Number(schedule.intervalHours) || 4));
    const nextDueAt = lastSyncAt
      ? lastSyncAt + hours * 3600_000
      : now; // Never synced yet -> due now
    const overdueMs = Math.max(0, now - nextDueAt);
    return { nextDueAt, isDue: now >= nextDueAt, overdueMs };
  }

  if (schedule.mode === "daily") {
    const { hours, minutes } = parseHHMM(schedule.dailyTime);
    const ref = new Date(baseTime);
    const candidate = new Date(
      ref.getFullYear(),
      ref.getMonth(),
      ref.getDate(),
      hours,
      minutes,
      0,
      0
    );
    if (candidate.getTime() <= baseTime) {
      candidate.setDate(candidate.getDate() + 1);
    }
    const nextDueAt = candidate.getTime();
    return {
      nextDueAt,
      isDue: now >= nextDueAt,
      overdueMs: Math.max(0, now - nextDueAt),
    };
  }

  // Weekly mode
  const days =
    Array.isArray(schedule.weekdays) && schedule.weekdays.length > 0
      ? schedule.weekdays
      : [1, 2, 3, 4, 5, 6];
  const { hours, minutes } = parseHHMM(schedule.weeklyTime);
  const ref = new Date(baseTime);

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(
      ref.getFullYear(),
      ref.getMonth(),
      ref.getDate() + offset,
      hours,
      minutes,
      0,
      0
    );
    if (days.includes(candidate.getDay()) && candidate.getTime() > baseTime) {
      const nextDueAt = candidate.getTime();
      return {
        nextDueAt,
        isDue: now >= nextDueAt,
        overdueMs: Math.max(0, now - nextDueAt),
      };
    }
  }

  return { nextDueAt: null, isDue: false, overdueMs: 0 };
}

export function validateSyncPacket(
  raw: unknown
): { valid: true; packet: SyncPacket } | { valid: false; errorEn: string; errorAm: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      valid: false,
      errorEn: "Invalid sync file. Expected a Bruktawit Boutique JSON sync package.",
      errorAm: "ልክ ያልሆነ የማመሳሰያ ፋይል። ትክክለኛ የብሩክታዊት ቡቲክ JSON ፋይል ይምረጡ።",
    };
  }

  const obj = raw as Record<string, unknown>;
  if (obj.protocolVersion !== 1) {
    return {
      valid: false,
      errorEn: "Unsupported sync packet version.",
      errorAm: "ይህ የማመሳሰያ ፋይል ስሪት አይደገፍም።",
    };
  }

  if (obj.direction !== "sales_to_admin" && obj.direction !== "admin_to_sales") {
    return {
      valid: false,
      errorEn: "Sync packet is missing a valid transfer direction.",
      errorAm: "የማመሳሰያ ፋይሉ ትክክለኛ የማስተላለፊያ አቅጣጫ የለውም።",
    };
  }

  if (
    typeof obj.packetId !== "string" ||
    typeof obj.createdAt !== "number" ||
    !Array.isArray(obj.salesDelta) ||
    !Array.isArray(obj.pendingChanges) ||
    !Array.isArray(obj.approvalDecisions)
  ) {
    return {
      valid: false,
      errorEn: "Sync packet is incomplete or corrupted.",
      errorAm: "የማመሳሰያ ፋይሉ የተሟላ አይደለም ወይም ተበላሽቷል።",
    };
  }

  if (obj.catalogSnapshot !== undefined) {
    const snap = obj.catalogSnapshot as Record<string, unknown>;
    if (
      !snap ||
      typeof snap !== "object" ||
      !Array.isArray(snap.shops) ||
      !Array.isArray(snap.categories) ||
      !Array.isArray(snap.items)
    ) {
      return {
        valid: false,
        errorEn: "Catalog data inside sync packet is invalid.",
        errorAm: "በማመሳሰያ ፋይሉ ውስጥ ያለው የእቃ ዝርዝር ትክክል አይደለም።",
      };
    }
  }

  return { valid: true, packet: obj as unknown as SyncPacket };
}

export function stripPhotosFromPacket(packet: SyncPacket): SyncPacket {
  if (!packet.catalogSnapshot) return { ...packet, compact: true };
  return {
    ...packet,
    compact: true,
    catalogSnapshot: {
      ...packet.catalogSnapshot,
      items: packet.catalogSnapshot.items.map((item) => ({
        ...item,
        photoUrl: "",
      })),
    },
    pendingChanges: packet.pendingChanges.map((ch) => ({
      ...ch,
      originalSnapshot: ch.originalSnapshot
        ? { ...ch.originalSnapshot, photoUrl: "" }
        : null,
      proposedSnapshot: ch.proposedSnapshot
        ? { ...ch.proposedSnapshot, photoUrl: "" }
        : null,
    })),
    approvalDecisions: packet.approvalDecisions.map((ch) => ({
      ...ch,
      originalSnapshot: ch.originalSnapshot
        ? { ...ch.originalSnapshot, photoUrl: "" }
        : null,
      proposedSnapshot: ch.proposedSnapshot
        ? { ...ch.proposedSnapshot, photoUrl: "" }
        : null,
      adminAuthoritativeItem: ch.adminAuthoritativeItem
        ? { ...ch.adminAuthoritativeItem, photoUrl: "" }
        : ch.adminAuthoritativeItem,
    })),
  };
}

export function encodeSyncCode(packet: SyncPacket): string {
  const compact = stripPhotosFromPacket(packet);
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `BB1:${btoa(binary)}`;
}

export function decodeSyncCode(
  input: string
): { valid: true; packet: SyncPacket } | { valid: false; errorEn: string; errorAm: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      errorEn: "Paste a sync code or scan a QR code first.",
      errorAm: "እባክዎ መጀመሪያ የማመሳሰያ ኮድ ያስገቡ ወይም QR ይቃኙ።",
    };
  }
  try {
    let rawJson = trimmed;
    if (trimmed.startsWith("BB1:")) {
      const b64 = trimmed.slice(4);
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      rawJson = new TextDecoder().decode(bytes);
    }
    const parsed = JSON.parse(rawJson);
    return validateSyncPacket(parsed);
  } catch {
    return {
      valid: false,
      errorEn: "Could not decode sync code. Please check the full code or JSON file.",
      errorAm: "የማመሳሰያ ኮዱን ማንበብ አልተቻለም። እባክዎ ሙሉ ኮዱን ወይም JSON ፋይሉን ያረጋግጡ።",
    };
  }
}

export function formatWhatsAppSyncMessage(
  packet: SyncPacket,
  shopName: string
): string {
  const summary = packet.betweenSyncSummary;
  const fromStr = summary.fromTimestamp
    ? format(summary.fromTimestamp, "MMM dd, h:mm a")
    : "Initial Sync";
  const toStr = format(summary.toTimestamp, "MMM dd, h:mm a");

  const lines: string[] = [
    `*Bruktawit Boutique — Sync Package*`,
    `Shop: ${shopName || "All Shops"}`,
    `From: ${packet.direction === "sales_to_admin" ? "Sales Device → Admin" : "Admin Device → Sales"}`,
    `Period: ${fromStr} → ${toStr}`,
    `──────────────────`,
    `Sales / ሽያጮች: ${summary.transactionCount} (${summary.totalUnitsSold} units)`,
    `Revenue / ጠቅላላ ገቢ: ${formatETB(summary.totalRevenue)}`,
  ];

  if (summary.belowBaseCount > 0) {
    lines.push(`Below-base items: ${summary.belowBaseCount} units`);
  }

  if (packet.direction === "sales_to_admin" && packet.pendingChanges.length > 0) {
    lines.push(
      `Pending Stock/Item Edits / ማረጋገጫ የሚጠብቁ ለውጦች: ${packet.pendingChanges.length}`
    );
  }

  if (packet.direction === "admin_to_sales" && packet.approvalDecisions.length > 0) {
    const approved = packet.approvalDecisions.filter((d) => d.status === "approved").length;
    const rejected = packet.approvalDecisions.filter((d) => d.status === "rejected").length;
    lines.push(`Approvals Sent / የተላኩ ውሳኔዎች: ${approved} approved, ${rejected} rejected`);
  }

  lines.push(
    ``,
    `Please attach the downloaded .json sync file in this chat and import it in Bruktawit Boutique → Sync.`,
    `(የወረደውን .json ፋይል በዚህ ቻት ውስጥ ያያይዙ እና በመተግበሪያው Sync ክፍል ያስገቡ።)`
  );

  return lines.join("\n");
}

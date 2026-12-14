import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_SYNC_SCHEDULE,
  PendingChangeRequest,
  ReconciliationNotice,
  SyncHistoryEntry,
  SyncPacket,
  SyncSchedule,
  UserRole,
  computeBetweenSyncSummary,
  stripPhotosFromPacket,
} from "./sync/syncEngine";
import { generatePairingCode } from "./sync/security";
import {
  DEFAULT_NOTIFICATION_PREFS,
  NotificationPrefs,
} from "./notifications/deviceNotifications";

export type LanguageMode = "dual" | "single";
export type SingleLanguage = "en" | "am";

export type Shop = {
  id: string;
  name: string;
  location: string;
};

export type Category = {
  id: string;
  name: string;
  prefix: string; // e.g. 'DRS' for Dresses
  counter: number; // for auto-incrementing item numbers
};

export type Item = {
  id: string;
  shopId: string;
  categoryId: string;
  itemNumber: string; // e.g. DRS-001
  description: string;
  price?: number; // legacy
  costPrice: number;
  basePrice: number;
  stockQuantity: number;
  photoUrl: string; // base64
  dateAdded: number;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

export type ProcessedItem = {
  itemId: string;
  quantity: number;
  priceAtSale: number;
  costAtSale?: number;
};

export type Sale = {
  id: string;
  shopId: string;
  customerId: string | null;
  items: ProcessedItem[];
  totalAmount: number;
  date: number;
  recordedByRole?: UserRole;
};

export interface BackupPayload {
  version?: number;
  exportedAt?: string;
  shops: Shop[];
  categories: Category[];
  items: Item[];
  customers: Customer[];
  sales: Sale[];
  activeShopId?: string | null;
  languageMode?: LanguageMode;
  singleLanguage?: SingleLanguage;
  partnerWhatsApp?: string;
  syncSchedule?: SyncSchedule;
  notificationPrefs?: NotificationPrefs;
}

export interface ApplySyncResult {
  newSalesCount: number;
  newRevenue: number;
  newPendingChangesCount: number;
  appliedDecisionsCount: number;
  reconciliationNotices: ReconciliationNotice[];
}

function describeEditDiff(
  original: Item,
  updates: Partial<Item>
): { en: string; am: string; isStockOnly: boolean } {
  const partsEn: string[] = [];
  const partsAm: string[] = [];
  let nonStockChanged = false;

  if (
    typeof updates.stockQuantity === "number" &&
    updates.stockQuantity !== original.stockQuantity
  ) {
    partsEn.push(`Stock: ${original.stockQuantity} → ${updates.stockQuantity}`);
    partsAm.push(`ክምችት: ${original.stockQuantity} → ${updates.stockQuantity}`);
  }
  if (
    typeof updates.basePrice === "number" &&
    updates.basePrice !== (original.basePrice ?? original.price ?? 0)
  ) {
    nonStockChanged = true;
    const prevBase = original.basePrice ?? original.price ?? 0;
    partsEn.push(`Base Price: ETB ${prevBase} → ETB ${updates.basePrice}`);
    partsAm.push(`ዝቅተኛ ዋጋ: ETB ${prevBase} → ETB ${updates.basePrice}`);
  }
  if (
    typeof updates.description === "string" &&
    updates.description.trim() !== original.description
  ) {
    nonStockChanged = true;
    partsEn.push(`Name: "${original.description}" → "${updates.description.trim()}"`);
    partsAm.push(`ስም: "${original.description}" → "${updates.description.trim()}"`);
  }
  if (
    typeof updates.categoryId === "string" &&
    updates.categoryId !== original.categoryId
  ) {
    nonStockChanged = true;
    partsEn.push("Category updated");
    partsAm.push("ምድብ ተቀይሯል");
  }
  if (
    typeof updates.photoUrl === "string" &&
    updates.photoUrl !== original.photoUrl
  ) {
    nonStockChanged = true;
    partsEn.push("Photo updated");
    partsAm.push("ፎቶ ተቀይሯል");
  }

  return {
    en: partsEn.length > 0 ? partsEn.join(" · ") : "Item details updated",
    am: partsAm.length > 0 ? partsAm.join(" · ") : "የእቃ መረጃ ተቀይሯል",
    isStockOnly: !nonStockChanged,
  };
}

interface AppState {
  shops: Shop[];
  categories: Category[];
  items: Item[];
  customers: Customer[];
  sales: Sale[];
  activeShopId: string | null;
  languageMode: LanguageMode;
  singleLanguage: SingleLanguage;

  // Role & Security
  activeRole: UserRole;
  deviceId: string;
  adminPinHash: string | null;
  adminPinSalt: string | null;

  // Sync Configuration & Schedule
  partnerWhatsApp: string;
  hotspotServerUrl: string;
  pairingCode: string;
  syncSchedule: SyncSchedule;
  lastSyncAt: number | null;
  syncSnoozedUntil: number | null;
  notificationPrefs: NotificationPrefs;
  lastNotifiedSyncDueAt: number | null;

  // Approval Queue & Sync History
  salesPendingChanges: PendingChangeRequest[];
  adminApprovalInbox: PendingChangeRequest[];
  adminOutgoingDecisions: PendingChangeRequest[];
  unreadAdminChangeCount: number;
  lastReconciliationNotices: ReconciliationNotice[];
  syncHistory: SyncHistoryEntry[];

  // Basic Setters
  setActiveShopId: (id: string | null) => void;
  setLanguageMode: (mode: LanguageMode) => void;
  setSingleLanguage: (lang: SingleLanguage) => void;

  // Role & Sync Config Actions
  setAdminPin: (hash: string, salt: string) => void;
  switchRole: (role: UserRole) => void;
  setPartnerWhatsApp: (phone: string) => void;
  setHotspotServerUrl: (url: string) => void;
  setPairingCode: (code: string) => void;
  updateSyncSchedule: (partial: Partial<SyncSchedule>) => void;
  snoozeSyncReminder: (minutes: number) => void;
  updateNotificationPrefs: (partial: Partial<NotificationPrefs>) => void;
  setLastNotifiedSyncDueAt: (ts: number | null) => void;
  clearUnreadAdminNotifications: () => void;
  dismissReconciliationNotices: () => void;

  // Domain Actions
  addShop: (shop: Omit<Shop, "id">) => void;
  updateShop: (id: string, shop: Partial<Shop>) => void;
  deleteShop: (id: string) => void;

  addCategory: (category: Omit<Category, "id" | "counter">) => void;

  addItem: (item: Omit<Item, "id" | "itemNumber" | "dateAdded">) => void;
  updateItem: (id: string, item: Partial<Item>) => void;
  deleteItem: (id: string) => void;

  addCustomer: (customer: Omit<Customer, "id">) => void;

  addSale: (sale: Omit<Sale, "id" | "date">) => string;

  // Approval & Sync Actions
  reviewPendingChange: (
    changeId: string,
    decision: "approved" | "rejected",
    adminNote?: string
  ) => void;
  buildSyncPacket: (options?: { compact?: boolean }) => SyncPacket;
  applySyncPacket: (
    packet: SyncPacket,
    channel: "hotspot" | "whatsapp_json" | "qr_code"
  ) => ApplySyncResult;

  restoreBackup: (backup: BackupPayload) => void;
}

function makeDeviceId(): string {
  try {
    return `dev-${crypto.randomUUID().slice(0, 8)}`;
  } catch {
    return `dev-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      shops: [],
      categories: [],
      items: [],
      customers: [],
      sales: [],
      activeShopId: null,
      languageMode: "dual",
      singleLanguage: "en",

      activeRole: "admin",
      deviceId: makeDeviceId(),
      adminPinHash: null,
      adminPinSalt: null,

      partnerWhatsApp: "",
      hotspotServerUrl: "",
      pairingCode: generatePairingCode(),
      syncSchedule: DEFAULT_SYNC_SCHEDULE,
      lastSyncAt: null,
      syncSnoozedUntil: null,
      notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
      lastNotifiedSyncDueAt: null,

      salesPendingChanges: [],
      adminApprovalInbox: [],
      adminOutgoingDecisions: [],
      unreadAdminChangeCount: 0,
      lastReconciliationNotices: [],
      syncHistory: [],

      setActiveShopId: (id) => set({ activeShopId: id }),
      setLanguageMode: (mode) => set({ languageMode: mode }),
      setSingleLanguage: (lang) => set({ singleLanguage: lang }),

      setAdminPin: (hash, salt) => set({ adminPinHash: hash, adminPinSalt: salt }),
      switchRole: (role) => set({ activeRole: role }),
      setPartnerWhatsApp: (phone) => set({ partnerWhatsApp: phone }),
      setHotspotServerUrl: (url) => set({ hotspotServerUrl: url }),
      setPairingCode: (code) =>
        set({
          pairingCode: code
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, "")
            .slice(0, 12),
        }),
      updateSyncSchedule: (partial) =>
        set((state) => ({
          syncSchedule: {
            ...state.syncSchedule,
            ...partial,
            updatedAt: Date.now(),
          },
          syncSnoozedUntil: null,
        })),
      snoozeSyncReminder: (minutes) =>
        set({ syncSnoozedUntil: Date.now() + minutes * 60_000 }),
      updateNotificationPrefs: (partial) =>
        set((state) => ({
          notificationPrefs: {
            ...state.notificationPrefs,
            ...partial,
          },
        })),
      setLastNotifiedSyncDueAt: (ts) => set({ lastNotifiedSyncDueAt: ts }),
      clearUnreadAdminNotifications: () => set({ unreadAdminChangeCount: 0 }),
      dismissReconciliationNotices: () => set({ lastReconciliationNotices: [] }),

      addShop: (shop) =>
        set((state) => {
          const newShop: Shop = { ...shop, id: crypto.randomUUID() };
          return {
            shops: [...state.shops, newShop],
            activeShopId: state.activeShopId || newShop.id,
          };
        }),

      updateShop: (id, shop) =>
        set((state) => ({
          shops: state.shops.map((s) => (s.id === id ? { ...s, ...shop } : s)),
        })),

      deleteShop: (id) =>
        set((state) => {
          const remainingShops = state.shops.filter((s) => s.id !== id);
          const nextActiveShopId =
            state.activeShopId === id
              ? (remainingShops[0]?.id ?? null)
              : state.activeShopId;

          return {
            shops: remainingShops,
            items: state.items.filter((i) => i.shopId !== id),
            sales: state.sales.filter((s) => s.shopId !== id),
            activeShopId: nextActiveShopId,
          };
        }),

      addCategory: (category) =>
        set((state) => ({
          categories: [
            ...state.categories,
            { ...category, id: crypto.randomUUID(), counter: 0 },
          ],
        })),

      addItem: (itemData) =>
        set((state) => {
          const category = state.categories.find(
            (c) => c.id === itemData.categoryId
          );
          if (!category) return state;

          const nextCounter = category.counter + 1;
          const itemNumber = `${category.prefix}-${nextCounter
            .toString()
            .padStart(3, "0")}`;

          const updatedCategories = state.categories.map((c) =>
            c.id === category.id ? { ...c, counter: nextCounter } : c
          );

          const newItem: Item = {
            ...itemData,
            id: crypto.randomUUID(),
            itemNumber,
            dateAdded: Date.now(),
          };

          if (state.activeRole === "sales") {
            const changeReq: PendingChangeRequest = {
              id: crypto.randomUUID(),
              changeType: "item_create",
              itemId: newItem.id,
              itemNumber: newItem.itemNumber,
              itemName: newItem.description,
              shopId: newItem.shopId,
              createdAt: Date.now(),
              createdByDeviceId: state.deviceId,
              originalSnapshot: null,
              proposedSnapshot: { ...newItem },
              summaryEn: `Added new item "${newItem.description}" · Stock: ${newItem.stockQuantity} · Base: ETB ${newItem.basePrice}`,
              summaryAm: `አዲስ እቃ ተጨምሯል "${newItem.description}" · ክምችት: ${newItem.stockQuantity} · ዝቅተኛ ዋጋ: ETB ${newItem.basePrice}`,
              status: "pending",
            };

            return {
              categories: updatedCategories,
              items: [...state.items, newItem],
              salesPendingChanges: [...state.salesPendingChanges, changeReq],
            };
          }

          return {
            categories: updatedCategories,
            items: [...state.items, newItem],
          };
        }),

      updateItem: (id, itemUpdates) =>
        set((state) => {
          const existing = state.items.find((i) => i.id === id);
          if (!existing) return state;

          // Prevent Sales role from modifying costPrice
          const safeUpdates: Partial<Item> =
            state.activeRole === "sales"
              ? { ...itemUpdates, costPrice: existing.costPrice }
              : itemUpdates;

          const updatedItem: Item = { ...existing, ...safeUpdates };
          const updatedItems = state.items.map((i) =>
            i.id === id ? updatedItem : i
          );

          if (state.activeRole === "sales") {
            const existingPending = state.salesPendingChanges.find(
              (c) => c.itemId === id && c.status === "pending"
            );

            if (existingPending && existingPending.changeType === "item_create") {
              const updatedReq: PendingChangeRequest = {
                ...existingPending,
                itemName: updatedItem.description,
                proposedSnapshot: { ...updatedItem },
                summaryEn: `Added new item "${updatedItem.description}" · Stock: ${updatedItem.stockQuantity} · Base: ETB ${updatedItem.basePrice}`,
                summaryAm: `አዲስ እቃ ተጨምሯል "${updatedItem.description}" · ክምችት: ${updatedItem.stockQuantity} · ዝቅተኛ ዋጋ: ETB ${updatedItem.basePrice}`,
              };
              return {
                items: updatedItems,
                salesPendingChanges: state.salesPendingChanges.map((c) =>
                  c.id === existingPending.id ? updatedReq : c
                ),
              };
            }

            const baseline: Item =
              existingPending?.originalSnapshot
                ? ({ ...existing, ...existingPending.originalSnapshot } as Item)
                : existing;

            const diff = describeEditDiff(baseline, updatedItem);
            const changeReq: PendingChangeRequest = {
              id: existingPending?.id ?? crypto.randomUUID(),
              changeType: diff.isStockOnly ? "stock_edit" : "item_edit",
              itemId: id,
              itemNumber: updatedItem.itemNumber,
              itemName: updatedItem.description,
              shopId: updatedItem.shopId,
              createdAt: existingPending?.createdAt ?? Date.now(),
              createdByDeviceId: state.deviceId,
              originalSnapshot: existingPending?.originalSnapshot ?? {
                categoryId: existing.categoryId,
                description: existing.description,
                basePrice: existing.basePrice,
                stockQuantity: existing.stockQuantity,
                photoUrl: existing.photoUrl,
              },
              proposedSnapshot: {
                categoryId: updatedItem.categoryId,
                description: updatedItem.description,
                basePrice: updatedItem.basePrice,
                stockQuantity: updatedItem.stockQuantity,
                photoUrl: updatedItem.photoUrl,
              },
              summaryEn: diff.en,
              summaryAm: diff.am,
              status: "pending",
            };

            return {
              items: updatedItems,
              salesPendingChanges: existingPending
                ? state.salesPendingChanges.map((c) =>
                    c.id === existingPending.id ? changeReq : c
                  )
                : [...state.salesPendingChanges, changeReq],
            };
          }

          return { items: updatedItems };
        }),

      deleteItem: (id) =>
        set((state) => {
          const existing = state.items.find((i) => i.id === id);
          if (!existing) return state;

          const remainingItems = state.items.filter((i) => i.id !== id);

          if (state.activeRole === "sales") {
            const existingPendingCreate = state.salesPendingChanges.find(
              (c) => c.itemId === id && c.changeType === "item_create"
            );
            if (existingPendingCreate) {
              // Item was created locally and never synced yet — cancel its pending create
              return {
                items: remainingItems,
                salesPendingChanges: state.salesPendingChanges.filter(
                  (c) => c.itemId !== id
                ),
              };
            }

            const deleteReq: PendingChangeRequest = {
              id: crypto.randomUUID(),
              changeType: "item_delete",
              itemId: existing.id,
              itemNumber: existing.itemNumber,
              itemName: existing.description,
              shopId: existing.shopId,
              createdAt: Date.now(),
              createdByDeviceId: state.deviceId,
              originalSnapshot: { ...existing },
              proposedSnapshot: null,
              summaryEn: `Requested deletion of "${existing.description}" (Stock: ${existing.stockQuantity})`,
              summaryAm: `"${existing.description}" እቃን ለማጥፋት ተጠይቋል (ክምችት: ${existing.stockQuantity})`,
              status: "pending",
            };

            return {
              items: remainingItems,
              salesPendingChanges: [
                ...state.salesPendingChanges.filter((c) => c.itemId !== id),
                deleteReq,
              ],
            };
          }

          return { items: remainingItems };
        }),

      addCustomer: (customer) =>
        set((state) => ({
          customers: [
            ...state.customers,
            { ...customer, id: crypto.randomUUID() },
          ],
        })),

      addSale: (saleData) => {
        const saleId = crypto.randomUUID();
        const stateSnapshot = get();
        const currentItems = stateSnapshot.items;

        const enrichedItems: ProcessedItem[] = saleData.items.map((si) => {
          if (typeof si.costAtSale === "number") return si;
          const storeItem = currentItems.find((i) => i.id === si.itemId);
          return {
            ...si,
            costAtSale: storeItem?.costPrice ?? 0,
          };
        });

        const newSale: Sale = {
          ...saleData,
          items: enrichedItems,
          id: saleId,
          date: Date.now(),
          recordedByRole: stateSnapshot.activeRole,
        };

        set((state) => {
          const updatedItems = state.items.map((item) => {
            const soldItem = saleData.items.find((si) => si.itemId === item.id);
            if (soldItem) {
              return {
                ...item,
                stockQuantity: Math.max(0, item.stockQuantity - soldItem.quantity),
              };
            }
            return item;
          });

          return {
            sales: [...state.sales, newSale],
            items: updatedItems,
          };
        });

        return saleId;
      },

      reviewPendingChange: (changeId, decision, adminNote) =>
        set((state) => {
          const target = state.adminApprovalInbox.find((c) => c.id === changeId);
          if (!target) return state;

          const currentAdminItem = state.items.find((i) => i.id === target.itemId) ?? null;
          let updatedItems = [...state.items];

          if (decision === "approved") {
            if (target.changeType === "item_create" && target.proposedSnapshot) {
              const alreadyExists = updatedItems.some((i) => i.id === target.itemId);
              if (!alreadyExists) {
                // Deduct any sales of this item that already arrived on Admin
                const soldUnits = state.sales.reduce((acc, s) => {
                  const qty = s.items
                    .filter((li) => li.itemId === target.itemId)
                    .reduce((sum, li) => sum + li.quantity, 0);
                  return acc + qty;
                }, 0);
                const proposedQty = target.proposedSnapshot.stockQuantity ?? 0;
                const createdItem: Item = {
                  id: target.itemId,
                  shopId: target.shopId,
                  categoryId: target.proposedSnapshot.categoryId ?? state.categories[0]?.id ?? "",
                  itemNumber: target.itemNumber,
                  description: target.proposedSnapshot.description ?? target.itemName,
                  costPrice: target.proposedSnapshot.costPrice ?? 0,
                  basePrice: target.proposedSnapshot.basePrice ?? 0,
                  stockQuantity: Math.max(0, proposedQty - soldUnits),
                  photoUrl: target.proposedSnapshot.photoUrl ?? "",
                  dateAdded: target.createdAt,
                };
                updatedItems.push(createdItem);
              }
            } else if (target.changeType === "item_delete") {
              updatedItems = updatedItems.filter((i) => i.id !== target.itemId);
            } else if (currentAdminItem && target.proposedSnapshot) {
              // If Sales edited stock from original -> proposed, adjust for sales already recorded on Admin since createdAt
              const soldAfterEdit = state.sales
                .filter((s) => s.date >= target.createdAt)
                .reduce((acc, s) => {
                  const qty = s.items
                    .filter((li) => li.itemId === target.itemId)
                    .reduce((sum, li) => sum + li.quantity, 0);
                  return acc + qty;
                }, 0);

              const nextStock =
                typeof target.proposedSnapshot.stockQuantity === "number"
                  ? Math.max(0, target.proposedSnapshot.stockQuantity - soldAfterEdit)
                  : currentAdminItem.stockQuantity;

              updatedItems = updatedItems.map((i) =>
                i.id === target.itemId
                  ? {
                      ...i,
                      categoryId: target.proposedSnapshot?.categoryId ?? i.categoryId,
                      description: target.proposedSnapshot?.description ?? i.description,
                      basePrice: target.proposedSnapshot?.basePrice ?? i.basePrice,
                      photoUrl:
                        target.proposedSnapshot?.photoUrl !== undefined &&
                        target.proposedSnapshot.photoUrl !== ""
                          ? target.proposedSnapshot.photoUrl
                          : i.photoUrl,
                      stockQuantity: nextStock,
                    }
                  : i
              );
            }
          }

          const finalAdminItem = updatedItems.find((i) => i.id === target.itemId) ?? null;

          const resolved: PendingChangeRequest = {
            ...target,
            status: decision,
            reviewedAt: Date.now(),
            adminNote: adminNote?.trim() || undefined,
            adminAuthoritativeStock: finalAdminItem?.stockQuantity,
            adminAuthoritativeItem: finalAdminItem,
          };

          const remainingInbox = state.adminApprovalInbox.filter(
            (c) => c.id !== changeId
          );

          return {
            items: updatedItems,
            adminApprovalInbox: remainingInbox,
            adminOutgoingDecisions: [
              ...state.adminOutgoingDecisions.filter((d) => d.id !== changeId),
              resolved,
            ],
            unreadAdminChangeCount: Math.max(0, state.unreadAdminChangeCount - 1),
          };
        }),

      buildSyncPacket: (options) => {
        const state = get();
        const isSales = state.activeRole === "sales";
        const sinceTs = state.lastSyncAt;
        const salesDelta = sinceTs
          ? state.sales.filter((s) => s.date > sinceTs)
          : state.sales;

        const summary = computeBetweenSyncSummary(
          state.sales,
          state.items,
          sinceTs,
          null
        );

        const packet: SyncPacket = {
          protocolVersion: 1,
          packetId: crypto.randomUUID(),
          direction: isSales ? "sales_to_admin" : "admin_to_sales",
          createdAt: Date.now(),
          sinceTimestamp: sinceTs,
          senderDeviceId: state.deviceId,
          senderRole: state.activeRole,
          compact: Boolean(options?.compact),
          salesDelta,
          knownSaleIds: state.sales.map((s) => s.id),
          betweenSyncSummary: summary,
          pendingChanges: isSales ? state.salesPendingChanges : [],
          approvalDecisions: isSales ? [] : state.adminOutgoingDecisions,
          catalogSnapshot: isSales
            ? undefined
            : {
                shops: state.shops,
                categories: state.categories,
                items: state.items,
                customers: state.customers,
              },
          syncSchedule: isSales ? undefined : state.syncSchedule,
        };

        return options?.compact ? stripPhotosFromPacket(packet) : packet;
      },

      applySyncPacket: (packet, channel) => {
        const state = get();
        const now = Date.now();
        const existingSaleIds = new Set(state.sales.map((s) => s.id));
        const newlyArrivedSales = packet.salesDelta.filter(
          (s) => !existingSaleIds.has(s.id)
        );
        const newRevenue = newlyArrivedSales.reduce((acc, s) => acc + s.totalAmount, 0);

        if (packet.direction === "sales_to_admin") {
          // Admin receiving Sales transactions + pending non-sale changes
          const updatedItems = state.items.map((item) => {
            const soldQty = newlyArrivedSales.reduce((sum, sale) => {
              const matched = sale.items
                .filter((li) => li.itemId === item.id)
                .reduce((q, li) => q + li.quantity, 0);
              return sum + matched;
            }, 0);
            if (soldQty > 0) {
              return {
                ...item,
                stockQuantity: Math.max(0, item.stockQuantity - soldQty),
              };
            }
            return item;
          });

          const knownInboxIds = new Set([
            ...state.adminApprovalInbox.map((c) => c.id),
            ...state.adminOutgoingDecisions.map((c) => c.id),
          ]);

          const incomingPending = packet.pendingChanges.filter(
            (c) => c.status === "pending" && !knownInboxIds.has(c.id)
          );

          const historyEntry: SyncHistoryEntry = {
            id: packet.packetId,
            timestamp: now,
            direction: packet.direction,
            channel,
            salesCount: newlyArrivedSales.length,
            revenue: newRevenue,
            changesCount: incomingPending.length,
            decisionsCount: 0,
          };

          set({
            sales: [...state.sales, ...newlyArrivedSales],
            items: updatedItems,
            adminApprovalInbox: [...state.adminApprovalInbox, ...incomingPending],
            unreadAdminChangeCount:
              state.unreadAdminChangeCount + incomingPending.length,
            lastSyncAt: now,
            syncSnoozedUntil: null,
            syncHistory: [historyEntry, ...state.syncHistory].slice(0, 20),
          });

          return {
            newSalesCount: newlyArrivedSales.length,
            newRevenue,
            newPendingChangesCount: incomingPending.length,
            appliedDecisionsCount: 0,
            reconciliationNotices: [],
          };
        }

        // Sales receiving Admin catalog snapshot + approval/rejection decisions + syncSchedule
        const adminKnownSaleIds = new Set(packet.knownSaleIds || []);
        const mergedSales = [...state.sales, ...newlyArrivedSales];
        const localUnsyncedSales = mergedSales.filter(
          (s) => !adminKnownSaleIds.has(s.id)
        );

        const localPhotoById = new Map(
          state.items.map((i) => [i.id, i.photoUrl])
        );

        let nextShops = state.shops;
        let nextCategories = state.categories;
        let nextCustomers = state.customers;
        let nextItems: Item[] = [...state.items];

        if (packet.catalogSnapshot) {
          nextShops = packet.catalogSnapshot.shops;
          nextCategories = packet.catalogSnapshot.categories;
          nextCustomers = packet.catalogSnapshot.customers ?? state.customers;

          // Adopt Admin's authoritative catalog, preserving local photos if compact packet omitted them,
          // and deducting any local Sales transactions not yet known to Admin.
          nextItems = packet.catalogSnapshot.items.map((adminItem) => {
            const unsyncedSoldQty = localUnsyncedSales.reduce((sum, sale) => {
              const qty = sale.items
                .filter((li) => li.itemId === adminItem.id)
                .reduce((q, li) => q + li.quantity, 0);
              return sum + qty;
            }, 0);

            return {
              ...adminItem,
              photoUrl:
                adminItem.photoUrl || localPhotoById.get(adminItem.id) || "",
              stockQuantity: Math.max(0, adminItem.stockQuantity - unsyncedSoldQty),
            };
          });
        }

        const decisionIds = new Set(packet.approvalDecisions.map((d) => d.id));
        const reconciliationNotices: ReconciliationNotice[] = [];

        for (const decision of packet.approvalDecisions) {
          const matchingLocalPending = state.salesPendingChanges.find(
            (c) => c.id === decision.id
          );

          if (decision.status === "approved") {
            reconciliationNotices.push({
              id: decision.id,
              itemNumber: decision.itemNumber,
              itemName: decision.itemName,
              status: "approved",
              detailEn: `Approved by Admin: ${decision.summaryEn}`,
              detailAm: `በባለቤት ጸድቋል፡ ${decision.summaryAm}`,
              adminNote: decision.adminNote,
            });
          } else if (decision.status === "rejected") {
            const totalUnitsSoldSinceEdit = mergedSales
              .filter((s) => s.date >= decision.createdAt)
              .reduce((sum, sale) => {
                const qty = sale.items
                  .filter((li) => li.itemId === decision.itemId)
                  .reduce((q, li) => q + li.quantity, 0);
                return sum + qty;
              }, 0);

            const unsyncedSoldForItem = localUnsyncedSales.reduce((sum, sale) => {
              const qty = sale.items
                .filter((li) => li.itemId === decision.itemId)
                .reduce((q, li) => q + li.quantity, 0);
              return sum + qty;
            }, 0);

            if (decision.changeType === "item_create") {
              nextItems = nextItems.filter((i) => i.id !== decision.itemId);
              reconciliationNotices.push({
                id: decision.id,
                itemNumber: decision.itemNumber,
                itemName: decision.itemName,
                status: "rejected",
                detailEn: `New item request rejected and removed from inventory.`,
                detailAm: `የአዲስ እቃ ምዝገባ ጥያቄ ውድቅ ተደርጎ ከክምችት ተወግዷል።`,
                adminNote: decision.adminNote,
              });
            } else {
              // Ensure rejected item exists with Admin authoritative fields & rolled-back stock
              const existingInNext = nextItems.find((i) => i.id === decision.itemId);
              if (!existingInNext && decision.adminAuthoritativeItem) {
                const restoredStock = Math.max(
                  0,
                  decision.adminAuthoritativeItem.stockQuantity - unsyncedSoldForItem
                );
                nextItems.push({
                  ...decision.adminAuthoritativeItem,
                  photoUrl:
                    decision.adminAuthoritativeItem.photoUrl ||
                    localPhotoById.get(decision.itemId) ||
                    "",
                  stockQuantity: restoredStock,
                });
              }

              const finalItem = nextItems.find((i) => i.id === decision.itemId);
              const finalStock = finalItem?.stockQuantity ?? 0;
              const adminBaseStock =
                decision.adminAuthoritativeStock ??
                decision.originalSnapshot?.stockQuantity ??
                matchingLocalPending?.originalSnapshot?.stockQuantity ??
                finalStock;

              reconciliationNotices.push({
                id: decision.id,
                itemNumber: decision.itemNumber,
                itemName: decision.itemName,
                status: "rejected",
                detailEn:
                  totalUnitsSoldSinceEdit > 0
                    ? `Rejected by Admin. Reverted to Admin stock minus ${totalUnitsSoldSinceEdit} unit(s) sold since edit → Stock: ${finalStock}.`
                    : `Rejected by Admin. Reverted to Admin stock (${adminBaseStock}) → Stock: ${finalStock}.`,
                detailAm:
                  totalUnitsSoldSinceEdit > 0
                    ? `በባለቤት ውድቅ ተደርጓል። ከባለቤት ክምችት ከለውጡ በኋላ የተሸጡት ${totalUnitsSoldSinceEdit} ተቀንሶ ክምችት ${finalStock} ሆኗል።`
                    : `በባለቤት ውድቅ ተደርጓል። ወደ ባለቤት ክምችት (${adminBaseStock}) ተመልሶ ክምችት ${finalStock} ሆኗል።`,
                adminNote: decision.adminNote,
              });
            }
          }
        }

        // Preserve any remaining unreviewed local Sales pending changes made AFTER the synced batch
        const remainingLocalPending = state.salesPendingChanges.filter(
          (c) => !decisionIds.has(c.id)
        );

        for (const pending of remainingLocalPending) {
          if (pending.changeType === "item_create" && pending.proposedSnapshot) {
            if (!nextItems.some((i) => i.id === pending.itemId)) {
              nextItems.push(pending.proposedSnapshot as Item);
            }
          } else if (pending.changeType === "item_delete") {
            nextItems = nextItems.filter((i) => i.id !== pending.itemId);
          } else if (pending.proposedSnapshot) {
            nextItems = nextItems.map((i) =>
              i.id === pending.itemId
                ? { ...i, ...pending.proposedSnapshot }
                : i
            );
          }
        }

        const validShopIds = new Set(nextShops.map((s) => s.id));
        const resolvedActiveShopId =
          state.activeShopId && validShopIds.has(state.activeShopId)
            ? state.activeShopId
            : (nextShops[0]?.id ?? null);

        const historyEntry: SyncHistoryEntry = {
          id: packet.packetId,
          timestamp: now,
          direction: packet.direction,
          channel,
          salesCount: newlyArrivedSales.length,
          revenue: newRevenue,
          changesCount: 0,
          decisionsCount: packet.approvalDecisions.length,
        };

        set({
          shops: nextShops,
          categories: nextCategories,
          customers: nextCustomers,
          items: nextItems,
          sales: mergedSales,
          activeShopId: resolvedActiveShopId,
          syncSchedule: packet.syncSchedule ?? state.syncSchedule,
          salesPendingChanges: remainingLocalPending,
          lastReconciliationNotices:
            reconciliationNotices.length > 0
              ? reconciliationNotices
              : state.lastReconciliationNotices,
          lastSyncAt: now,
          syncSnoozedUntil: null,
          syncHistory: [historyEntry, ...state.syncHistory].slice(0, 20),
        });

        return {
          newSalesCount: newlyArrivedSales.length,
          newRevenue,
          newPendingChangesCount: 0,
          appliedDecisionsCount: packet.approvalDecisions.length,
          reconciliationNotices,
        };
      },

      restoreBackup: (backup) =>
        set((state) => {
          const validShopIds = new Set(backup.shops.map((s) => s.id));
          const resolvedActiveShopId =
            backup.activeShopId && validShopIds.has(backup.activeShopId)
              ? backup.activeShopId
              : (backup.shops[0]?.id ?? null);

          return {
            shops: backup.shops,
            categories: backup.categories,
            items: backup.items,
            customers: backup.customers,
            sales: backup.sales,
            activeShopId: resolvedActiveShopId,
            languageMode:
              backup.languageMode === "single" || backup.languageMode === "dual"
                ? backup.languageMode
                : state.languageMode,
            singleLanguage:
              backup.singleLanguage === "en" || backup.singleLanguage === "am"
                ? backup.singleLanguage
                : state.singleLanguage,
            partnerWhatsApp:
              typeof backup.partnerWhatsApp === "string"
                ? backup.partnerWhatsApp
                : state.partnerWhatsApp,
            syncSchedule: backup.syncSchedule ?? state.syncSchedule,
            notificationPrefs: backup.notificationPrefs
              ? { ...DEFAULT_NOTIFICATION_PREFS, ...backup.notificationPrefs }
              : state.notificationPrefs,
          };
        }),
    }),
    {
      name: "boutique-inventory-storage",
    }
  )
);

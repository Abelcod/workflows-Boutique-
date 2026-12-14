import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { Item, LanguageMode, SingleLanguage } from "../store";
import type { ReconciliationNotice } from "../sync/syncEngine";

export interface NotificationPrefs {
  enabled: boolean;
  notifySyncReminders: boolean;
  notifyApprovalUpdates: boolean;
  notifyLowStock: boolean;
  lowStockThreshold: number; // 1..20
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string; // HH:mm
  quietHoursEnd: string; // HH:mm
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: true,
  notifySyncReminders: true,
  notifyApprovalUpdates: true,
  notifyLowStock: true,
  lowStockThreshold: 3,
  soundEnabled: true,
  vibrationEnabled: true,
  quietHoursEnabled: true,
  quietHoursStart: "22:00",
  quietHoursEnd: "07:00",
};

export type DevicePermissionStatus =
  | "granted"
  | "prompt"
  | "denied"
  | "unsupported";

export interface InAppNotificationToast {
  id: string;
  titleEn: string;
  titleAm: string;
  bodyEn: string;
  bodyAm: string;
  route?: string;
  quiet?: boolean;
  createdAt: number;
}

type ToastListener = (toast: InAppNotificationToast) => void;
const toastListeners = new Set<ToastListener>();

export function subscribeInAppToasts(listener: ToastListener): () => void {
  toastListeners.add(listener);
  return () => {
    toastListeners.delete(listener);
  };
}

function emitInAppToast(toast: InAppNotificationToast) {
  for (const listener of toastListeners) {
    listener(toast);
  }
}

const SYNC_REMINDER_ID = 9001;
let channelsInitialized = false;

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function parseMinutes(hhmm: string, fallbackMinutes: number): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || "").trim());
  if (!m) return fallbackMinutes;
  const h = Math.min(23, Math.max(0, parseInt(m[1], 10)));
  const min = Math.min(59, Math.max(0, parseInt(m[2], 10)));
  return h * 60 + min;
}

/**
 * Checks whether a timestamp falls inside the configured quiet hours window.
 * Properly supports overnight spans such as 22:00 -> 07:00.
 */
export function isWithinQuietHours(
  prefs: NotificationPrefs,
  timestamp: number = Date.now()
): boolean {
  if (!prefs.quietHoursEnabled) return false;
  const date = new Date(timestamp);
  const current = date.getHours() * 60 + date.getMinutes();
  const start = parseMinutes(prefs.quietHoursStart, 22 * 60);
  const end = parseMinutes(prefs.quietHoursEnd, 7 * 60);

  if (start === end) return false;
  if (start < end) {
    return current >= start && current < end;
  }
  // Overnight wrap (e.g. 22:00 -> 07:00)
  return current >= start || current < end;
}

export function formatBilingualNotificationText(
  en: string,
  am: string,
  languageMode: LanguageMode,
  singleLanguage: SingleLanguage
): string {
  if (languageMode === "dual") {
    return `${en} / ${am}`;
  }
  return singleLanguage === "am" ? am : en;
}

function pickAndroidChannelId(
  prefs: NotificationPrefs,
  timestamp: number
): string {
  const quiet = isWithinQuietHours(prefs, timestamp);
  if (quiet || (!prefs.soundEnabled && !prefs.vibrationEnabled)) {
    return "boutique_alerts_quiet";
  }
  if (prefs.soundEnabled && prefs.vibrationEnabled) {
    return "boutique_alerts_active";
  }
  if (prefs.soundEnabled) {
    return "boutique_alerts_sound_only";
  }
  return "boutique_alerts_vibe_only";
}

export async function ensureAndroidNotificationChannels(): Promise<void> {
  if (!isNativePlatform() || channelsInitialized) return;
  try {
    await LocalNotifications.createChannel({
      id: "boutique_alerts_active",
      name: "Boutique Alerts (Sound & Vibration)",
      description: "Sync reminders, approvals, and stock alerts",
      importance: 4,
      vibration: true,
      sound: "default",
      visibility: 1,
    });
    await LocalNotifications.createChannel({
      id: "boutique_alerts_sound_only",
      name: "Boutique Alerts (Sound Only)",
      description: "Sync reminders, approvals, and stock alerts with sound",
      importance: 4,
      vibration: false,
      sound: "default",
      visibility: 1,
    });
    await LocalNotifications.createChannel({
      id: "boutique_alerts_vibe_only",
      name: "Boutique Alerts (Vibration Only)",
      description: "Sync reminders, approvals, and stock alerts with vibration",
      importance: 3,
      vibration: true,
      visibility: 1,
    });
    await LocalNotifications.createChannel({
      id: "boutique_alerts_quiet",
      name: "Boutique Quiet Alerts",
      description: "Silent notifications during quiet hours",
      importance: 2,
      vibration: false,
      visibility: 1,
    });
    channelsInitialized = true;
  } catch {
    // Channel creation only applies on Android 8+; ignore on other runtimes
  }
}

export async function checkNotificationPermission(): Promise<DevicePermissionStatus> {
  if (isNativePlatform()) {
    try {
      const result = await LocalNotifications.checkPermissions();
      if (result.display === "granted") return "granted";
      if (result.display === "denied") return "denied";
      return "prompt";
    } catch {
      return "unsupported";
    }
  }

  if (typeof window === "undefined" || typeof Notification === "undefined") {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  return "prompt";
}

export async function requestNotificationPermission(): Promise<DevicePermissionStatus> {
  if (isNativePlatform()) {
    try {
      const result = await LocalNotifications.requestPermissions();
      if (result.display === "granted") {
        await ensureAndroidNotificationChannels();
        return "granted";
      }
      if (result.display === "denied") return "denied";
      return "prompt";
    } catch {
      return "unsupported";
    }
  }

  if (typeof window === "undefined" || typeof Notification === "undefined") {
    return "unsupported";
  }
  try {
    const res = await Notification.requestPermission();
    if (res === "granted") return "granted";
    if (res === "denied") return "denied";
    return "prompt";
  } catch {
    return "unsupported";
  }
}

export interface SendDeviceNotificationOptions {
  titleEn: string;
  titleAm: string;
  bodyEn: string;
  bodyAm: string;
  route?: string;
  tag?: string;
  prefs: NotificationPrefs;
  languageMode: LanguageMode;
  singleLanguage: SingleLanguage;
  forceTest?: boolean;
  onRouteNavigate?: (route: string) => void;
}

export async function sendDeviceNotification(
  opts: SendDeviceNotificationOptions
): Promise<{ deliveredToOs: boolean; quiet: boolean }> {
  const {
    titleEn,
    titleAm,
    bodyEn,
    bodyAm,
    route,
    tag,
    prefs,
    languageMode,
    singleLanguage,
    forceTest = false,
    onRouteNavigate,
  } = opts;

  if (!prefs.enabled && !forceTest) {
    return { deliveredToOs: false, quiet: false };
  }

  const now = Date.now();
  const quiet = isWithinQuietHours(prefs, now);
  const title = formatBilingualNotificationText(
    titleEn,
    titleAm,
    languageMode,
    singleLanguage
  );
  const body = formatBilingualNotificationText(
    bodyEn,
    bodyAm,
    languageMode,
    singleLanguage
  );

  let deliveredToOs = false;

  if (isNativePlatform()) {
    try {
      const perm = await checkNotificationPermission();
      if (perm === "granted") {
        await ensureAndroidNotificationChannels();
        const channelId = pickAndroidChannelId(prefs, now);
        const notifId = Math.floor((Date.now() % 1_000_000) + Math.random() * 1000);
        await LocalNotifications.schedule({
          notifications: [
            {
              id: notifId,
              title,
              body,
              channelId,
              smallIcon: "ic_launcher_foreground",
              iconColor: "#C48D70",
              extra: route ? { route } : undefined,
            },
          ],
        });
        deliveredToOs = true;
      }
    } catch {
      deliveredToOs = false;
    }
  } else if (typeof window !== "undefined" && typeof Notification !== "undefined") {
    if (Notification.permission === "granted") {
      try {
        const n = new Notification(title, {
          body,
          tag,
          silent: quiet || !prefs.soundEnabled,
        });
        if (route && onRouteNavigate) {
          n.onclick = () => {
            window.focus();
            onRouteNavigate(route);
            n.close();
          };
        }
        if (
          !quiet &&
          prefs.vibrationEnabled &&
          typeof navigator !== "undefined" &&
          typeof navigator.vibrate === "function"
        ) {
          navigator.vibrate([120, 60, 120]);
        }
        deliveredToOs = true;
      } catch {
        deliveredToOs = false;
      }
    }
  }

  // Always show a brief non-blocking in-app toast when OS delivery isn't available or during a test
  if (!deliveredToOs || forceTest) {
    if (
      !deliveredToOs &&
      !quiet &&
      prefs.vibrationEnabled &&
      typeof navigator !== "undefined" &&
      typeof navigator.vibrate === "function"
    ) {
      try {
        navigator.vibrate([100, 50, 100]);
      } catch {
        // Ignore vibration restriction
      }
    }
    emitInAppToast({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      titleEn,
      titleAm,
      bodyEn,
      bodyAm,
      route,
      quiet,
      createdAt: now,
    });
  }

  return { deliveredToOs, quiet };
}

/**
 * Schedules (or cancels) the background native Android OS reminder for the next due sync.
 */
export async function syncNativeScheduledReminder(params: {
  nextDueAt: number | null;
  snoozedUntil: number | null;
  prefs: NotificationPrefs;
  languageMode: LanguageMode;
  singleLanguage: SingleLanguage;
}): Promise<void> {
  if (!isNativePlatform()) return;

  try {
    await LocalNotifications.cancel({
      notifications: [{ id: SYNC_REMINDER_ID }],
    });
  } catch {
    // Ignore if none pending
  }

  const { nextDueAt, snoozedUntil, prefs, languageMode, singleLanguage } = params;
  if (!prefs.enabled || !prefs.notifySyncReminders || !nextDueAt) return;

  const perm = await checkNotificationPermission();
  if (perm !== "granted") return;

  const now = Date.now();
  let triggerAt = nextDueAt;
  if (snoozedUntil && snoozedUntil > triggerAt) {
    triggerAt = snoozedUntil;
  }
  // If already overdue, schedule 10 seconds out only if not already passed by > 24h
  if (triggerAt <= now) {
    triggerAt = now + 10_000;
  }

  try {
    await ensureAndroidNotificationChannels();
    const channelId = pickAndroidChannelId(prefs, triggerAt);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: SYNC_REMINDER_ID,
          title: formatBilingualNotificationText(
            "Sync Reminder — Bruktawit Boutique",
            "የማመሳሰል ማስታወሻ — ብሩክታዊት ቡቲክ",
            languageMode,
            singleLanguage
          ),
          body: formatBilingualNotificationText(
            "It is time to sync sales and inventory between Admin and Sales devices.",
            "በባለቤት እና በሻጭ መሳሪያዎች መካከል ሽያጭ እና ክምችት የማመሳሰያ ጊዜ ደርሷል።",
            languageMode,
            singleLanguage
          ),
          channelId,
          smallIcon: "ic_launcher_foreground",
          iconColor: "#C48D70",
          schedule: { at: new Date(triggerAt), allowWhileIdle: true },
          extra: { route: "/sync" },
        },
      ],
    });
  } catch {
    // Ignore scheduling failure gracefully
  }
}

export async function registerNativeNotificationTapHandler(
  onNavigate: (route: string) => void
): Promise<() => void> {
  if (!isNativePlatform()) return () => {};
  try {
    const handle = await LocalNotifications.addListener(
      "localNotificationActionPerformed",
      (event) => {
        const route = event?.notification?.extra?.route;
        if (typeof route === "string" && route.startsWith("/")) {
          onNavigate(route);
        }
      }
    );
    return () => {
      handle.remove();
    };
  } catch {
    return () => {};
  }
}

/**
 * Event 2: Dispatch device notification on Sales device when Admin approval/rejection decisions arrive.
 */
export async function notifyApprovalDecisionsOnSales(params: {
  notices: ReconciliationNotice[];
  prefs: NotificationPrefs;
  languageMode: LanguageMode;
  singleLanguage: SingleLanguage;
  onRouteNavigate?: (route: string) => void;
}) {
  const { notices, prefs, languageMode, singleLanguage, onRouteNavigate } = params;
  if (!prefs.enabled || !prefs.notifyApprovalUpdates || notices.length === 0) return;

  const approvedCount = notices.filter((n) => n.status === "approved").length;
  const rejectedCount = notices.filter((n) => n.status === "rejected").length;

  const bodyEn =
    rejectedCount > 0
      ? `${approvedCount} approved, ${rejectedCount} rejected (stock automatically adjusted). Tap to review.`
      : `${approvedCount} stock/item edit(s) approved by Admin. Tap to review.`;
  const bodyAm =
    rejectedCount > 0
      ? `${approvedCount} ጸድቋል፣ ${rejectedCount} ውድቅ ተደርጓል (ክምችት በራሱ ተስተካክሏል)። ለማየት ይንኩ።`
      : `${approvedCount} የክምችት ለውጥ(ዎች) በባለቤት ጸድቀዋል። ለማየት ይንኩ።`;

  await sendDeviceNotification({
    titleEn: "Admin Approval Update",
    titleAm: "የባለቤት ማረጋገጫ ውጤት",
    bodyEn,
    bodyAm,
    route: "/sync",
    tag: "boutique-approval-update",
    prefs,
    languageMode,
    singleLanguage,
    onRouteNavigate,
  });
}

/**
 * Event 3: Dispatch device notification right after POS checkout if sold items hit 0 or <= lowStockThreshold.
 */
export async function notifyPostSaleStockAlerts(params: {
  soldItemIds: string[];
  updatedItems: Item[];
  prefs: NotificationPrefs;
  languageMode: LanguageMode;
  singleLanguage: SingleLanguage;
  onRouteNavigate?: (route: string) => void;
}) {
  const {
    soldItemIds,
    updatedItems,
    prefs,
    languageMode,
    singleLanguage,
    onRouteNavigate,
  } = params;

  if (!prefs.enabled || !prefs.notifyLowStock || soldItemIds.length === 0) return;

  const soldSet = new Set(soldItemIds);
  const affected = updatedItems.filter(
    (item) => soldSet.has(item.id) && item.stockQuantity <= prefs.lowStockThreshold
  );
  if (affected.length === 0) return;

  const outOfStock = affected.filter((i) => i.stockQuantity === 0);
  const lowStock = affected.filter((i) => i.stockQuantity > 0);

  const previewNames = affected
    .slice(0, 2)
    .map((i) => `${i.description} (${i.stockQuantity})`)
    .join(", ");
  const extraCount = affected.length > 2 ? ` +${affected.length - 2}` : "";

  const titleEn =
    outOfStock.length > 0 ? "Out of Stock Alert" : "Low Stock Alert";
  const titleAm =
    outOfStock.length > 0 ? "ክምችት አልቋል ማስጠንቀቂያ" : "ዝቅተኛ ክምችት ማስጠንቀቂያ";

  const bodyEn =
    outOfStock.length > 0 && lowStock.length > 0
      ? `${outOfStock.length} out of stock, ${lowStock.length} low: ${previewNames}${extraCount}`
      : outOfStock.length > 0
      ? `Sold out: ${previewNames}${extraCount}`
      : `Running low (≤ ${prefs.lowStockThreshold}): ${previewNames}${extraCount}`;

  const bodyAm =
    outOfStock.length > 0 && lowStock.length > 0
      ? `${outOfStock.length} አልቋል፣ ${lowStock.length} ዝቅተኛ፡ ${previewNames}${extraCount}`
      : outOfStock.length > 0
      ? `ክምችት ያለቀበት፡ ${previewNames}${extraCount}`
      : `ዝቅተኛ ክምችት (≤ ${prefs.lowStockThreshold})፡ ${previewNames}${extraCount}`;

  await sendDeviceNotification({
    titleEn,
    titleAm,
    bodyEn,
    bodyAm,
    route: "/inventory",
    tag: "boutique-stock-alert",
    prefs,
    languageMode,
    singleLanguage,
    onRouteNavigate,
  });
}

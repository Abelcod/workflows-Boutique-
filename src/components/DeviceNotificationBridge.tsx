import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, VolumeX, X, ArrowRight } from "lucide-react";
import { useStore } from "../store";
import { computeNextSyncDue } from "../sync/syncEngine";
import {
  InAppNotificationToast,
  ensureAndroidNotificationChannels,
  isNativePlatform,
  registerNativeNotificationTapHandler,
  sendDeviceNotification,
  subscribeInAppToasts,
  syncNativeScheduledReminder,
} from "../notifications/deviceNotifications";
import { BilingualText } from "./BilingualText";

/**
 * Headless runtime bridge that keeps native Android scheduled notifications
 * in sync with the store, fires Web notifications when due, handles notification
 * tap deep-linking, and renders non-blocking fallback toasts when needed.
 */
export function DeviceNotificationBridge() {
  const navigate = useNavigate();
  const {
    syncSchedule,
    lastSyncAt,
    syncSnoozedUntil,
    notificationPrefs,
    lastNotifiedSyncDueAt,
    setLastNotifiedSyncDueAt,
    languageMode,
    singleLanguage,
  } = useStore();

  const [toasts, setToasts] = useState<InAppNotificationToast[]>([]);

  // Subscribe to in-app fallback / test toasts
  useEffect(() => {
    return subscribeInAppToasts((toast) => {
      setToasts((prev) => [toast, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id));
      }, 6500);
    });
  }, []);

  // Bootstrap native Android notification channels & tap deep-linking
  useEffect(() => {
    let cleanup = () => {};
    ensureAndroidNotificationChannels();
    registerNativeNotificationTapHandler((route) => {
      navigate(route);
    }).then((unsub) => {
      cleanup = unsub;
    });
    return () => {
      cleanup();
    };
  }, [navigate]);

  // Keep native Android OS scheduled sync reminder synchronized
  useEffect(() => {
    const { nextDueAt } = computeNextSyncDue(syncSchedule, lastSyncAt);
    syncNativeScheduledReminder({
      nextDueAt,
      snoozedUntil: syncSnoozedUntil,
      prefs: notificationPrefs,
      languageMode,
      singleLanguage,
    });
  }, [
    syncSchedule,
    lastSyncAt,
    syncSnoozedUntil,
    notificationPrefs,
    languageMode,
    singleLanguage,
  ]);

  // On Web (non-native), check every 60s if a scheduled sync reminder became due
  useEffect(() => {
    if (isNativePlatform()) return;

    const checkWebDue = () => {
      if (!notificationPrefs.enabled || !notificationPrefs.notifySyncReminders) {
        return;
      }
      const now = Date.now();
      if (syncSnoozedUntil && now < syncSnoozedUntil) return;

      const { isDue, nextDueAt } = computeNextSyncDue(
        syncSchedule,
        lastSyncAt,
        now
      );
      if (!isDue || !nextDueAt) return;
      if (lastNotifiedSyncDueAt === nextDueAt) return;

      setLastNotifiedSyncDueAt(nextDueAt);
      sendDeviceNotification({
        titleEn: "Sync Reminder — Bruktawit Boutique",
        titleAm: "የማመሳሰል ማስታወሻ — ብሩክታዊት ቡቲክ",
        bodyEn:
          "It is time to sync sales and inventory between Admin and Sales devices.",
        bodyAm:
          "በባለቤት እና በሻጭ መሳሪያዎች መካከል ሽያጭ እና ክምችት የማመሳሰያ ጊዜ ደርሷል።",
        route: "/sync",
        tag: "boutique-sync-reminder",
        prefs: notificationPrefs,
        languageMode,
        singleLanguage,
        onRouteNavigate: (route) => navigate(route),
      });
    };

    checkWebDue();
    const timer = window.setInterval(checkWebDue, 60_000);
    return () => window.clearInterval(timer);
  }, [
    syncSchedule,
    lastSyncAt,
    syncSnoozedUntil,
    notificationPrefs,
    lastNotifiedSyncDueAt,
    setLastNotifiedSyncDueAt,
    languageMode,
    singleLanguage,
    navigate,
  ]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[130] space-y-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-white/95 backdrop-blur-md border border-[#c48d70]/50 shadow-xl rounded-2xl p-3.5 flex items-start gap-3 animate-in slide-in-from-top-3 fade-in duration-200"
        >
          <div className="w-9 h-9 rounded-xl bg-[#f5f2ed] text-[#c48d70] flex items-center justify-center shrink-0 mt-0.5">
            {toast.quiet ? (
              <VolumeX className="w-4 h-4 text-[#8b8c7a]" />
            ) : (
              <Bell className="w-4 h-4" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <BilingualText
              en={toast.titleEn}
              am={toast.titleAm}
              primaryClassName="text-xs font-bold text-[#4a443f]"
              secondaryClassName="text-[10px] text-[#8b8c7a] opacity-70"
            />
            <BilingualText
              en={toast.bodyEn}
              am={toast.bodyAm}
              primaryClassName="text-xs text-[#4a443f]/85 mt-1 leading-snug"
              secondaryClassName="text-[10px] text-[#8b8c7a] opacity-65 mt-0.5 leading-snug"
            />
            {toast.route && (
              <button
                type="button"
                onClick={() => {
                  navigate(toast.route!);
                  setToasts((prev) => prev.filter((t) => t.id !== toast.id));
                }}
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#c48d70] hover:underline"
              >
                <span>Open</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              setToasts((prev) => prev.filter((t) => t.id !== toast.id))
            }
            aria-label="Dismiss notification"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[#8b8c7a] hover:bg-[#f5f2ed] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

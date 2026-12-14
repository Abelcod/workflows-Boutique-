import React, { useState, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore, Shop, BackupPayload } from "../store";
import { computeNextSyncDue, SyncScheduleMode } from "../sync/syncEngine";
import {
  DevicePermissionStatus,
  checkNotificationPermission,
  isWithinQuietHours,
  requestNotificationPermission,
  sendDeviceNotification,
} from "../notifications/deviceNotifications";
import {
  Store,
  Tag,
  Plus,
  Minus,
  Trash2,
  Edit2,
  Check,
  X,
  Download,
  Upload,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Languages,
  Lock,
  Unlock,
  KeyRound,
  Bell,
  BellRing,
  Volume2,
  Vibrate,
  Moon,
  MessageCircle,
  BookOpen,
  ChevronDown,
  Send,
  ChevronsUpDown,
} from "lucide-react";
import { format } from "date-fns";
import { ConfirmActionModal } from "../components/ConfirmActionModal";
import { AdminPinModal, AdminPinModalMode } from "../components/AdminPinModal";
import { UserGuideModal } from "../components/UserGuideModal";
import { InfoTooltip } from "../components/InfoTooltip";
import { BilingualText } from "../components/BilingualText";
import { TranslationKey, useI18n } from "../i18n";
import { cn } from "../utils";

type SectionId =
  | "roles"
  | "notifications"
  | "sync"
  | "shops"
  | "categories"
  | "language"
  | "backup";

const ALL_SECTION_IDS: SectionId[] = [
  "roles",
  "notifications",
  "sync",
  "shops",
  "categories",
  "language",
  "backup",
];

const WEEKDAYS = [
  { id: 0, en: "Sun", am: "እሑድ" },
  { id: 1, en: "Mon", am: "ሰኞ" },
  { id: 2, en: "Tue", am: "ማክሰ" },
  { id: 3, en: "Wed", am: "ረቡዕ" },
  { id: 4, en: "Thu", am: "ሐሙስ" },
  { id: 5, en: "Fri", am: "ዓርብ" },
  { id: 6, en: "Sat", am: "ቅዳሜ" },
];

function ToggleSwitch({
  checked,
  disabled,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onChange}
      aria-pressed={checked}
      aria-label={ariaLabel}
      className={cn(
        "min-w-[52px] min-h-[32px] px-1 rounded-full transition-colors flex items-center shrink-0 disabled:opacity-55",
        checked ? "bg-[#8b8c7a] justify-end" : "bg-[#e5e1da] justify-start"
      )}
    >
      <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
    </button>
  );
}

interface SettingsAccordionProps {
  id: SectionId;
  icon: typeof Bell;
  titleKey: TranslationKey;
  summaryText: string;
  badgeText?: string;
  badgeTone?: "neutral" | "sage" | "amber" | "emerald";
  isOpen: boolean;
  onToggle: (id: SectionId) => void;
  tooltip?: {
    titleEn: string;
    titleAm: string;
    bodyEn: string;
    bodyAm: string;
  };
  children: React.ReactNode;
}

function SettingsAccordion({
  id,
  icon: Icon,
  titleKey,
  summaryText,
  badgeText,
  badgeTone = "neutral",
  isOpen,
  onToggle,
  tooltip,
  children,
}: SettingsAccordionProps) {
  return (
    <section
      className={cn(
        "bg-white rounded-3xl border transition-colors overflow-hidden",
        isOpen ? "border-[#c48d70]/55 shadow-xs" : "border-[#ede9e1]"
      )}
    >
      <div
        className={cn(
          "flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 transition-colors",
          isOpen ? "bg-[#fcfaf7] border-b border-[#ede9e1]" : "bg-white hover:bg-[#fcfaf7]"
        )}
      >
        <button
          type="button"
          onClick={() => onToggle(id)}
          aria-expanded={isOpen}
          className="flex-1 min-h-[48px] flex items-center gap-3 text-left min-w-0"
        >
          <div
            className={cn(
              "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-colors",
              isOpen
                ? "bg-[#c48d70]/15 text-[#c48d70]"
                : "bg-[#f5f2ed] text-[#8b8c7a]"
            )}
          >
            <Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-serif text-base sm:text-lg font-bold text-[#4a443f] leading-tight">
              <BilingualText
                k={titleKey}
                secondaryClassName="text-[11px] font-sans"
              />
            </h3>
            <p className="text-[11px] sm:text-xs text-[#8b8c7a] truncate mt-0.5 tabular-nums">
              {summaryText}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {badgeText && (
            <span
              className={cn(
                "hidden sm:inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider whitespace-nowrap",
                badgeTone === "sage"
                  ? "bg-[#8b8c7a] text-white"
                  : badgeTone === "emerald"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : badgeTone === "amber"
                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                  : "bg-[#f5f2ed] text-[#8b8c7a]"
              )}
            >
              {badgeText}
            </span>
          )}
          {tooltip && (
            <InfoTooltip
              titleEn={tooltip.titleEn}
              titleAm={tooltip.titleAm}
              bodyEn={tooltip.bodyEn}
              bodyAm={tooltip.bodyAm}
            />
          )}
          <button
            type="button"
            onClick={() => onToggle(id)}
            aria-label={`Toggle ${id}`}
            className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#8b8c7a] hover:bg-[#f5f2ed]"
          >
            <ChevronDown
              className={cn(
                "w-5 h-5 transition-transform duration-200",
                isOpen && "rotate-180 text-[#c48d70]"
              )}
            />
          </button>
        </div>
      </div>

      {isOpen && <div className="p-4 sm:p-6">{children}</div>}
    </section>
  );
}

export function Settings() {
  const [searchParams] = useSearchParams();
  const {
    shops,
    categories,
    items,
    customers,
    sales,
    activeShopId,
    languageMode,
    singleLanguage,
    activeRole,
    adminPinHash,
    partnerWhatsApp,
    syncSchedule,
    lastSyncAt,
    notificationPrefs,
    setActiveShopId,
    setLanguageMode,
    setSingleLanguage,
    switchRole,
    setPartnerWhatsApp,
    updateSyncSchedule,
    updateNotificationPrefs,
    addShop,
    updateShop,
    deleteShop,
    addCategory,
    restoreBackup,
  } = useStore();

  const isAdmin = activeRole === "admin";
  const { tPlain, formatCategory } = useI18n();

  // Collapsible section controller — auto-open targeted section or Shops when zero shops exist
  const [openSections, setOpenSections] = useState<Set<SectionId>>(() => {
    const requested = searchParams.get("section") as SectionId | null;
    if (requested && ALL_SECTION_IDS.includes(requested)) {
      return new Set([requested]);
    }
    if (shops.length === 0) {
      return new Set<SectionId>(["shops"]);
    }
    return new Set<SectionId>(["notifications"]);
  });

  useEffect(() => {
    const requested = searchParams.get("section") as SectionId | null;
    if (requested && ALL_SECTION_IDS.includes(requested)) {
      setOpenSections((prev) => new Set([...prev, requested]));
    }
  }, [searchParams]);

  const toggleSection = (id: SectionId) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const visibleSectionIds = isAdmin
    ? ALL_SECTION_IDS
    : ALL_SECTION_IDS.filter((id) => id !== "backup");
  const allExpanded = visibleSectionIds.every((id) => openSections.has(id));

  const toggleAllSections = () => {
    if (allExpanded) {
      setOpenSections(new Set());
    } else {
      setOpenSections(new Set(visibleSectionIds));
    }
  };

  // Device notification permission state
  const [permStatus, setPermStatus] =
    useState<DevicePermissionStatus>("prompt");
  const [testNotifFeedback, setTestNotifFeedback] = useState<{
    en: string;
    am: string;
  } | null>(null);

  useEffect(() => {
    checkNotificationPermission().then(setPermStatus);
  }, []);

  const handleRequestNotifPermission = async () => {
    const status = await requestNotificationPermission();
    setPermStatus(status);
    if (status === "granted") {
      updateNotificationPrefs({ enabled: true });
    }
  };

  const handleSendTestNotification = async () => {
    setTestNotifFeedback(null);
    let currentPerm = permStatus;
    if (currentPerm === "prompt") {
      currentPerm = await requestNotificationPermission();
      setPermStatus(currentPerm);
    }

    const res = await sendDeviceNotification({
      titleEn: "Bruktawit Boutique — Test Alert",
      titleAm: "ብሩክታዊት ቡቲክ — የሙከራ ማሳወቂያ",
      bodyEn:
        "Device notifications are active. Sync reminders, approvals, and low-stock alerts will appear here.",
      bodyAm:
        "የመሳሪያ ማሳወቂያዎች በትክክል ይሰራሉ። የማመሳሰል፣ ማረጋገጫ እና ዝቅተኛ ክምችት ማስጠንቀቂያዎች እዚህ ይታያሉ።",
      route: "/sync",
      tag: "boutique-test",
      prefs: notificationPrefs,
      languageMode,
      singleLanguage,
      forceTest: true,
    });

    setTestNotifFeedback(
      res.deliveredToOs
        ? {
            en: res.quiet
              ? "Test notification delivered silently (Quiet Hours currently active)."
              : "Test notification sent to your device notification bar.",
            am: res.quiet
              ? "የሙከራ ማሳወቂያ ያለ ድምጽ ተልኳል (የጸጥታ ሰዓት ንቁ ነው)።"
              : "የሙከራ ማሳወቂያ ወደ ስልክዎ ማሳወቂያ ተልኳል።",
          }
        : {
            en: "Shown as in-app alert (enable browser/device permission for OS status-bar alerts).",
            am: "በመተግበሪያ ውስጥ ታይቷል (ለስልክ ማሳወቂያ ፍቃድ ይስጡ)።",
          }
    );
  };

  // Role & PIN state
  const [pinModalState, setPinModalState] = useState<{
    open: boolean;
    mode: AdminPinModalMode;
    afterSuccess: "none" | "switch_to_sales" | "switch_to_admin";
  }>({ open: false, mode: "setup", afterSuccess: "none" });
  const [roleFeedback, setRoleFeedback] = useState<{
    en: string;
    am: string;
  } | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  // Shops & Categories state
  const [newShopName, setNewShopName] = useState("");
  const [newShopLocation, setNewShopLocation] = useState("");
  const [shopError, setShopError] = useState<{ en: string; am: string } | null>(null);

  const [editingShopId, setEditingShopId] = useState<string | null>(null);
  const [editShopName, setEditShopName] = useState("");
  const [editShopLocation, setEditShopLocation] = useState("");
  const [shopToDelete, setShopToDelete] = useState<Shop | null>(null);

  const [newCatName, setNewCatName] = useState("");
  const [newCatPrefix, setNewCatPrefix] = useState("");
  const [catError, setCatError] = useState<{ en: string; am: string } | null>(null);

  // Backup state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupPayload | null>(null);
  const [backupMessage, setBackupMessage] = useState<{
    type: "success" | "error";
    en: string;
    am: string;
  } | null>(null);

  const nextScheduleInfo = computeNextSyncDue(syncSchedule, lastSyncAt);
  const currentlyInQuietHours = isWithinQuietHours(notificationPrefs);
  const activeShop = shops.find((s) => s.id === activeShopId);

  // Live Status Summaries for collapsed headers
  const activeTriggerCount = [
    notificationPrefs.notifySyncReminders,
    notificationPrefs.notifyApprovalUpdates,
    notificationPrefs.notifyLowStock,
  ].filter(Boolean).length;

  const roleSummary = isAdmin
    ? `Admin Mode · ${adminPinHash ? "PIN Protected" : "Set PIN Recommended"}`
    : "Sales Mode · Cost & Profit Hidden";

  const notifSummary = !notificationPrefs.enabled
    ? "Off"
    : `${activeTriggerCount} trigger(s) · ${
        notificationPrefs.quietHoursEnabled
          ? `Quiet ${notificationPrefs.quietHoursStart}–${notificationPrefs.quietHoursEnd}`
          : "No Quiet Hours"
      }`;

  const syncSummary = !syncSchedule.enabled
    ? `Reminders Off${partnerWhatsApp.trim() ? " · WhatsApp Saved" : ""}`
    : syncSchedule.mode === "daily"
    ? `Daily ${syncSchedule.dailyTime}${partnerWhatsApp.trim() ? " · WhatsApp Saved" : ""}`
    : syncSchedule.mode === "interval"
    ? `Every ${syncSchedule.intervalHours}h${partnerWhatsApp.trim() ? " · WhatsApp Saved" : ""}`
    : `${syncSchedule.weekdays.length} days/wk ${syncSchedule.weeklyTime}${
        partnerWhatsApp.trim() ? " · WhatsApp Saved" : ""
      }`;

  const shopsSummary =
    shops.length === 0
      ? "No shops yet — tap to add"
      : `${shops.length} shop(s)${activeShop ? ` · Active: ${activeShop.name}` : ""}`;

  const categoriesSummary = `${categories.length} categories`;

  const languageSummary =
    languageMode === "dual"
      ? "Dual (English + አማርኛ) · ETB"
      : singleLanguage === "am"
      ? "Single (አማርኛ) · ETB"
      : "Single (English) · ETB";

  const backupSummary = `${items.length} items · ${sales.length} sales`;

  const handleRequestSwitchToSales = () => {
    setRoleFeedback(null);
    if (!adminPinHash) {
      setPinModalState({
        open: true,
        mode: "setup",
        afterSuccess: "switch_to_sales",
      });
      return;
    }
    switchRole("sales");
    setRoleFeedback({
      en: "Switched to Sales Mode. Cost prices and profit figures are now hidden.",
      am: "ወደ ሻጭ ሁኔታ ተቀይሯል። የመግዣ ዋጋ እና ትርፍ ተደብቀዋል።",
    });
  };

  const handleRequestUnlockAdmin = () => {
    setRoleFeedback(null);
    if (!adminPinHash) {
      setPinModalState({
        open: true,
        mode: "setup",
        afterSuccess: "switch_to_admin",
      });
      return;
    }
    setPinModalState({
      open: true,
      mode: "unlock",
      afterSuccess: "switch_to_admin",
    });
  };

  const handlePinSuccess = () => {
    const action = pinModalState.afterSuccess;
    setPinModalState((prev) => ({ ...prev, open: false }));
    if (action === "switch_to_sales") {
      switchRole("sales");
      setRoleFeedback({
        en: "Admin PIN saved and switched to Sales Mode.",
        am: "የባለቤት ፒን ተቀምጧል እና ወደ ሻጭ ሁኔታ ተቀይሯል።",
      });
    } else if (action === "switch_to_admin") {
      switchRole("admin");
      setRoleFeedback({
        en: "Admin Mode unlocked with full access.",
        am: "የባለቤት ሁኔታ በሙሉ ፍቃድ ተከፍቷል።",
      });
    } else {
      setRoleFeedback({
        en: "Admin PIN updated successfully.",
        am: "የባለቤት ፒን በተሳካ ሁኔታ ተዘምኗል።",
      });
    }
  };

  const toggleWeekday = (dayId: number) => {
    const current = syncSchedule.weekdays || [];
    const exists = current.includes(dayId);
    const updated = exists
      ? current.filter((d) => d !== dayId)
      : [...current, dayId].sort((a, b) => a - b);
    if (updated.length === 0) return;
    updateSyncSchedule({ weekdays: updated });
  };

  const handleAddShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const trimmedName = newShopName.trim();
    const trimmedLocation = newShopLocation.trim();
    if (!trimmedName || !trimmedLocation) {
      setShopError({
        en: "Please enter both a shop name and location.",
        am: "እባክዎ የሱቅ ስም እና አድራሻ ያስገቡ።",
      });
      return;
    }
    const duplicate = shops.some(
      (s) => s.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      setShopError({
        en: `A shop named "${trimmedName}" already exists.`,
        am: `"${trimmedName}" የሚባል ሱቅ ቀድሞ ተመዝግቧል።`,
      });
      return;
    }
    addShop({ name: trimmedName, location: trimmedLocation });
    setNewShopName("");
    setNewShopLocation("");
    setShopError(null);
  };

  const startEditingShop = (shop: Shop) => {
    setEditingShopId(shop.id);
    setEditShopName(shop.name);
    setEditShopLocation(shop.location);
    setShopError(null);
  };

  const handleSaveShopEdit = (e: React.FormEvent, shopId: string) => {
    e.preventDefault();
    if (!isAdmin) return;
    const trimmedName = editShopName.trim();
    const trimmedLocation = editShopLocation.trim();
    if (!trimmedName || !trimmedLocation) {
      setShopError({
        en: "Shop name and location cannot be empty.",
        am: "የሱቅ ስም እና አድራሻ ባዶ ሊሆኑ አይችሉም።",
      });
      return;
    }
    const duplicate = shops.some(
      (s) =>
        s.id !== shopId &&
        s.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      setShopError({
        en: `Another shop named "${trimmedName}" already exists.`,
        am: `"${trimmedName}" የሚባል ሌላ ሱቅ አለ።`,
      });
      return;
    }
    updateShop(shopId, { name: trimmedName, location: trimmedLocation });
    setEditingShopId(null);
    setShopError(null);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const trimmedName = newCatName.trim();
    const normalizedPrefix = newCatPrefix
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    if (!trimmedName || !normalizedPrefix) {
      setCatError({
        en: "Enter a category name and an alphanumeric prefix (e.g. DRS).",
        am: "የምድብ ስም እና መለያ ኮድ (ለምሳሌ DRS) ያስገቡ።",
      });
      return;
    }
    if (
      categories.some(
        (c) => c.name.trim().toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      setCatError({
        en: `Category "${trimmedName}" already exists.`,
        am: `"${trimmedName}" የሚባል ምድብ ቀድሞ አለ።`,
      });
      return;
    }
    if (
      categories.some(
        (c) => c.prefix.trim().toUpperCase() === normalizedPrefix
      )
    ) {
      setCatError({
        en: `Prefix "${normalizedPrefix}" is already used by another category.`,
        am: `"${normalizedPrefix}" መለያ ኮድ በሌላ ምድብ ተይዟል።`,
      });
      return;
    }

    addCategory({ name: trimmedName, prefix: normalizedPrefix });
    setNewCatName("");
    setNewCatPrefix("");
    setCatError(null);
  };

  const handleExportBackup = () => {
    if (!isAdmin) return;
    try {
      const payload: BackupPayload = {
        version: 2,
        exportedAt: new Date().toISOString(),
        shops,
        categories,
        items,
        customers,
        sales,
        activeShopId,
        languageMode,
        singleLanguage,
        partnerWhatsApp,
        syncSchedule,
        notificationPrefs,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `bruktawit-boutique-backup-${format(new Date(), "yyyy-MM-dd")}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setBackupMessage({
        type: "success",
        en: `Backup exported (${shops.length} shops, ${items.length} items, ${sales.length} sales).`,
        am: `የመረጃ ቅጂ ወርዷል (${shops.length} ሱቆች፣ ${items.length} እቃዎች፣ ${sales.length} ሽያጮች)።`,
      });
    } catch {
      setBackupMessage({
        type: "error",
        en: "Failed to export backup file. Please try again.",
        am: "የመረጃ ቅጂ ማውረድ አልተቻለም። እባክዎ እንደገና ይሞክሩ።",
      });
    }
  };

  const handleSelectBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (
          !parsed ||
          typeof parsed !== "object" ||
          !Array.isArray(parsed.shops) ||
          !Array.isArray(parsed.categories) ||
          !Array.isArray(parsed.items) ||
          !Array.isArray(parsed.sales)
        ) {
          setBackupMessage({
            type: "error",
            en: "Invalid backup file format. Please select a valid Bruktawit Boutique JSON backup.",
            am: "ልክ ያልሆነ የቅጂ ፋይል። እባክዎ ትክክለኛ የብሩክታዊት ቡቲክ JSON ቅጂ ይምረጡ።",
          });
          return;
        }
        setBackupMessage(null);
        setPendingBackup({
          version: parsed.version ?? 1,
          exportedAt: parsed.exportedAt,
          shops: parsed.shops,
          categories: parsed.categories,
          items: parsed.items,
          customers: Array.isArray(parsed.customers) ? parsed.customers : [],
          sales: parsed.sales,
          activeShopId: parsed.activeShopId ?? null,
          languageMode: parsed.languageMode,
          singleLanguage: parsed.singleLanguage,
          partnerWhatsApp: parsed.partnerWhatsApp,
          syncSchedule: parsed.syncSchedule,
          notificationPrefs: parsed.notificationPrefs,
        });
      } catch {
        setBackupMessage({
          type: "error",
          en: "Could not read backup file. Make sure it is valid JSON.",
          am: "ፋይሉን ማንበብ አልተቻለም። ትክክለኛ JSON ፋይል መሆኑን ያረጋግጡ።",
        });
      }
    };
    reader.onerror = () => {
      setBackupMessage({
        type: "error",
        en: "Failed to read the selected file.",
        am: "የተመረጠውን ፋይል ማንበብ አልተቻለም።",
      });
    };
    reader.readAsText(file);
  };

  const deleteShopStats = shopToDelete
    ? (() => {
        const shopItems = items.filter((i) => i.shopId === shopToDelete.id);
        const shopUnits = shopItems.reduce((sum, i) => sum + i.stockQuantity, 0);
        const shopSalesCount = sales.filter((s) => s.shopId === shopToDelete.id).length;
        return {
          itemCount: shopItems.length,
          unitCount: shopUnits,
          salesCount: shopSalesCount,
        };
      })()
    : null;

  return (
    <div className="w-full max-w-3xl mx-auto space-y-5 pb-10">
      {/* Compact Header with Expand/Collapse & User Guide */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#8b8c7a] mb-1">
            <BilingualText k="navSettings" secondaryClassName="text-sm font-sans" />
          </h2>
          <BilingualText
            k="settingsSubtitle"
            primaryClassName="text-xs sm:text-sm text-[#8b8c7a] opacity-80"
            secondaryClassName="text-[11px] text-[#8b8c7a] opacity-55"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleAllSections}
            className="min-h-[42px] px-3.5 py-1.5 rounded-full bg-white border border-[#e5e1da] hover:bg-[#fcfaf7] text-xs font-bold text-[#8b8c7a] inline-flex items-center gap-1.5 transition-colors"
          >
            <ChevronsUpDown className="w-3.5 h-3.5 text-[#c48d70] shrink-0" />
            <BilingualText
              k={allExpanded ? "collapseAll" : "expandAll"}
              primaryClassName="text-xs font-bold"
              secondaryClassName="text-[9px]"
            />
          </button>
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="min-h-[42px] px-3.5 py-1.5 rounded-full bg-white border border-[#e5e1da] hover:bg-[#fcfaf7] text-xs font-bold text-[#4a443f] inline-flex items-center gap-1.5 transition-colors"
          >
            <BookOpen className="w-4 h-4 text-[#c48d70] shrink-0" />
            <BilingualText
              k="userGuide"
              primaryClassName="text-xs font-bold"
              secondaryClassName="text-[9px]"
            />
          </button>
        </div>
      </div>

      {/* GROUP 1: Access, Alerts & Sync */}
      <div className="space-y-3">
        <div className="px-1">
          <BilingualText
            k="settingsGroupAccessSync"
            primaryClassName="text-[11px] font-bold uppercase tracking-widest text-[#8b8c7a]"
            secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60 normal-case tracking-normal"
          />
        </div>

        {/* 1. User Role & PIN Access */}
        <SettingsAccordion
          id="roles"
          icon={isAdmin ? Unlock : Lock}
          titleKey="userRoleTitle"
          summaryText={roleSummary}
          badgeText={isAdmin ? "Admin" : "Sales"}
          badgeTone={isAdmin ? "sage" : "neutral"}
          isOpen={openSections.has("roles")}
          onToggle={toggleSection}
          tooltip={{
            titleEn: "Admin vs. Sales Mode",
            titleAm: "የባለቤት እና የሻጭ ሁኔታ",
            bodyEn:
              "Sales Mode hides supplier cost prices, profit reports, shop deletion, and backup controls. Returning to Admin Mode requires your personal PIN.",
            bodyAm:
              "የሻጭ ሁኔታ የመግዣ ዋጋ፣ ትርፍ፣ ሱቅ ማጥፋት እና የመረጃ ቅጂን ይደብቃል። ወደ ባለቤት ለመመለስ የግል ፒንዎ ያስፈልጋል።",
          }}
        >
          <div className="space-y-4">
            {roleFeedback && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <BilingualText en={roleFeedback.en} am={roleFeedback.am} />
              </div>
            )}

            {isAdmin ? (
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleRequestSwitchToSales}
                  className="min-h-[50px] px-5 py-2.5 rounded-2xl bg-[#f5f2ed] hover:bg-[#e5e1da] border border-[#e5e1da] text-[#4a443f] text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <Lock className="w-4 h-4 text-[#c48d70] shrink-0" />
                  <BilingualText k="switchToSales" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPinModalState({
                      open: true,
                      mode: adminPinHash ? "change" : "setup",
                      afterSuccess: "none",
                    })
                  }
                  className="min-h-[50px] px-5 py-2.5 rounded-2xl bg-white hover:bg-[#fcfaf7] border border-[#e5e1da] text-[#8b8c7a] text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <KeyRound className="w-4 h-4 text-[#8b8c7a] shrink-0" />
                  <BilingualText k={adminPinHash ? "changeAdminPin" : "setAdminPin"} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleRequestUnlockAdmin}
                className="w-full sm:w-auto min-h-[50px] px-6 py-2.5 rounded-2xl bg-[#8b8c7a] hover:bg-[#7a7b6a] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                <Unlock className="w-4 h-4 shrink-0" />
                <BilingualText
                  k="switchToAdmin"
                  secondaryClassName="text-white/80 opacity-100"
                />
              </button>
            )}
          </div>
        </SettingsAccordion>

        {/* 2. Native & Web Device Notifications */}
        <SettingsAccordion
          id="notifications"
          icon={BellRing}
          titleKey="deviceNotificationsTitle"
          summaryText={notifSummary}
          badgeText={
            permStatus === "granted"
              ? "Active"
              : permStatus === "denied"
              ? "Blocked"
              : permStatus === "prompt"
              ? "Allow"
              : "In-App"
          }
          badgeTone={
            permStatus === "granted"
              ? "emerald"
              : permStatus === "prompt"
              ? "amber"
              : "neutral"
          }
          isOpen={openSections.has("notifications")}
          onToggle={toggleSection}
          tooltip={{
            titleEn: "On-Device Notifications",
            titleAm: "የመሳሪያ ማሳወቂያዎች",
            bodyEn:
              "On Android APK builds, scheduled sync reminders run natively in the background and appear in your phone's notification tray even when the app is closed.",
            bodyAm:
              "በአንድሮይድ መተግበሪያ ላይ የታቀዱ የማመሳሰል ማስታወሻዎች መተግበሪያው ተዘግቶ ቢሆንም በስልክዎ ላይ በቀጥታ ይታያሉ።",
          }}
        >
          <div className="space-y-4">
            {/* Permission Bar */}
            <div
              className={cn(
                "p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3",
                permStatus === "granted"
                  ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                  : permStatus === "denied"
                  ? "bg-red-50/70 border-red-200 text-red-800"
                  : "bg-[#fcfaf7] border-[#e5e1da] text-[#4a443f]"
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {permStatus === "granted" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#c48d70] shrink-0" />
                )}
                <BilingualText
                  k={
                    permStatus === "granted"
                      ? "permissionAllowed"
                      : permStatus === "denied"
                      ? "permissionBlocked"
                      : permStatus === "prompt"
                      ? "permissionRequired"
                      : "permissionUnsupported"
                  }
                  primaryClassName="text-xs font-bold"
                  secondaryClassName="text-[10px] opacity-75"
                />
              </div>
              {permStatus === "prompt" && (
                <button
                  type="button"
                  onClick={handleRequestNotifPermission}
                  className="min-h-[40px] px-4 py-1.5 rounded-full bg-[#8b8c7a] hover:bg-[#7a7b6a] text-white text-xs font-bold transition-colors"
                >
                  <BilingualText
                    k="allowNotificationsBtn"
                    primaryClassName="text-xs font-bold"
                    secondaryClassName="text-[9px] text-white/80 opacity-100 mt-0"
                  />
                </button>
              )}
            </div>

            {/* Master Switch */}
            <div className="flex items-center justify-between gap-3 py-1">
              <BilingualText
                k="enableDeviceNotifications"
                primaryClassName="text-sm font-bold text-[#4a443f]"
                secondaryClassName="text-[11px] text-[#8b8c7a] opacity-65"
              />
              <ToggleSwitch
                checked={notificationPrefs.enabled}
                onChange={() =>
                  updateNotificationPrefs({ enabled: !notificationPrefs.enabled })
                }
                ariaLabel="Toggle device notifications"
              />
            </div>

            {notificationPrefs.enabled && (
              <div className="space-y-4 border-t border-[#ede9e1] pt-4">
                {/* 3 Event Triggers */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#fcfaf7] border border-[#ede9e1]">
                    <BilingualText
                      k="notifySyncRemindersLabel"
                      primaryClassName="text-xs sm:text-sm font-semibold text-[#4a443f]"
                      secondaryClassName="text-[10px] text-[#8b8c7a] opacity-65"
                    />
                    <ToggleSwitch
                      checked={notificationPrefs.notifySyncReminders}
                      onChange={() =>
                        updateNotificationPrefs({
                          notifySyncReminders: !notificationPrefs.notifySyncReminders,
                        })
                      }
                      ariaLabel="Toggle scheduled sync notifications"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#fcfaf7] border border-[#ede9e1]">
                    <BilingualText
                      k="notifyApprovalUpdatesLabel"
                      primaryClassName="text-xs sm:text-sm font-semibold text-[#4a443f]"
                      secondaryClassName="text-[10px] text-[#8b8c7a] opacity-65"
                    />
                    <ToggleSwitch
                      checked={notificationPrefs.notifyApprovalUpdates}
                      onChange={() =>
                        updateNotificationPrefs({
                          notifyApprovalUpdates:
                            !notificationPrefs.notifyApprovalUpdates,
                        })
                      }
                      ariaLabel="Toggle approval update notifications"
                    />
                  </div>

                  <div className="p-3 rounded-2xl bg-[#fcfaf7] border border-[#ede9e1] space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <BilingualText
                        k="notifyLowStockLabel"
                        primaryClassName="text-xs sm:text-sm font-semibold text-[#4a443f]"
                        secondaryClassName="text-[10px] text-[#8b8c7a] opacity-65"
                      />
                      <ToggleSwitch
                        checked={notificationPrefs.notifyLowStock}
                        onChange={() =>
                          updateNotificationPrefs({
                            notifyLowStock: !notificationPrefs.notifyLowStock,
                          })
                        }
                        ariaLabel="Toggle low stock notifications"
                      />
                    </div>

                    {notificationPrefs.notifyLowStock && (
                      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#ede9e1]">
                        <BilingualText
                          k="lowStockThresholdLabel"
                          primaryClassName="text-xs font-bold text-[#8b8c7a]"
                          secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60"
                        />
                        <div className="flex items-center gap-2 bg-white border border-[#e5e1da] rounded-full px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateNotificationPrefs({
                                lowStockThreshold: Math.max(
                                  1,
                                  notificationPrefs.lowStockThreshold - 1
                                ),
                              })
                            }
                            aria-label="Decrease low stock threshold"
                            className="w-8 h-8 rounded-full flex items-center justify-center text-[#8b8c7a] hover:bg-[#f5f2ed]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-bold text-[#4a443f] w-14 text-center tabular-nums">
                            ≤ {notificationPrefs.lowStockThreshold}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateNotificationPrefs({
                                lowStockThreshold: Math.min(
                                  20,
                                  notificationPrefs.lowStockThreshold + 1
                                ),
                              })
                            }
                            aria-label="Increase low stock threshold"
                            className="w-8 h-8 rounded-full flex items-center justify-center text-[#8b8c7a] hover:bg-[#f5f2ed]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Alert Style: Sound, Vibration, Quiet Hours */}
                <div className="space-y-3 pt-1">
                  <BilingualText
                    k="alertStyleLabel"
                    primaryClassName="text-xs font-bold uppercase tracking-wider text-[#c48d70]"
                    secondaryClassName="text-[10px] text-[#8b8c7a] normal-case"
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateNotificationPrefs({
                          soundEnabled: !notificationPrefs.soundEnabled,
                        })
                      }
                      className={cn(
                        "min-h-[50px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2 transition-all",
                        notificationPrefs.soundEnabled
                          ? "bg-[#f5f2ed] border-[#8b8c7a]/60 text-[#4a443f]"
                          : "bg-white border-[#e5e1da] text-[#8b8c7a] opacity-75"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <Volume2 className="w-4 h-4 text-[#c48d70] shrink-0" />
                        <BilingualText
                          k="soundLabel"
                          primaryClassName="text-xs font-bold"
                          secondaryClassName="text-[9px]"
                        />
                      </div>
                      <span className="text-[10px] font-bold uppercase">
                        {notificationPrefs.soundEnabled ? "On" : "Off"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateNotificationPrefs({
                          vibrationEnabled: !notificationPrefs.vibrationEnabled,
                        })
                      }
                      className={cn(
                        "min-h-[50px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2 transition-all",
                        notificationPrefs.vibrationEnabled
                          ? "bg-[#f5f2ed] border-[#8b8c7a]/60 text-[#4a443f]"
                          : "bg-white border-[#e5e1da] text-[#8b8c7a] opacity-75"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <Vibrate className="w-4 h-4 text-[#c48d70] shrink-0" />
                        <BilingualText
                          k="vibrationLabel"
                          primaryClassName="text-xs font-bold"
                          secondaryClassName="text-[9px]"
                        />
                      </div>
                      <span className="text-[10px] font-bold uppercase">
                        {notificationPrefs.vibrationEnabled ? "On" : "Off"}
                      </span>
                    </button>
                  </div>

                  {/* Quiet Hours */}
                  <div className="p-3.5 rounded-2xl bg-[#fcfaf7] border border-[#ede9e1] space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Moon className="w-4 h-4 text-[#8b8c7a] shrink-0" />
                        <div>
                          <BilingualText
                            k="quietHoursLabel"
                            primaryClassName="text-xs sm:text-sm font-bold text-[#4a443f]"
                            secondaryClassName="text-[10px] text-[#8b8c7a] opacity-65"
                          />
                          <BilingualText
                            k="quietHoursHint"
                            primaryClassName="text-[10px] text-[#8b8c7a] mt-0.5"
                            secondaryClassName="text-[9px] text-[#8b8c7a] opacity-60"
                          />
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={notificationPrefs.quietHoursEnabled}
                        onChange={() =>
                          updateNotificationPrefs({
                            quietHoursEnabled: !notificationPrefs.quietHoursEnabled,
                          })
                        }
                        ariaLabel="Toggle quiet hours"
                      />
                    </div>

                    {notificationPrefs.quietHoursEnabled && (
                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#ede9e1]">
                        <div>
                          <label className="block mb-1">
                            <BilingualText
                              k="quietFromLabel"
                              primaryClassName="text-[10px] font-bold uppercase text-[#8b8c7a]"
                              secondaryClassName="text-[9px] text-[#8b8c7a] opacity-60 normal-case"
                            />
                          </label>
                          <input
                            type="time"
                            value={notificationPrefs.quietHoursStart}
                            onChange={(e) =>
                              updateNotificationPrefs({
                                quietHoursStart: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 bg-white border border-[#e5e1da] rounded-xl text-xs sm:text-sm font-bold text-[#4a443f] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block mb-1">
                            <BilingualText
                              k="quietToLabel"
                              primaryClassName="text-[10px] font-bold uppercase text-[#8b8c7a]"
                              secondaryClassName="text-[9px] text-[#8b8c7a] opacity-60 normal-case"
                            />
                          </label>
                          <input
                            type="time"
                            value={notificationPrefs.quietHoursEnd}
                            onChange={(e) =>
                              updateNotificationPrefs({
                                quietHoursEnd: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 bg-white border border-[#e5e1da] rounded-xl text-xs sm:text-sm font-bold text-[#4a443f] tabular-nums"
                          />
                        </div>
                        {currentlyInQuietHours && (
                          <div className="col-span-2 text-[11px] font-semibold text-[#8b8c7a] flex items-center gap-1.5">
                            <Moon className="w-3.5 h-3.5 text-[#c48d70]" />
                            <span>Quiet Hours active right now (silent delivery).</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Test Notification Button */}
                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleSendTestNotification}
                    className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#8b8c7a] hover:bg-[#7a7b6a] active:scale-[0.99] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <BilingualText
                      k="sendTestNotificationBtn"
                      secondaryClassName="text-white/80 opacity-100"
                    />
                  </button>

                  {testNotifFeedback && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <BilingualText
                        en={testNotifFeedback.en}
                        am={testNotifFeedback.am}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </SettingsAccordion>

        {/* 3. Sync Schedule & WhatsApp Account */}
        <SettingsAccordion
          id="sync"
          icon={Bell}
          titleKey="syncScheduleTitle"
          summaryText={syncSummary}
          badgeText={!isAdmin ? "Admin Only" : undefined}
          isOpen={openSections.has("sync")}
          onToggle={toggleSection}
          tooltip={{
            titleEn: "Sync Schedule & WhatsApp",
            titleAm: "የማመሳሰል ፕሮግራም እና ዋትስአፕ",
            bodyEn:
              "Admin sets the Daily, Interval, or Weekly sync schedule. When Admin syncs to Sales, this schedule updates automatically on the Sales device.",
            bodyAm:
              "ባለቤቱ በየቀኑ፣ በሰዓት ልዩነት ወይም በተመረጡ ቀናት ያዘጋጃል። ወደ ሻጭ ሲመሳሰል ፕሮግራሙ በራሱ ወደ ሻጭ ስልክ ይተላለፋል።",
          }}
        >
          <div className="space-y-5">
            <div>
              <label className="flex items-center gap-2 mb-1.5">
                <MessageCircle className="w-4 h-4 text-[#c48d70] shrink-0" />
                <BilingualText
                  k="whatsappAccountLabel"
                  primaryClassName="text-xs font-bold uppercase tracking-wider text-[#c48d70]"
                  secondaryClassName="text-[10px] text-[#8b8c7a] normal-case"
                />
              </label>
              <input
                type="tel"
                value={partnerWhatsApp}
                onChange={(e) => setPartnerWhatsApp(e.target.value)}
                placeholder={tPlain("whatsappPlaceholder")}
                className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm text-[#4a443f] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] tabular-nums"
              />
            </div>

            <div className="border-t border-[#ede9e1] pt-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <BilingualText
                  k="enableSyncReminder"
                  primaryClassName="text-sm font-bold text-[#4a443f]"
                  secondaryClassName="text-xs text-[#8b8c7a] opacity-65"
                />
                <ToggleSwitch
                  checked={syncSchedule.enabled}
                  disabled={!isAdmin}
                  onChange={() =>
                    updateSyncSchedule({ enabled: !syncSchedule.enabled })
                  }
                  ariaLabel="Toggle sync schedule"
                />
              </div>

              {syncSchedule.enabled && (
                <div
                  className={cn(
                    "space-y-4",
                    !isAdmin && "opacity-75 pointer-events-none"
                  )}
                >
                  <div className="grid grid-cols-3 gap-2 bg-[#f5f2ed] p-1.5 rounded-2xl border border-[#e5e1da]">
                    {(
                      [
                        { id: "daily", key: "scheduleDaily" },
                        { id: "interval", key: "scheduleInterval" },
                        { id: "weekly", key: "scheduleWeekly" },
                      ] as {
                        id: SyncScheduleMode;
                        key:
                          | "scheduleDaily"
                          | "scheduleInterval"
                          | "scheduleWeekly";
                      }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!isAdmin}
                        onClick={() => updateSyncSchedule({ mode: opt.id })}
                        className={cn(
                          "min-h-[46px] px-2 py-1.5 rounded-xl transition-all flex items-center justify-center text-center",
                          syncSchedule.mode === opt.id
                            ? "bg-white text-[#4a443f] shadow-sm font-bold"
                            : "text-[#8b8c7a]"
                        )}
                      >
                        <BilingualText
                          k={opt.key}
                          align="center"
                          primaryClassName="text-xs font-bold"
                          secondaryClassName="text-[9px] opacity-65 mt-0"
                        />
                      </button>
                    ))}
                  </div>

                  {syncSchedule.mode === "daily" && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#fcfaf7] border border-[#ede9e1] rounded-2xl p-4">
                      <BilingualText
                        en="Daily Reminder Time"
                        am="ዕለታዊ የማስታወሻ ሰዓት"
                        primaryClassName="text-xs font-bold text-[#4a443f]"
                        secondaryClassName="text-[11px] text-[#8b8c7a] opacity-65"
                      />
                      <input
                        type="time"
                        disabled={!isAdmin}
                        value={syncSchedule.dailyTime}
                        onChange={(e) =>
                          updateSyncSchedule({ dailyTime: e.target.value })
                        }
                        className="px-4 py-2.5 bg-white border border-[#e5e1da] rounded-xl text-sm font-bold text-[#4a443f] tabular-nums"
                      />
                    </div>
                  )}

                  {syncSchedule.mode === "interval" && (
                    <div className="bg-[#fcfaf7] border border-[#ede9e1] rounded-2xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <BilingualText
                          en="Remind Every (Hours)"
                          am="በየስንት ሰዓት ያስታውስ"
                          primaryClassName="text-xs font-bold text-[#4a443f]"
                          secondaryClassName="text-[11px] text-[#8b8c7a] opacity-65"
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={72}
                            disabled={!isAdmin}
                            value={syncSchedule.intervalHours}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (!Number.isNaN(val)) {
                                updateSyncSchedule({
                                  intervalHours: Math.min(72, Math.max(1, val)),
                                });
                              }
                            }}
                            className="w-20 px-3 py-2 bg-white border border-[#e5e1da] rounded-xl text-sm font-bold text-center text-[#4a443f] tabular-nums"
                          />
                          <span className="text-xs font-bold text-[#8b8c7a]">hrs</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[2, 4, 6, 12, 24].map((h) => (
                          <button
                            key={h}
                            type="button"
                            disabled={!isAdmin}
                            onClick={() => updateSyncSchedule({ intervalHours: h })}
                            className={cn(
                              "min-h-[38px] px-3.5 py-1 rounded-xl text-xs font-bold border transition-colors tabular-nums",
                              syncSchedule.intervalHours === h
                                ? "bg-[#8b8c7a] text-white border-[#8b8c7a]"
                                : "bg-white text-[#8b8c7a] border-[#e5e1da] hover:bg-[#f5f2ed]"
                            )}
                          >
                            Every {h}h
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {syncSchedule.mode === "weekly" && (
                    <div className="bg-[#fcfaf7] border border-[#ede9e1] rounded-2xl p-4 space-y-3">
                      <div className="grid grid-cols-7 gap-1.5">
                        {WEEKDAYS.map((day) => {
                          const selected = (syncSchedule.weekdays || []).includes(
                            day.id
                          );
                          return (
                            <button
                              key={day.id}
                              type="button"
                              disabled={!isAdmin}
                              onClick={() => toggleWeekday(day.id)}
                              className={cn(
                                "min-h-[46px] py-1.5 rounded-xl border transition-all flex flex-col items-center justify-center",
                                selected
                                  ? "bg-[#8b8c7a] text-white border-[#8b8c7a] font-bold"
                                  : "bg-white text-[#8b8c7a] border-[#e5e1da]"
                              )}
                            >
                              <span className="text-[11px] font-bold leading-tight">
                                {day.en}
                              </span>
                              <span
                                className={cn(
                                  "text-[9px] mt-0.5 leading-tight",
                                  selected ? "text-white/80" : "opacity-60"
                                )}
                              >
                                {day.am}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-between gap-3 pt-1">
                        <BilingualText
                          en="Reminder Time"
                          am="የማስታወሻ ሰዓት"
                          primaryClassName="text-xs font-bold text-[#4a443f]"
                          secondaryClassName="text-[11px] text-[#8b8c7a] opacity-65"
                        />
                        <input
                          type="time"
                          disabled={!isAdmin}
                          value={syncSchedule.weeklyTime}
                          onChange={(e) =>
                            updateSyncSchedule({ weeklyTime: e.target.value })
                          }
                          className="px-4 py-2 bg-white border border-[#e5e1da] rounded-xl text-sm font-bold text-[#4a443f] tabular-nums"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs px-1">
                    <BilingualText
                      k="nextSyncDueLabel"
                      primaryClassName="font-bold text-[#8b8c7a]"
                      secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60"
                    />
                    <span className="font-bold text-[#c48d70] tabular-nums">
                      {nextScheduleInfo.isDue
                        ? "Due Now"
                        : nextScheduleInfo.nextDueAt
                        ? format(nextScheduleInfo.nextDueAt, "EEE, MMM dd · h:mm a")
                        : "—"}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </SettingsAccordion>
      </div>

      {/* GROUP 2: Store & Catalog */}
      <div className="space-y-3 pt-1">
        <div className="px-1">
          <BilingualText
            k="settingsGroupStoreCatalog"
            primaryClassName="text-[11px] font-bold uppercase tracking-widest text-[#8b8c7a]"
            secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60 normal-case tracking-normal"
          />
        </div>

        {/* 4. Your Shops */}
        <SettingsAccordion
          id="shops"
          icon={Store}
          titleKey="yourShops"
          summaryText={shopsSummary}
          badgeText={!isAdmin ? "Admin Only" : `${shops.length}`}
          isOpen={openSections.has("shops")}
          onToggle={toggleSection}
        >
          <div>
            {shopError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <BilingualText en={shopError.en} am={shopError.am} />
              </div>
            )}

            {isAdmin && (
              <form onSubmit={handleAddShop} className="mb-5 space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder={tPlain("shopNamePlaceholder")}
                    required
                    value={newShopName}
                    onChange={(e) => {
                      setNewShopName(e.target.value);
                      if (shopError) setShopError(null);
                    }}
                    className="w-full px-4 py-2.5 border border-[#e5e1da] rounded-xl text-sm bg-[#fcfaf7] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                  />
                  <input
                    type="text"
                    placeholder={tPlain("locationPlaceholder")}
                    required
                    value={newShopLocation}
                    onChange={(e) => {
                      setNewShopLocation(e.target.value);
                      if (shopError) setShopError(null);
                    }}
                    className="w-full px-4 py-2.5 border border-[#e5e1da] rounded-xl text-sm bg-[#fcfaf7] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[48px] flex items-center justify-center py-2.5 bg-[#f5f2ed] text-[#8b8c7a] border border-[#e5e1da] rounded-xl text-sm font-bold hover:bg-[#e5e1da] active:scale-[0.99] transition gap-2"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <BilingualText k="addShop" />
                </button>
              </form>
            )}

            <div className="space-y-2.5">
              {shops.map((shop) => {
                const isActive = shop.id === activeShopId;
                const isEditing = isAdmin && editingShopId === shop.id;
                const shopItemCount = items.filter((i) => i.shopId === shop.id).length;

                if (isEditing) {
                  return (
                    <form
                      key={shop.id}
                      onSubmit={(e) => handleSaveShopEdit(e, shop.id)}
                      className="p-4 border border-[#c48d70] bg-[#fcfaf7] rounded-2xl space-y-2.5"
                    >
                      <input
                        type="text"
                        value={editShopName}
                        onChange={(e) => setEditShopName(e.target.value)}
                        placeholder={tPlain("shopNamePlaceholder")}
                        required
                        className="w-full px-3 py-2 border border-[#e5e1da] rounded-xl text-sm bg-white focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                      />
                      <input
                        type="text"
                        value={editShopLocation}
                        onChange={(e) => setEditShopLocation(e.target.value)}
                        placeholder={tPlain("locationPlaceholder")}
                        required
                        className="w-full px-3 py-2 border border-[#e5e1da] rounded-xl text-sm bg-white focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                      />
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingShopId(null)}
                          className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-white border border-[#e5e1da] text-xs font-semibold text-[#8b8c7a] hover:bg-[#f5f2ed] inline-flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <BilingualText k="cancel" />
                        </button>
                        <button
                          type="submit"
                          className="min-h-[44px] px-4 py-1.5 rounded-xl bg-[#8b8c7a] text-white text-xs font-bold hover:bg-[#7a7b6a] inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <BilingualText
                            k="save"
                            secondaryClassName="text-white/80 opacity-100"
                          />
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <div
                    key={shop.id}
                    className={cn(
                      "flex items-center justify-between gap-2 p-3.5 border rounded-2xl transition-colors",
                      isActive
                        ? "border-[#c48d70]/60 bg-[#fcfaf7]"
                        : "border-[#e5e1da] bg-[#fcfaf7] hover:bg-[#f5f2ed]/60"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveShopId(shop.id)}
                      className="flex-1 text-left min-w-0 min-h-[44px] flex flex-col justify-center"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#4a443f] truncate">{shop.name}</span>
                        {isActive && (
                          <span className="text-[10px] text-[#c48d70] uppercase tracking-wider font-bold">
                            · {tPlain("active")}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#8b8c7a] mt-0.5 truncate">
                        {shop.location} · <span className="tabular-nums">{shopItemCount}</span>{" "}
                        {tPlain("items").toLowerCase()}
                      </div>
                    </button>

                    {isAdmin && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditingShop(shop)}
                          aria-label={`Edit ${shop.name}`}
                          title={tPlain("edit")}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#8b8c7a] hover:text-[#4a443f] hover:bg-white rounded-xl transition active:scale-95"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShopToDelete(shop)}
                          aria-label={`Delete ${shop.name}`}
                          title={tPlain("delete")}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#8b8c7a] hover:text-red-600 hover:bg-red-50 rounded-xl transition active:scale-95"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              {shops.length === 0 && (
                <div className="text-sm text-[#8b8c7a] italic text-center py-4">
                  <BilingualText k="noShopsYet" align="center" />
                </div>
              )}
            </div>
          </div>
        </SettingsAccordion>

        {/* 5. Categories */}
        <SettingsAccordion
          id="categories"
          icon={Tag}
          titleKey="categoriesTitle"
          summaryText={categoriesSummary}
          badgeText={!isAdmin ? "Admin Only" : `${categories.length}`}
          isOpen={openSections.has("categories")}
          onToggle={toggleSection}
        >
          <div>
            {catError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <BilingualText en={catError.en} am={catError.am} />
              </div>
            )}

            {isAdmin && (
              <form
                onSubmit={handleAddCategory}
                className="mb-5 flex gap-3 items-start"
              >
                <div className="flex-1 space-y-2.5">
                  <input
                    type="text"
                    placeholder={tPlain("categoryNamePlaceholder")}
                    required
                    value={newCatName}
                    onChange={(e) => {
                      setNewCatName(e.target.value);
                      if (catError) setCatError(null);
                    }}
                    className="w-full px-4 py-2.5 border border-[#e5e1da] rounded-xl text-sm bg-[#fcfaf7] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                  />
                  <input
                    type="text"
                    placeholder={tPlain("prefixPlaceholder")}
                    required
                    maxLength={4}
                    value={newCatPrefix}
                    onChange={(e) => {
                      setNewCatPrefix(e.target.value);
                      if (catError) setCatError(null);
                    }}
                    className="w-full px-4 py-2.5 border border-[#e5e1da] rounded-xl text-sm uppercase bg-[#fcfaf7] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                  />
                </div>
                <button
                  type="submit"
                  className="h-[92px] px-4 flex flex-col items-center justify-center bg-[#f5f2ed] border border-[#e5e1da] text-[#8b8c7a] rounded-2xl text-sm font-bold hover:bg-[#e5e1da] active:scale-[0.98] transition whitespace-nowrap"
                >
                  <Plus className="w-5 h-5 mb-1" />
                  <BilingualText k="add" align="center" />
                </button>
              </form>
            )}

            <div className="grid sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
              {categories.map((cat) => {
                const pair = formatCategory(cat);
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between p-3.5 border border-[#e5e1da] rounded-2xl bg-[#fcfaf7]"
                  >
                    <div className="flex flex-col leading-tight min-w-0 pr-2">
                      <span className="font-bold text-sm text-[#4a443f] truncate">
                        {pair.primary}
                      </span>
                      {pair.secondary && (
                        <span className="text-[11px] text-[#8b8c7a] opacity-65 mt-0.5 truncate">
                          {pair.secondary}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] uppercase font-bold tracking-wider text-[#c48d70] tabular-nums shrink-0">
                      {cat.prefix}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </SettingsAccordion>
      </div>

      {/* GROUP 3: App & Data */}
      <div className="space-y-3 pt-1">
        <div className="px-1">
          <BilingualText
            k="settingsGroupAppData"
            primaryClassName="text-[11px] font-bold uppercase tracking-widest text-[#8b8c7a]"
            secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60 normal-case tracking-normal"
          />
        </div>

        {/* 6. Language & Display */}
        <SettingsAccordion
          id="language"
          icon={Languages}
          titleKey="languageDisplayTitle"
          summaryText={languageSummary}
          badgeText="ETB · ብር"
          isOpen={openSections.has("language")}
          onToggle={toggleSection}
        >
          <div className="grid sm:grid-cols-2 gap-5 items-start">
            <div className="space-y-2">
              <BilingualText
                k="displayModeLabel"
                primaryClassName="text-xs font-bold uppercase tracking-wider text-[#c48d70]"
                secondaryClassName="text-[11px] text-[#8b8c7a] normal-case tracking-normal"
              />
              <div className="grid grid-cols-2 gap-2 bg-[#f5f2ed] p-1.5 rounded-2xl border border-[#e5e1da]">
                <button
                  type="button"
                  onClick={() => setLanguageMode("dual")}
                  className={cn(
                    "min-h-[48px] px-3 py-2 rounded-xl transition-all flex flex-col items-center justify-center text-center",
                    languageMode === "dual"
                      ? "bg-white text-[#4a443f] shadow-sm font-bold"
                      : "text-[#8b8c7a] hover:text-[#4a443f]"
                  )}
                >
                  <span className="text-sm font-bold leading-tight">Dual</span>
                  <span className="text-[10px] opacity-65 mt-0.5 leading-tight">
                    EN + አማርኛ
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setLanguageMode("single")}
                  className={cn(
                    "min-h-[48px] px-3 py-2 rounded-xl transition-all flex flex-col items-center justify-center text-center",
                    languageMode === "single"
                      ? "bg-white text-[#4a443f] shadow-sm font-bold"
                      : "text-[#8b8c7a] hover:text-[#4a443f]"
                  )}
                >
                  <span className="text-sm font-bold leading-tight">Single</span>
                  <span className="text-[10px] opacity-65 mt-0.5 leading-tight">
                    ነጠላ ቋንቋ
                  </span>
                </button>
              </div>
            </div>

            {languageMode === "single" ? (
              <div className="space-y-2">
                <BilingualText
                  k="singleLanguageLabel"
                  primaryClassName="text-xs font-bold uppercase tracking-wider text-[#c48d70]"
                  secondaryClassName="text-[11px] text-[#8b8c7a] normal-case tracking-normal"
                />
                <div className="grid grid-cols-2 gap-2 bg-[#f5f2ed] p-1.5 rounded-2xl border border-[#e5e1da]">
                  <button
                    type="button"
                    onClick={() => setSingleLanguage("en")}
                    className={cn(
                      "min-h-[48px] px-3 py-2 rounded-xl transition-all text-sm font-bold",
                      singleLanguage === "en"
                        ? "bg-white text-[#4a443f] shadow-sm"
                        : "text-[#8b8c7a] hover:text-[#4a443f]"
                    )}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setSingleLanguage("am")}
                    className={cn(
                      "min-h-[48px] px-3 py-2 rounded-xl transition-all text-sm font-bold",
                      singleLanguage === "am"
                        ? "bg-white text-[#4a443f] shadow-sm"
                        : "text-[#8b8c7a] hover:text-[#4a443f]"
                    )}
                  >
                    አማርኛ
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#fcfaf7] border border-[#ede9e1] rounded-2xl p-4 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8b8c7a]">
                  Primary · Secondary Preview
                </p>
                <div className="flex items-center justify-between pt-1">
                  <BilingualText
                    en="English (Primary)"
                    am="አማርኛ (ሁለተኛ ቋንቋ)"
                    primaryClassName="text-sm font-bold text-[#4a443f]"
                    secondaryClassName="text-xs text-[#4a443f] opacity-60"
                  />
                  <span className="text-xs font-bold text-[#c48d70] tabular-nums">
                    ETB 1,250.00
                  </span>
                </div>
              </div>
            )}
          </div>
        </SettingsAccordion>

        {/* 7. Data Backup & Restore (Admin Only) */}
        {isAdmin && (
          <SettingsAccordion
            id="backup"
            icon={ShieldCheck}
            titleKey="backupTitle"
            summaryText={backupSummary}
            badgeText="Admin"
            badgeTone="sage"
            isOpen={openSections.has("backup")}
            onToggle={toggleSection}
          >
            <div className="space-y-4">
              {backupMessage && (
                <div
                  className={cn(
                    "p-3.5 rounded-2xl border text-xs sm:text-sm font-medium flex items-center gap-2.5",
                    backupMessage.type === "success"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-red-50 border-red-200 text-red-700"
                  )}
                >
                  {backupMessage.type === "success" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <BilingualText en={backupMessage.en} am={backupMessage.am} />
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#8b8c7a] hover:bg-[#7a7b6a] active:scale-[0.98] text-white text-sm font-bold flex items-center justify-center gap-2.5 transition-all shadow-sm"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <BilingualText
                    k="exportBackup"
                    secondaryClassName="text-white/80 opacity-100"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#f5f2ed] hover:bg-[#e5e1da] active:scale-[0.98] text-[#4a443f] border border-[#e5e1da] text-sm font-bold flex items-center justify-center gap-2.5 transition-all"
                >
                  <Upload className="w-4 h-4 text-[#c48d70] shrink-0" />
                  <BilingualText k="restoreBackup" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={handleSelectBackupFile}
                />
              </div>
            </div>
          </SettingsAccordion>
        )}
      </div>

      {/* Admin PIN Modal */}
      <AdminPinModal
        open={pinModalState.open}
        mode={pinModalState.mode}
        onClose={() => setPinModalState((prev) => ({ ...prev, open: false }))}
        onSuccess={handlePinSuccess}
      />

      {/* User Guide Modal */}
      <UserGuideModal open={showGuide} onClose={() => setShowGuide(false)} />

      {/* Two-Step Shop Deletion Protection Modal */}
      <ConfirmActionModal
        open={Boolean(shopToDelete)}
        title={
          shopToDelete ? (
            <BilingualText
              en={`Delete "${shopToDelete.name}"?`}
              am={`"${shopToDelete.name}" ሱቅን ያጥፉ?`}
              secondaryClassName="text-xs font-sans"
            />
          ) : (
            <BilingualText en="Delete Shop?" am="ሱቁን ያጥፉ?" />
          )
        }
        description={<BilingualText k="deleteShopDesc" />}
        finalWarning={
          shopToDelete ? (
            <BilingualText
              en={`You are about to permanently delete "${shopToDelete.name}" and all ${deleteShopStats?.itemCount ?? 0} items and ${deleteShopStats?.salesCount ?? 0} sales records attached to it. This cannot be undone.`}
              am={`"${shopToDelete.name}" ሱቅን፣ ${deleteShopStats?.itemCount ?? 0} እቃዎችን እና ${deleteShopStats?.salesCount ?? 0} የሽያጭ መዝገቦችን እስከመጨረሻው ሊያጠፉ ነው። ይህ እርምጃ ሊመለስ አይችልም።`}
            />
          ) : undefined
        }
        continueLabel={
          <BilingualText
            k="continueToDelete"
            secondaryClassName="text-white/80 opacity-100"
          />
        }
        confirmLabel={
          <BilingualText
            k="permanentlyDeleteShop"
            secondaryClassName="text-white/80 opacity-100"
          />
        }
        tone="danger"
        requireTwoStep={true}
        impactItems={
          shopToDelete && deleteShopStats
            ? [
                {
                  label: <BilingualText en="Shop Location" am="የሱቅ አድራሻ" />,
                  value: shopToDelete.location,
                },
                {
                  label: <BilingualText en="Inventory Items" am="የክምችት እቃዎች" />,
                  value: `${deleteShopStats.itemCount}`,
                },
                {
                  label: <BilingualText en="Total Stock Units" am="ጠቅላላ ክምችት ብዛት" />,
                  value: `${deleteShopStats.unitCount}`,
                },
                {
                  label: <BilingualText en="Sales History" am="የሽያጭ ታሪክ" />,
                  value: `${deleteShopStats.salesCount}`,
                },
              ]
            : []
        }
        onCancel={() => setShopToDelete(null)}
        onConfirm={() => {
          if (shopToDelete) {
            deleteShop(shopToDelete.id);
            setShopToDelete(null);
          }
        }}
      />

      {/* Two-Step Backup Restore Confirmation Modal */}
      <ConfirmActionModal
        open={Boolean(pendingBackup)}
        title={
          <BilingualText
            k="restoreModalTitle"
            secondaryClassName="text-xs font-sans"
          />
        }
        description={<BilingualText k="restoreModalDesc" />}
        finalWarning={<BilingualText k="restoreFinalWarning" />}
        continueLabel={
          <BilingualText
            k="reviewAndContinue"
            secondaryClassName="text-white/80 opacity-100"
          />
        }
        confirmLabel={
          <BilingualText
            k="overwriteAndRestore"
            secondaryClassName="text-white/80 opacity-100"
          />
        }
        tone="warning"
        requireTwoStep={true}
        impactItems={
          pendingBackup
            ? [
                {
                  label: <BilingualText en="Shops in Backup" am="በቅጂው ውስጥ ያሉ ሱቆች" />,
                  value: `${pendingBackup.shops.length}`,
                },
                {
                  label: <BilingualText en="Categories in Backup" am="ምድቦች" />,
                  value: `${pendingBackup.categories.length}`,
                },
                {
                  label: <BilingualText en="Inventory Items" am="እቃዎች" />,
                  value: `${pendingBackup.items.length}`,
                },
                {
                  label: <BilingualText en="Sales Records" am="የሽያጭ መዝገቦች" />,
                  value: `${pendingBackup.sales.length}`,
                },
              ]
            : []
        }
        onCancel={() => setPendingBackup(null)}
        onConfirm={() => {
          if (pendingBackup) {
            restoreBackup(pendingBackup);
            setBackupMessage({
              type: "success",
              en: `Restored ${pendingBackup.shops.length} shops, ${pendingBackup.items.length} items, and ${pendingBackup.sales.length} sales.`,
              am: `${pendingBackup.shops.length} ሱቆች፣ ${pendingBackup.items.length} እቃዎች እና ${pendingBackup.sales.length} ሽያጮች ተመልሰዋል።`,
            });
            setPendingBackup(null);
          }
        }}
      />
    </div>
  );
}

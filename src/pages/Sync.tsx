import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { format } from "date-fns";
import {
  Wifi,
  MessageCircle,
  QrCode,
  Send,
  Download,
  Upload,
  Check,
  X,
  ChevronDown,
  Bell,
  Clock,
  Copy,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  Camera,
  SlidersHorizontal,
  ExternalLink,
} from "lucide-react";
import { useStore } from "../store";
import {
  computeBetweenSyncSummary,
  computeNextSyncDue,
  decodeSyncCode,
  encodeSyncCode,
  formatWhatsAppSyncMessage,
  validateSyncPacket,
} from "../sync/syncEngine";
import {
  buildSafeWhatsAppUrl,
  generatePairingCode,
  sanitizeWhatsAppDigits,
  validateHotspotUrl,
} from "../sync/security";
import { BilingualText } from "../components/BilingualText";
import { InfoTooltip } from "../components/InfoTooltip";
import { useI18n } from "../i18n";
import { cn, formatETB } from "../utils";
import { notifyApprovalDecisionsOnSales } from "../notifications/deviceNotifications";

type SyncChannelTab = "hotspot" | "whatsapp" | "qr";

export function Sync() {
  const {
    shops,
    items,
    sales,
    activeShopId,
    activeRole,
    partnerWhatsApp,
    hotspotServerUrl,
    pairingCode,
    syncSchedule,
    lastSyncAt,
    salesPendingChanges,
    adminApprovalInbox,
    adminOutgoingDecisions,
    lastReconciliationNotices,
    syncHistory,
    setPartnerWhatsApp,
    setHotspotServerUrl,
    setPairingCode,
    clearUnreadAdminNotifications,
    dismissReconciliationNotices,
    reviewPendingChange,
    buildSyncPacket,
    applySyncPacket,
  } = useStore();

  const { tPlain } = useI18n();
  const isAdmin = activeRole === "admin";

  const [activeTab, setActiveTab] = useState<SyncChannelTab>("hotspot");
  const [showItemBreakdown, setShowItemBreakdown] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [noteByChangeId, setNoteByChangeId] = useState<Record<string, string>>({});

  // Hotspot state
  const [detectedUrls, setDetectedUrls] = useState<string[]>([]);
  const [hotspotBusy, setHotspotBusy] = useState<"push" | "pull" | null>(null);

  // WhatsApp & JSON state
  const jsonFileRef = useRef<HTMLInputElement | null>(null);
  const [whatsAppShareUrl, setWhatsAppShareUrl] = useState<string | null>(null);

  // QR state
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [generatedSyncCode, setGeneratedSyncCode] = useState<string>("");
  const [qrTooLarge, setQrTooLarge] = useState(false);
  const [pasteSyncCode, setPasteSyncCode] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const qrImageInputRef = useRef<HTMLInputElement | null>(null);

  // Status banner
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error" | "info";
    en: string;
    am: string;
  } | null>(null);

  useEffect(() => {
    if (isAdmin) {
      clearUnreadAdminNotifications();
    }
  }, [isAdmin, clearUnreadAdminNotifications]);

  useEffect(() => {
    // Detect local Hotspot LAN URLs from Express server if running locally
    let cancelled = false;
    fetch("/api/sync/info")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.suggestedUrls)) return;
        setDetectedUrls(data.suggestedUrls);
        if (!hotspotServerUrl && data.suggestedUrls.length > 0) {
          setHotspotServerUrl(data.suggestedUrls[0]);
        }
      })
      .catch(() => {
        // Offline standalone Capacitor APK without local server — gracefully ignore
      });
    return () => {
      cancelled = true;
    };
  }, [hotspotServerUrl, setHotspotServerUrl]);

  const activeShop = shops.find((s) => s.id === activeShopId) ?? shops[0] ?? null;

  const betweenSyncSummary = useMemo(
    () => computeBetweenSyncSummary(sales, items, lastSyncAt, null),
    [sales, items, lastSyncAt]
  );

  const scheduleInfo = useMemo(
    () => computeNextSyncDue(syncSchedule, lastSyncAt, Date.now()),
    [syncSchedule, lastSyncAt]
  );

  const countUnitsSoldSince = (itemId: string, sinceTs: number) =>
    sales
      .filter((s) => s.date >= sinceTs)
      .reduce((sum, sale) => {
        const qty = sale.items
          .filter((li) => li.itemId === itemId)
          .reduce((q, li) => q + li.quantity, 0);
        return sum + qty;
      }, 0);

  const formatApplyMessage = (
    res: ReturnType<typeof applySyncPacket>,
    direction: "sales_to_admin" | "admin_to_sales"
  ) => {
    if (direction === "sales_to_admin") {
      return {
        type: "success" as const,
        en: `Synced from Sales: ${res.newSalesCount} new sale(s) (${formatETB(
          res.newRevenue
        )}) and ${res.newPendingChangesCount} pending change(s) added to Approval Inbox.`,
        am: `ከሻጭ ተመሳስሏል፡ ${res.newSalesCount} አዲስ ሽያጭ (${formatETB(
          res.newRevenue
        )}) እና ${res.newPendingChangesCount} ማረጋገጫ የሚጠብቁ ለውጦች ገብተዋል።`,
      };
    }
    if (res.reconciliationNotices.length > 0) {
      const latest = useStore.getState();
      notifyApprovalDecisionsOnSales({
        notices: res.reconciliationNotices,
        prefs: latest.notificationPrefs,
        languageMode: latest.languageMode,
        singleLanguage: latest.singleLanguage,
      });
    }
    return {
      type: "success" as const,
      en: `Synced from Admin: Catalog & sync schedule updated, ${res.appliedDecisionsCount} approval decision(s) applied.`,
      am: `ከባለቤት ተመሳስሏል፡ ክምችት እና የማመሳሰል ፕሮግራም ተዘምኗል፣ ${res.appliedDecisionsCount} የማረጋገጫ ውሳኔ(ዎች) ተተግብረዋል።`,
    };
  };

  // --- Channel 1: Hotspot LAN Push / Pull ---
  const resolveTargetHotspotOrigin = (): string | null => {
    if (hotspotServerUrl.trim()) {
      return validateHotspotUrl(hotspotServerUrl);
    }
    if (typeof window !== "undefined" && /^https?:$/i.test(window.location.protocol)) {
      return window.location.origin;
    }
    return null;
  };

  const handleHotspotPush = async () => {
    const origin = resolveTargetHotspotOrigin();
    const code = pairingCode.trim().toUpperCase();
    if (!origin) {
      setStatusMessage({
        type: "error",
        en: "Enter a valid Hotspot Host URL (e.g. http://192.168.43.1:3000).",
        am: "ትክክለኛ የሆትስፖት አድራሻ ያስገቡ (ለምሳሌ http://192.168.43.1:3000)።",
      });
      return;
    }
    if (code.length < 4) {
      setStatusMessage({
        type: "error",
        en: "Pairing code must be at least 4 letters or numbers.",
        am: "የማገናኛ ኮድ ቢያንስ 4 ፊደላት ወይም ቁጥሮች መሆን አለበት።",
      });
      return;
    }

    setHotspotBusy("push");
    setStatusMessage(null);
    try {
      const packet = buildSyncPacket({ compact: false });
      const res = await fetch(`${origin}/api/sync/push`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode: code, packet }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Hotspot push failed");
      }
      setStatusMessage({
        type: "success",
        en: `Sync package sent to Hotspot room ${code}. Now tap "Receive Sync" on the other device.`,
        am: `የማመሳሰያ ፋይል ወደ ሆትስፖት ኮድ ${code} ተልኳል። አሁን በሌላኛው መሳሪያ ላይ "ተቀበል" ይጫኑ።`,
      });
    } catch {
      setStatusMessage({
        type: "error",
        en: "Could not reach Hotspot host. Verify both phones share the same Hotspot Wi-Fi, or use WhatsApp JSON / Offline QR.",
        am: "ከሆትስፖት ጋር መገናኘት አልተቻለም። ሁለቱም ስልኮች በአንድ ሆትስፖት መሆናቸውን ያረጋግጡ ወይም ዋትስአፕ JSON / QR ይጠቀሙ።",
      });
    } finally {
      setHotspotBusy(null);
    }
  };

  const handleHotspotPull = async () => {
    const origin = resolveTargetHotspotOrigin();
    const code = pairingCode.trim().toUpperCase();
    if (!origin) {
      setStatusMessage({
        type: "error",
        en: "Enter a valid Hotspot Host URL first.",
        am: "እባክዎ መጀመሪያ ትክክለኛ የሆትስፖት አድራሻ ያስገቡ።",
      });
      return;
    }
    if (code.length < 4) {
      setStatusMessage({
        type: "error",
        en: "Enter the matching Pairing Code from the sending phone.",
        am: "ከላኪው ስልክ ጋር የሚመሳሰል የማገናኛ ኮድ ያስገቡ።",
      });
      return;
    }

    const expectedDirection = isAdmin ? "sales_to_admin" : "admin_to_sales";
    setHotspotBusy("pull");
    setStatusMessage(null);
    try {
      const res = await fetch(
        `${origin}/api/sync/pull?roomCode=${encodeURIComponent(code)}&direction=${encodeURIComponent(expectedDirection)}`
      );
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Pull failed");
      }
      if (!data.packet) {
        setStatusMessage({
          type: "info",
          en: `No ${isAdmin ? "Sales" : "Admin"} sync package waiting in room ${code} yet. Send from the other phone first.`,
          am: `በኮድ ${code} ውስጥ ከ${isAdmin ? "ሻጭ" : "ባለቤት"} የተላከ ፋይል ገና የለም። መጀመሪያ ከሌላኛው ስልክ ይላኩ።`,
        });
        return;
      }

      const validated = validateSyncPacket(data.packet);
      if ("errorEn" in validated) {
        setStatusMessage({
          type: "error",
          en: validated.errorEn,
          am: validated.errorAm,
        });
        return;
      }
      const applyRes = applySyncPacket(validated.packet, "hotspot");
      setStatusMessage(formatApplyMessage(applyRes, validated.packet.direction));
    } catch {
      setStatusMessage({
        type: "error",
        en: "Could not pull from Hotspot host. Check Hotspot URL or use WhatsApp JSON / Offline QR.",
        am: "ከሆትስፖት መቀበል አልተቻለም። አድራሻውን ያረጋግጡ ወይም ዋትስአፕ JSON / QR ይጠቀሙ።",
      });
    } finally {
      setHotspotBusy(null);
    }
  };

  // --- Channel 2: WhatsApp JSON Export & Import ---
  const handleExportWhatsAppJson = async () => {
    try {
      const packet = buildSyncPacket({ compact: false });
      const fileName = `bruktawit-sync-${packet.direction}-${format(
        new Date(),
        "yyyy-MM-dd-HHmm"
      )}.json`;
      const jsonString = JSON.stringify(packet, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });

      const message = formatWhatsAppSyncMessage(packet, activeShop?.name ?? "");
      const waUrl = buildSafeWhatsAppUrl(partnerWhatsApp, message);
      setWhatsAppShareUrl(waUrl);

      // Try native Web Share with file on mobile devices first
      let sharedNatively = false;
      try {
        const file = new File([blob], fileName, { type: "application/json" });
        if (
          typeof navigator !== "undefined" &&
          typeof navigator.share === "function" &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [file] })
        ) {
          await navigator.share({
            title: "Bruktawit Boutique Sync",
            text: message,
            files: [file],
          });
          sharedNatively = true;
        }
      } catch {
        // User cancelled or Web Share unsupported; proceed with clean download + wa.me link
      }

      if (!sharedNatively) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      setStatusMessage({
        type: "success",
        en: sharedNatively
          ? "Sync JSON shared. Use the WhatsApp link below if you also want to message the partner account directly."
          : `Sync JSON downloaded (${fileName}). Tap "Open WhatsApp Chat" below and attach the downloaded file.`,
        am: sharedNatively
          ? "የማመሳሰያ JSON ተጋርቷል። በቀጥታ መልእክት ለመላክ ከታች ያለውን የዋትስአፕ ቁልፍ ይጠቀሙ።"
          : `የማመሳሰያ JSON ፋይል ወርዷል (${fileName})። ከታች "ዋትስአፕ ክፈት" በመጫን ፋይሉን አያይዘው ይላኩ።`,
      });
    } catch {
      setStatusMessage({
        type: "error",
        en: "Failed to prepare sync JSON file. Please try again.",
        am: "የማመሳሰያ JSON ፋይል ማዘጋጀት አልተቻለም። እባክዎ እንደገና ይሞክሩ።",
      });
    }
  };

  const handleImportSyncJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const validated = validateSyncPacket(parsed);
        if ("errorEn" in validated) {
          setStatusMessage({
            type: "error",
            en: validated.errorEn,
            am: validated.errorAm,
          });
          return;
        }

        if (isAdmin && validated.packet.direction !== "sales_to_admin") {
          setStatusMessage({
            type: "error",
            en: "This JSON is an Admin → Sales package. Switch to Sales Mode or import a Sales → Admin file here.",
            am: "ይህ ፋይል ከባለቤት → ሻጭ የተላከ ነው። እባክዎ ከሻጭ → ባለቤት የተላከ ፋይል ያስገቡ።",
          });
          return;
        }
        if (!isAdmin && validated.packet.direction !== "admin_to_sales") {
          setStatusMessage({
            type: "error",
            en: "This JSON is a Sales → Admin package. Import an Admin → Sales file on the Sales device.",
            am: "ይህ ፋይል ከሻጭ → ባለቤት የተላከ ነው። በሻጭ መሳሪያ ላይ ከባለቤት → ሻጭ የተላከ ፋይል ያስገቡ።",
          });
          return;
        }

        const applyRes = applySyncPacket(validated.packet, "whatsapp_json");
        setStatusMessage(formatApplyMessage(applyRes, validated.packet.direction));
      } catch {
        setStatusMessage({
          type: "error",
          en: "Could not read JSON sync file. Make sure you selected the exact .json file shared via WhatsApp.",
          am: "የJSON ፋይሉን ማንበብ አልተቻለም። በዋትስአፕ የተላከውን ትክክለኛ .json ፋይል መምረጥዎን ያረጋግጡ።",
        });
      }
    };
    reader.readAsText(file);
  };

  // --- Channel 3: Offline QR / Sync Code ---
  const handleGenerateQr = async () => {
    setStatusMessage(null);
    const packet = buildSyncPacket({ compact: true });
    const code = encodeSyncCode(packet);
    setGeneratedSyncCode(code);

    if (code.length > 2600) {
      setQrTooLarge(true);
      setQrDataUrl(null);
      setStatusMessage({
        type: "info",
        en: "Sync data is too large for a single QR image. Copy the Sync Code below or use WhatsApp JSON / Hotspot LAN.",
        am: "መረጃው ለአንድ QR ምስል ትልቅ ነው። ከታች ያለውን ኮድ ይቅዱ ወይም ዋትስአፕ JSON / ሆትስፖት ይጠቀሙ።",
      });
      return;
    }

    try {
      setQrTooLarge(false);
      const dataUrl = await QRCode.toDataURL(code, {
        width: 280,
        margin: 2,
        errorCorrectionLevel: "L",
        color: { dark: "#4a443f", light: "#ffffff" },
      });
      setQrDataUrl(dataUrl);
    } catch {
      setQrTooLarge(true);
      setQrDataUrl(null);
    }
  };

  const handleCopySyncCode = async () => {
    if (!generatedSyncCode) return;
    try {
      await navigator.clipboard.writeText(generatedSyncCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard fallback not critical
    }
  };

  const applyDecodedQrOrCode = (rawText: string) => {
    const decoded = decodeSyncCode(rawText);
    if ("errorEn" in decoded) {
      setStatusMessage({
        type: "error",
        en: decoded.errorEn,
        am: decoded.errorAm,
      });
      return;
    }
    if (isAdmin && decoded.packet.direction !== "sales_to_admin") {
      setStatusMessage({
        type: "error",
        en: "This code is an Admin → Sales packet. Scan or paste a Sales → Admin code on Admin.",
        am: "ይህ ኮድ ከባለቤት → ሻጭ ነው። በባለቤት መሳሪያ ላይ ከሻጭ → ባለቤት የተላከ ኮድ ያስገቡ።",
      });
      return;
    }
    if (!isAdmin && decoded.packet.direction !== "admin_to_sales") {
      setStatusMessage({
        type: "error",
        en: "This code is a Sales → Admin packet. Scan or paste an Admin → Sales code on Sales.",
        am: "ይህ ኮድ ከሻጭ → ባለቤት ነው። በሻጭ መሳሪያ ላይ ከባለቤት → ሻጭ የተላከ ኮድ ያስገቡ።",
      });
      return;
    }

    const res = applySyncPacket(decoded.packet, "qr_code");
    setPasteSyncCode("");
    setStatusMessage(formatApplyMessage(res, decoded.packet.direction));
  };

  const handleScanQrImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("No canvas");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qrResult = jsQR(imageData.data, imageData.width, imageData.height);
        if (!qrResult || !qrResult.data) {
          setStatusMessage({
            type: "error",
            en: "No QR code detected in that photo. Hold steady with good light or paste the Sync Code.",
            am: "በፎቶው ውስጥ QR ኮድ አልተገኘም። በጥሩ ብርሃን እንደገና ያንሱ ወይም ኮዱን ይለጥፉ።",
          });
          return;
        }
        applyDecodedQrOrCode(qrResult.data);
      } catch {
        setStatusMessage({
          type: "error",
          en: "Could not read QR photo. Try pasting the Sync Code directly.",
          am: "የQR ፎቶውን ማንበብ አልተቻለም። ኮዱን በቀጥታ ይለጥፉ።",
        });
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
    };
    img.src = objUrl;
  };

  const sanitizedDigits = sanitizeWhatsAppDigits(partnerWhatsApp);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5 sm:space-y-6 pb-10">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#8b8c7a]">
              <BilingualText
                k="syncCenterTitle"
                secondaryClassName="text-sm font-sans"
              />
            </h2>
            <InfoTooltip
              titleEn="How Two-Device Sync Works"
              titleAm="የሁለት መሳሪያ ማመሳሰል እንዴት ይሰራል?"
              bodyEn="Sales sends daily transactions and pending stock edits to Admin. Admin reviews them, approves or rejects, and sends the updated catalog, decisions, and sync schedule back to Sales."
              bodyAm="ሻጭ የዕለት ሽያጮችን እና የክምችት ለውጦችን ወደ ባለቤት ይልካል። ባለቤቱ አጽድቆ ወይም ውድቅ አድርጎ የተስተካከለውን ክምችት እና የማመሳሰል ሰዓት መልሶ ይልካል።"
              align="left"
            />
          </div>
          <BilingualText
            k="syncCenterSubtitle"
            primaryClassName="text-xs sm:text-sm text-[#8b8c7a] opacity-80 mt-1"
            secondaryClassName="text-[11px] text-[#8b8c7a] opacity-55"
          />
        </div>

        {/* Compact Status Pill */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className={cn(
              "px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2",
              isAdmin
                ? "bg-[#8b8c7a] text-white border-[#8b8c7a]"
                : "bg-[#f5f2ed] text-[#4a443f] border-[#e5e1da]"
            )}
          >
            <BilingualText
              k={isAdmin ? "adminMode" : "salesMode"}
              primaryClassName="text-xs font-bold"
              secondaryClassName={cn(
                "text-[10px]",
                isAdmin ? "text-white/80 opacity-100" : "opacity-65"
              )}
            />
          </div>
          <Link
            to="/settings?section=sync"
            className="min-h-[42px] px-3 py-1.5 rounded-2xl bg-white border border-[#e5e1da] hover:bg-[#fcfaf7] text-xs font-bold text-[#8b8c7a] inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#c48d70]" />
            <BilingualText
              k="syncScheduleTitle"
              primaryClassName="text-[11px] font-bold"
              secondaryClassName="text-[9px] opacity-60 mt-0"
            />
          </Link>
        </div>
      </div>

      {/* Sync Timestamps & Reminder Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl border border-[#ede9e1] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Clock className="w-4 h-4 text-[#8b8c7a] shrink-0" />
            <BilingualText
              k="lastSyncedLabel"
              primaryClassName="text-xs font-bold text-[#4a443f]"
              secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60"
            />
          </div>
          <span className="text-xs font-bold text-[#8b8c7a] tabular-nums text-right">
            {lastSyncAt
              ? format(lastSyncAt, "MMM dd, h:mm a")
              : tPlain("neverSynced")}
          </span>
        </div>

        <div
          className={cn(
            "rounded-2xl border px-4 py-3 flex items-center justify-between gap-3",
            scheduleInfo.isDue
              ? "bg-amber-50/70 border-amber-200"
              : "bg-white border-[#ede9e1]"
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Bell
              className={cn(
                "w-4 h-4 shrink-0",
                scheduleInfo.isDue ? "text-amber-700" : "text-[#c48d70]"
              )}
            />
            <BilingualText
              k="nextSyncDueLabel"
              primaryClassName="text-xs font-bold text-[#4a443f]"
              secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60"
            />
          </div>
          <span
            className={cn(
              "text-xs font-bold tabular-nums text-right",
              scheduleInfo.isDue ? "text-amber-800" : "text-[#4a443f]"
            )}
          >
            {!syncSchedule.enabled
              ? "Off"
              : scheduleInfo.isDue
              ? "Due Now"
              : scheduleInfo.nextDueAt
              ? format(scheduleInfo.nextDueAt, "MMM dd, h:mm a")
              : "—"}
          </span>
        </div>
      </div>

      {/* Inline Status Feedback */}
      {statusMessage && (
        <div
          className={cn(
            "p-4 rounded-2xl border text-xs sm:text-sm font-medium flex items-start justify-between gap-3",
            statusMessage.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : statusMessage.type === "error"
              ? "bg-red-50 border-red-200 text-red-700"
              : "bg-amber-50 border-amber-200 text-amber-800"
          )}
        >
          <div className="flex items-start gap-2.5">
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <BilingualText en={statusMessage.en} am={statusMessage.am} />
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Dismiss message"
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/5 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sales Reconciliation Results Banner (after Admin approvals/rejections arrive) */}
      {!isAdmin && lastReconciliationNotices.length > 0 && (
        <section className="bg-white rounded-3xl border border-[#c48d70]/50 overflow-hidden">
          <div className="px-5 py-4 bg-[#fcfaf7] border-b border-[#ede9e1] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#c48d70] shrink-0" />
              <h3 className="font-serif text-base font-bold text-[#4a443f]">
                <BilingualText
                  k="reconciliationTitle"
                  secondaryClassName="text-xs font-sans"
                />
              </h3>
            </div>
            <button
              type="button"
              onClick={dismissReconciliationNotices}
              className="min-h-[36px] px-3 rounded-full bg-[#f5f2ed] text-xs font-bold text-[#8b8c7a] hover:bg-[#e5e1da]"
            >
              <BilingualText k="close" primaryClassName="text-xs" secondaryClassName="text-[9px]" />
            </button>
          </div>
          <div className="p-4 space-y-2.5">
            {lastReconciliationNotices.map((notice) => (
              <div
                key={notice.id}
                className={cn(
                  "p-3.5 rounded-2xl border text-xs",
                  notice.status === "approved"
                    ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                    : "bg-red-50/70 border-red-200 text-red-900"
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold">
                    {notice.itemNumber} · {notice.itemName}
                  </span>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                      notice.status === "approved"
                        ? "bg-emerald-200/70 text-emerald-900"
                        : "bg-red-200/70 text-red-900"
                    )}
                  >
                    {notice.status}
                  </span>
                </div>
                <BilingualText en={notice.detailEn} am={notice.detailAm} />
                {notice.adminNote && (
                  <p className="mt-1.5 italic opacity-80">
                    Admin note: “{notice.adminNote}”
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Between-Sync Sales Summary Card */}
      <section className="bg-white rounded-3xl border border-[#ede9e1] overflow-hidden">
        <div className="px-5 py-4 bg-[#fcfaf7] border-b border-[#ede9e1] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#4a443f]">
              <BilingualText
                k="betweenSyncSummary"
                secondaryClassName="text-xs font-sans"
              />
            </h3>
            <p className="text-[11px] text-[#8b8c7a] mt-0.5 tabular-nums">
              {betweenSyncSummary.fromTimestamp
                ? `${format(betweenSyncSummary.fromTimestamp, "MMM dd, h:mm a")} → Now`
                : "All recorded sales before first sync"}
            </p>
          </div>
          {betweenSyncSummary.itemBreakdown.length > 0 && (
            <button
              type="button"
              onClick={() => setShowItemBreakdown((v) => !v)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#e5e1da] text-xs font-bold text-[#8b8c7a] hover:bg-[#f5f2ed] inline-flex items-center gap-1.5 shrink-0"
            >
              <span>{betweenSyncSummary.itemBreakdown.length} items</span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 transition-transform",
                  showItemBreakdown && "rotate-180"
                )}
              />
            </button>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div
            className={cn(
              "grid gap-3",
              isAdmin ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"
            )}
          >
            <div className="bg-[#fcfaf7] border border-[#ede9e1] rounded-2xl p-3">
              <BilingualText
                k="transactions"
                primaryClassName="text-[10px] font-bold uppercase tracking-wider text-[#8b8c7a]"
                secondaryClassName="text-[9px] text-[#8b8c7a] opacity-60 normal-case"
              />
              <p className="font-serif text-xl font-bold text-[#4a443f] mt-1 tabular-nums">
                {betweenSyncSummary.transactionCount}
              </p>
            </div>

            <div className="bg-[#fcfaf7] border border-[#ede9e1] rounded-2xl p-3">
              <BilingualText
                k="unitsSold"
                primaryClassName="text-[10px] font-bold uppercase tracking-wider text-[#8b8c7a]"
                secondaryClassName="text-[9px] text-[#8b8c7a] opacity-60 normal-case"
              />
              <p className="font-serif text-xl font-bold text-[#4a443f] mt-1 tabular-nums">
                {betweenSyncSummary.totalUnitsSold}
              </p>
            </div>

            <div className="bg-[#fcfaf7] border border-[#ede9e1] rounded-2xl p-3">
              <BilingualText
                k="revenue"
                primaryClassName="text-[10px] font-bold uppercase tracking-wider text-[#c48d70]"
                secondaryClassName="text-[9px] text-[#8b8c7a] opacity-60 normal-case"
              />
              <p className="font-serif text-base sm:text-lg font-bold text-[#c48d70] mt-1 tabular-nums truncate">
                {formatETB(betweenSyncSummary.totalRevenue)}
              </p>
            </div>

            {isAdmin && (
              <div className="bg-[#fcfaf7] border border-[#ede9e1] rounded-2xl p-3">
                <BilingualText
                  k="profit"
                  primaryClassName="text-[10px] font-bold uppercase tracking-wider text-[#8b8c7a]"
                  secondaryClassName="text-[9px] text-[#8b8c7a] opacity-60 normal-case"
                />
                <p
                  className={cn(
                    "font-serif text-base sm:text-lg font-bold mt-1 tabular-nums truncate",
                    betweenSyncSummary.totalProfit < 0
                      ? "text-red-600"
                      : "text-[#4a443f]"
                  )}
                >
                  {formatETB(betweenSyncSummary.totalProfit)}
                </p>
              </div>
            )}
          </div>

          {betweenSyncSummary.belowBaseCount > 0 && (
            <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <BilingualText
                en={`${betweenSyncSummary.belowBaseCount} unit(s) sold below base price since last sync.`}
                am={`ከመጨረሻው ማመሳሰል ወዲህ ${betweenSyncSummary.belowBaseCount} ፍሬ(ዎች) ከዝቅተኛ ዋጋ በታች ተሽጠዋል።`}
              />
            </div>
          )}

          {betweenSyncSummary.transactionCount === 0 && (
            <div className="text-center py-2 text-xs text-[#8b8c7a] italic">
              <BilingualText k="noSalesSinceSync" align="center" />
            </div>
          )}

          {showItemBreakdown && betweenSyncSummary.itemBreakdown.length > 0 && (
            <div className="border-t border-[#ede9e1] pt-3 space-y-2 max-h-60 overflow-y-auto pr-1">
              {betweenSyncSummary.itemBreakdown.map((row) => (
                <div
                  key={row.itemId}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#fcfaf7] border border-[#ede9e1] text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#4a443f] truncate">
                      {row.name}
                    </p>
                    <p className="text-[10px] text-[#8b8c7a] tabular-nums">
                      {row.itemNumber} · {row.quantity} {tPlain("sold")}
                      {row.belowBaseUnits > 0
                        ? ` · ${row.belowBaseUnits} below base`
                        : ""}
                    </p>
                  </div>
                  <span className="font-bold text-[#c48d70] tabular-nums shrink-0">
                    {formatETB(row.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Approval Inbox (Admin) OR Queued Edits (Sales) */}
      <section className="bg-white rounded-3xl border border-[#ede9e1] overflow-hidden">
        <div className="px-5 py-4 bg-[#fcfaf7] border-b border-[#ede9e1] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#c48d70] shrink-0" />
            <div>
              <h3 className="font-serif text-lg font-bold text-[#4a443f]">
                <BilingualText
                  k={isAdmin ? "approvalInboxTitle" : "salesQueuedChangesTitle"}
                  secondaryClassName="text-xs font-sans"
                />
              </h3>
            </div>
            <InfoTooltip
              titleEn="Stock Edit Approval & Rollback"
              titleAm="የክምችት ለውጥ ማረጋገጫ እና መመለሻ"
              bodyEn="Sales continues transacting on unapproved stock until Admin reviews it. If Admin rejects a stock edit, Sales automatically reverts to Admin stock minus any units sold since the edit."
              bodyAm="ሻጭ ባለቤቱ እስኪያረጋግጥ ድረስ በአዲሱ ክምችት ሽያጭ ይቀጥላል። ባለቤቱ ውድቅ ካደረገው፣ ከባለቤቱ ክምችት የተሸጡት ፍሬዎች ተቀንሰው በራሱ ይስተካከላል።"
            />
          </div>

          {isAdmin && adminOutgoingDecisions.length > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[#f5f2ed] border border-[#e5e1da] text-[11px] font-bold text-[#8b8c7a] tabular-nums shrink-0">
              {adminOutgoingDecisions.length} ready to send
            </span>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          {isAdmin ? (
            adminApprovalInbox.length > 0 ? (
              adminApprovalInbox.map((req) => {
                const unitsSoldSince = countUnitsSoldSince(
                  req.itemId,
                  req.createdAt
                );
                return (
                  <div
                    key={req.id}
                    className="p-4 rounded-2xl bg-[#fcfaf7] border border-amber-200/80 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                            {req.changeType.replace("_", " ")}
                          </span>
                          <span className="text-xs font-bold text-[#8b8c7a] tabular-nums">
                            {req.itemNumber}
                          </span>
                        </div>
                        <p className="font-serif font-bold text-base text-[#4a443f] mt-1">
                          {req.itemName}
                        </p>
                      </div>
                      <span className="text-[11px] text-[#8b8c7a] tabular-nums shrink-0">
                        {format(req.createdAt, "MMM dd, h:mm a")}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-[#ede9e1]">
                      <BilingualText
                        en={req.summaryEn}
                        am={req.summaryAm}
                        primaryClassName="text-xs font-semibold text-[#4a443f]"
                        secondaryClassName="text-[11px] text-[#8b8c7a] opacity-70"
                      />
                      {unitsSoldSince > 0 && (
                        <p className="text-[11px] font-semibold text-[#c48d70] mt-1.5 tabular-nums">
                          {unitsSoldSince} unit(s) sold since this edit (auto-deducted on approval or rejection)
                        </p>
                      )}
                    </div>

                    <input
                      type="text"
                      value={noteByChangeId[req.id] || ""}
                      onChange={(e) =>
                        setNoteByChangeId((prev) => ({
                          ...prev,
                          [req.id]: e.target.value,
                        }))
                      }
                      placeholder={tPlain("optionalNotePlaceholder")}
                      className="w-full px-3.5 py-2.5 bg-white border border-[#e5e1da] rounded-xl text-xs text-[#4a443f] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                    />

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          reviewPendingChange(
                            req.id,
                            "rejected",
                            noteByChangeId[req.id]
                          )
                        }
                        className="min-h-[46px] px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <X className="w-4 h-4 shrink-0" />
                        <BilingualText k="rejectBtn" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          reviewPendingChange(
                            req.id,
                            "approved",
                            noteByChangeId[req.id]
                          )
                        }
                        className="min-h-[46px] px-4 py-2 rounded-xl bg-[#8b8c7a] hover:bg-[#7a7b6a] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Check className="w-4 h-4 shrink-0" />
                        <BilingualText
                          k="approveBtn"
                          secondaryClassName="text-white/80 opacity-100"
                        />
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-5 text-xs text-[#8b8c7a] italic">
                <BilingualText k="noPendingApprovals" align="center" />
              </div>
            )
          ) : salesPendingChanges.length > 0 ? (
            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-[#fcfaf7] border border-[#e5e1da] text-xs text-[#8b8c7a]">
                <BilingualText k="salesEditNotice" />
              </div>
              {salesPendingChanges.map((req) => (
                <div
                  key={req.id}
                  className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/80 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                        {tPlain("pendingApproval")}
                      </span>
                      <span className="text-xs font-bold text-[#8b8c7a] tabular-nums">
                        {req.itemNumber}
                      </span>
                    </div>
                    <p className="font-bold text-sm text-[#4a443f]">
                      {req.itemName}
                    </p>
                    <BilingualText
                      en={req.summaryEn}
                      am={req.summaryAm}
                      primaryClassName="text-xs text-[#4a443f]/85 mt-0.5"
                      secondaryClassName="text-[11px] text-[#8b8c7a] opacity-70"
                    />
                  </div>
                  <span className="text-[10px] text-[#8b8c7a] tabular-nums shrink-0">
                    {format(req.createdAt, "h:mm a")}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-5 text-xs text-[#8b8c7a] italic">
              <BilingualText k="noPendingApprovals" align="center" />
            </div>
          )}
        </div>
      </section>

      {/* Multi-Channel Transfer Hub */}
      <section className="bg-white rounded-3xl border border-[#ede9e1] overflow-hidden">
        <div className="p-3 sm:p-4 bg-[#fcfaf7] border-b border-[#ede9e1]">
          <div className="grid grid-cols-3 gap-1.5 bg-[#f5f2ed] p-1 rounded-2xl border border-[#e5e1da]">
            {(
              [
                { id: "hotspot", key: "channelHotspot", icon: Wifi },
                { id: "whatsapp", key: "channelWhatsApp", icon: MessageCircle },
                { id: "qr", key: "channelQr", icon: QrCode },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "min-h-[48px] px-2 py-1.5 rounded-xl transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 text-center",
                    active
                      ? "bg-white text-[#4a443f] shadow-sm font-bold"
                      : "text-[#8b8c7a] hover:text-[#4a443f]"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-4 h-4 shrink-0",
                      active ? "text-[#c48d70]" : "opacity-70"
                    )}
                  />
                  <BilingualText
                    k={tab.key}
                    align="center"
                    primaryClassName="text-[11px] sm:text-xs font-bold leading-tight"
                    secondaryClassName="text-[9px] opacity-65 mt-0"
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {/* TAB 1: Hotspot LAN Sync */}
          {activeTab === "hotspot" && (
            <div className="space-y-4">
              {detectedUrls.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-[#fcfaf7] border border-[#e5e1da] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <BilingualText
                      en="This Device Hotspot URL(s)"
                      am="የዚህ መሳሪያ የሆትስፖት አድራሻ"
                      primaryClassName="text-[11px] font-bold uppercase tracking-wider text-[#8b8c7a]"
                      secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60 normal-case"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {detectedUrls.map((url) => (
                        <button
                          key={url}
                          type="button"
                          onClick={() => setHotspotServerUrl(url)}
                          className="text-xs font-mono font-bold text-[#c48d70] bg-white border border-[#e5e1da] px-2.5 py-1 rounded-lg hover:border-[#c48d70]"
                        >
                          {url}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="flex items-center justify-between mb-1.5">
                    <BilingualText
                      k="hotspotUrlLabel"
                      primaryClassName="text-xs font-bold text-[#c48d70] uppercase tracking-wider"
                      secondaryClassName="text-[10px] text-[#8b8c7a] normal-case"
                    />
                    <InfoTooltip
                      titleEn="Hotspot Host URL"
                      titleAm="የሆትስፖት አድራሻ"
                      bodyEn="Turn on mobile Hotspot on one device and connect the second phone to it. Enter the host phone's address (e.g. http://192.168.43.1:3000) and match the Pairing Code."
                      bodyAm="በአንዱ ስልክ ሆትስፖት ያብሩና ሁለተኛውን ያገናኙ። የዋናውን ስልክ አድራሻ (ለምሳሌ http://192.168.43.1:3000) እና ተመሳሳይ የማገናኛ ኮድ ያስገቡ።"
                    />
                  </label>
                  <input
                    type="url"
                    value={hotspotServerUrl}
                    onChange={(e) => setHotspotServerUrl(e.target.value)}
                    placeholder="http://192.168.43.1:3000"
                    className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm font-mono text-[#4a443f] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                  />
                </div>

                <div>
                  <label className="block mb-1.5">
                    <BilingualText
                      k="pairingCodeLabel"
                      primaryClassName="text-xs font-bold text-[#c48d70] uppercase tracking-wider"
                      secondaryClassName="text-[10px] text-[#8b8c7a] normal-case"
                    />
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={pairingCode}
                      onChange={(e) => setPairingCode(e.target.value)}
                      maxLength={12}
                      placeholder="A1B2C3"
                      className="w-full px-3.5 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm font-mono font-bold uppercase tracking-widest text-[#4a443f] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                    />
                    <button
                      type="button"
                      onClick={() => setPairingCode(generatePairingCode())}
                      title="Generate new pairing code"
                      aria-label="Generate new pairing code"
                      className="min-w-[44px] min-h-[44px] rounded-xl bg-[#f5f2ed] hover:bg-[#e5e1da] text-[#8b8c7a] flex items-center justify-center shrink-0"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={hotspotBusy !== null}
                  onClick={handleHotspotPush}
                  className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#8b8c7a] hover:bg-[#7a7b6a] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <BilingualText
                    k="pushSyncBtn"
                    secondaryClassName="text-white/80 opacity-100"
                  />
                </button>

                <button
                  type="button"
                  disabled={hotspotBusy !== null}
                  onClick={handleHotspotPull}
                  className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#f5f2ed] hover:bg-[#e5e1da] disabled:opacity-60 border border-[#e5e1da] text-[#4a443f] text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <Download className="w-4 h-4 text-[#c48d70] shrink-0" />
                  <BilingualText k="pullSyncBtn" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: WhatsApp JSON Sharing */}
          {activeTab === "whatsapp" && (
            <div className="space-y-4">
              <div>
                <label className="flex items-center justify-between mb-1.5">
                  <BilingualText
                    k="whatsappAccountLabel"
                    primaryClassName="text-xs font-bold text-[#c48d70] uppercase tracking-wider"
                    secondaryClassName="text-[10px] text-[#8b8c7a] normal-case"
                  />
                  <InfoTooltip
                    titleEn="WhatsApp JSON Sharing"
                    titleAm="በዋትስአፕ JSON ማጋራት"
                    bodyEn="Enter the partner phone's WhatsApp number with country code (e.g. +251 911 234 567). Exporting downloads the sync .json file and prepares a pre-filled WhatsApp message to send it."
                    bodyAm="የአጋርዎን የዋትስአፕ ቁጥር ከሀገር ኮድ ጋር ያስገቡ (ለምሳሌ +251 911 234 567)። ሲያወርዱ .json ፋይሉ ይቀመጣል እና በዋትስአፕ ለመላክ ዝግጁ ይሆናል።"
                  />
                </label>
                <input
                  type="tel"
                  value={partnerWhatsApp}
                  onChange={(e) => setPartnerWhatsApp(e.target.value)}
                  placeholder={tPlain("whatsappPlaceholder")}
                  className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm text-[#4a443f] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] tabular-nums"
                />
                {partnerWhatsApp.trim() && sanitizedDigits.length < 7 && (
                  <p className="text-[11px] text-amber-700 mt-1">
                    Include full phone number with country code (e.g. +251911234567).
                  </p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleExportWhatsAppJson}
                  className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#8b8c7a] hover:bg-[#7a7b6a] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <BilingualText
                    k="shareViaWhatsAppBtn"
                    secondaryClassName="text-white/80 opacity-100"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => jsonFileRef.current?.click()}
                  className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#f5f2ed] hover:bg-[#e5e1da] border border-[#e5e1da] text-[#4a443f] text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <Upload className="w-4 h-4 text-[#c48d70] shrink-0" />
                  <BilingualText k="importSyncJsonBtn" />
                </button>
                <input
                  ref={jsonFileRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={handleImportSyncJsonFile}
                />
              </div>

              {whatsAppShareUrl && (
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <BilingualText
                    en={
                      sanitizedDigits.length >= 7
                        ? `Ready to message +${sanitizedDigits} on WhatsApp (attach downloaded .json file).`
                        : "Ready to open WhatsApp and choose recipient (attach downloaded .json file)."
                    }
                    am="ዋትስአፕን ከፍተው የወረደውን .json ፋይል አያይዘው ይላኩ።"
                    primaryClassName="text-xs font-bold text-emerald-900"
                    secondaryClassName="text-[11px] text-emerald-800/80"
                  />
                  <a
                    href={whatsAppShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <span>Open WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Offline QR / Sync Code */}
          {activeTab === "qr" && (
            <div className="space-y-5">
              <div className="grid md:grid-cols-2 gap-5">
                {/* Generate Side */}
                <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#ede9e1] space-y-3 flex flex-col items-center text-center">
                  <button
                    type="button"
                    onClick={handleGenerateQr}
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#8b8c7a] hover:bg-[#7a7b6a] text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <QrCode className="w-4 h-4 shrink-0" />
                    <BilingualText
                      k="generateQrBtn"
                      secondaryClassName="text-white/80 opacity-100"
                    />
                  </button>

                  {qrDataUrl && (
                    <div className="p-3 bg-white rounded-2xl border border-[#e5e1da] shadow-xs">
                      <img
                        src={qrDataUrl}
                        alt="Sync QR Code"
                        className="w-52 h-52 object-contain"
                      />
                    </div>
                  )}

                  {qrTooLarge && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-2.5 rounded-xl">
                      Catalog too large for QR image — copy the Sync Code below or use WhatsApp JSON.
                    </p>
                  )}

                  {generatedSyncCode && (
                    <button
                      type="button"
                      onClick={handleCopySyncCode}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#e5e1da] hover:bg-[#f5f2ed] text-xs font-bold text-[#4a443f] inline-flex items-center justify-center gap-2"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#c48d70]" />
                      <span>
                        {copiedCode ? "Copied Sync Code!" : "Copy Sync Code"}
                      </span>
                    </button>
                  )}
                </div>

                {/* Receive / Scan Side */}
                <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#ede9e1] space-y-3">
                  <label className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-white border border-[#e5e1da] hover:bg-[#f5f2ed] text-xs font-bold text-[#4a443f] flex items-center justify-center gap-2 cursor-pointer">
                    <Camera className="w-4 h-4 text-[#c48d70] shrink-0" />
                    <BilingualText
                      en="Scan QR Photo"
                      am="QR ፎቶ አንሳ / ምረጥ"
                    />
                    <input
                      ref={qrImageInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={handleScanQrImage}
                    />
                  </label>

                  <textarea
                    rows={4}
                    value={pasteSyncCode}
                    onChange={(e) => setPasteSyncCode(e.target.value)}
                    placeholder="Or paste Sync Code (BB1:...) or JSON here..."
                    className="w-full p-3 bg-white border border-[#e5e1da] rounded-xl text-xs font-mono text-[#4a443f] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                  />

                  <button
                    type="button"
                    disabled={!pasteSyncCode.trim()}
                    onClick={() => applyDecodedQrOrCode(pasteSyncCode)}
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#c48d70] hover:bg-[#b07b60] disabled:bg-[#e5e1da] disabled:text-[#8b8c7a] text-white text-xs font-bold flex items-center justify-center"
                  >
                    <BilingualText
                      k="scanOrPasteQrBtn"
                      secondaryClassName="text-white/85 opacity-100"
                    />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Collapsible Recent Sync Activity */}
      {syncHistory.length > 0 && (
        <section className="bg-white rounded-3xl border border-[#ede9e1] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="w-full px-5 py-4 bg-[#fcfaf7] flex items-center justify-between gap-3 text-left"
          >
            <h3 className="font-serif text-base font-bold text-[#4a443f]">
              <BilingualText
                k="syncHistoryTitle"
                secondaryClassName="text-xs font-sans"
              />
            </h3>
            <div className="flex items-center gap-2 text-xs font-bold text-[#8b8c7a]">
              <span className="tabular-nums">{syncHistory.length}</span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 transition-transform",
                  showHistory && "rotate-180"
                )}
              />
            </div>
          </button>

          {showHistory && (
            <div className="p-4 space-y-2 border-t border-[#ede9e1]">
              {syncHistory.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#fcfaf7] border border-[#ede9e1] text-xs"
                >
                  <div>
                    <p className="font-bold text-[#4a443f]">
                      {entry.direction === "sales_to_admin"
                        ? "Sales → Admin"
                        : "Admin → Sales"}{" "}
                      ·{" "}
                      <span className="text-[#8b8c7a] uppercase text-[10px]">
                        {entry.channel.replace("_", " ")}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#8b8c7a] tabular-nums">
                      {format(entry.timestamp, "MMM dd, yyyy - h:mm a")}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-bold text-[#c48d70]">
                      {entry.salesCount} sales · {formatETB(entry.revenue)}
                    </p>
                    {(entry.changesCount > 0 || entry.decisionsCount > 0) && (
                      <p className="text-[10px] text-[#8b8c7a] font-semibold">
                        {entry.changesCount > 0
                          ? `${entry.changesCount} edits`
                          : `${entry.decisionsCount} decisions`}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

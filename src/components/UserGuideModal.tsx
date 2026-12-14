import React, { useState } from "react";
import {
  BookOpen,
  X,
  ChevronDown,
  Shield,
  ShoppingCart,
  RefreshCw,
  CheckCircle2,
  Bell,
  Languages,
} from "lucide-react";
import { BilingualText } from "./BilingualText";
import { cn } from "../utils";

interface UserGuideModalProps {
  open: boolean;
  onClose: () => void;
}

interface GuideTopic {
  id: string;
  icon: typeof Shield;
  titleEn: string;
  titleAm: string;
  points: { en: string; am: string }[];
}

const GUIDE_TOPICS: GuideTopic[] = [
  {
    id: "roles",
    icon: Shield,
    titleEn: "Admin & Sales User Levels",
    titleAm: "የባለቤት እና የሻጭ ደረጃዎች",
    points: [
      {
        en: "Admin Mode has full access to purchase cost prices, estimated profit, shop deletion, sync schedules, and approving stock edits.",
        am: "የባለቤት ሁኔታ የመግዣ ዋጋ፣ የተገመተ ትርፍ፣ ሱቅ ማጥፋት፣ የማመሳሰል ፕሮግራም እና የክምችት ማረጋገጫ ሙሉ ፍቃድ አለው።",
      },
      {
        en: "Sales Mode hides cost prices and profit figures so counter staff focus on fast checkout and inventory assistance.",
        am: "የሻጭ ሁኔታ የመግዣ ዋጋ እና ትርፍን ይደብቃል፤ ሻጮች በፍጥነት ሽያጭ እንዲያከናውኑ ይረዳል።",
      },
      {
        en: "Switch to Sales in one tap from Settings. Returning to Admin requires your personal 4–6 digit Admin PIN.",
        am: "በቅንብሮች ውስጥ በአንድ ንክኪ ወደ ሻጭ መቀየር ይቻላል። ወደ ባለቤት ለመመለስ የግል ፒንዎ ያስፈልጋል።",
      },
    ],
  },
  {
    id: "approvals",
    icon: CheckCircle2,
    titleEn: "Sales Stock Edits & Admin Approval",
    titleAm: "የሻጭ የክምችት ለውጥ እና የባለቤት ማረጋገጫ",
    points: [
      {
        en: "When a Sales user changes stock or edits/adds/deletes an item, transactions continue immediately using the updated local stock.",
        am: "ሻጭ ክምችት ወይም እቃ ሲያስተካክል ሽያጭ ሳይቋረጥ በአዲሱ ክምችት ወዲያውኑ መቀጠል ይችላል።",
      },
      {
        en: "On the next Sync (Sales → Admin), Admin receives a notification with every pending change to Approve or Reject.",
        am: "በሚቀጥለው ማመሳሰል (ሻጭ → ባለቤት) ባለቤቱ ማሳወቂያ ይደርሰዋል እና እያንዳንዱን ለውጥ ማጽደቅ ወይም ውድቅ ማድረግ ይችላል።",
      },
      {
        en: "If Admin rejects a stock edit after sales already happened, the Sales device automatically reverts to Admin stock minus units sold since the edit.",
        am: "ከለውጡ በኋላ ሽያጭ ተከናውኖ ባለቤቱ ለውጡን ውድቅ ካደረገው፣ የሻጭ መሳሪያው ከባለቤቱ ክምችት የተሸጡትን ቀንሶ በራሱ ያስተካክላል።",
      },
    ],
  },
  {
    id: "sync",
    icon: RefreshCw,
    titleEn: "Syncing via Hotspot, WhatsApp & QR",
    titleAm: "በሆትስፖት፣ በዋትስአፕ እና በQR ማመሳሰል",
    points: [
      {
        en: "Hotspot LAN Sync: Connect both phones to the same mobile Hotspot, match the 6-character Pairing Code, enter the Host URL, then tap Send / Receive.",
        am: "ሆትስፖት ኔትወርክ፡ ሁለቱንም ስልኮች በአንድ ሆትስፖት ያገናኙ፣ የማገናኛ ኮዱን ያመሳስሉ እና የሆትስፖት አድራሻውን በማስገባት ይላኩ/ይቀበሉ።",
      },
      {
        en: "WhatsApp JSON Share: Save your partner WhatsApp number in Settings or Sync, export the .json sync file, share the summary + file in WhatsApp, and tap Import on the other device.",
        am: "ዋትስአፕ JSON፡ የአጋርዎን ዋትስአፕ ቁጥር ያስቀምጡ፣ JSON ፋይሉን ያውርዱ እና በዋትስአፕ ይላኩ፤ ሌላኛው ስልክ ላይ 'Import' ይጫኑ።",
      },
      {
        en: "Offline QR Fallback: Generate a compact QR or Sync Code for quick offline exchange even without internet or file transfer.",
        am: "QR ኮድ፡ ኢንተርኔት ወይም ፋይል መላክ ሳያስፈልግ በQR ወይም በኮድ በፍጥነት ያመሳስሉ።",
      },
    ],
  },
  {
    id: "summary",
    icon: ShoppingCart,
    titleEn: "Between-Sync Sales Summary & POS",
    titleAm: "በማመሳሰል መካከል ያለ ሽያጭ እና POS",
    points: [
      {
        en: "The Sync Center always displays a clear summary of all normal transactions recorded strictly between your last sync and now.",
        am: "የማመሳሰያ ማዕከሉ ከመጨረሻው ማመሳሰል ጀምሮ እስካሁን የተመዘገቡ ሽያጮችን ማጠቃለያ ያሳያል።",
      },
      {
        en: "In Sales (POS), tap any cart item's price to override it with the keypad. Warning badges alert you if a price falls below base price (or cost price in Admin mode).",
        am: "በሽያጭ ክፍል የእቃ ዋጋን በመንካት መቀየር ይቻላል። ዋጋው ከዝቅተኛ መሸጫ ዋጋ ሲያንስ ማስጠንቀቂያ ይታያል።",
      },
    ],
  },
  {
    id: "schedule",
    icon: Bell,
    titleEn: "Sync Schedule & Reminders",
    titleAm: "የማመሳሰል ፕሮግራም እና ማስታወሻዎች",
    points: [
      {
        en: "Admin sets the sync cadence in Settings or Sync (Daily time, Every N hours, or Selected weekdays).",
        am: "ባለቤቱ የማመሳሰል ሰዓትን (በየቀኑ፣ በሰዓት ልዩነት ወይም በተመረጡ ቀናት) ያዘጋጃል።",
      },
      {
        en: "When Admin syncs to Sales, the schedule updates automatically on the Sales device so both phones show timely reminders.",
        am: "ባለቤቱ ወደ ሻጭ ሲያመሳስል ፕሮግራሙ በራሱ ወደ ሻጭ ስልክ ይተላለፋል፤ ሁለቱም ስልኮች በሰዓቱ ያስታውሳሉ።",
      },
    ],
  },
  {
    id: "language",
    icon: Languages,
    titleEn: "Dual English / Amharic & ETB Currency",
    titleAm: "ድርብ ቋንቋ (እንግሊዝኛ / አማርኛ) እና ብር",
    points: [
      {
        en: "All amounts are displayed in Ethiopian Birr (ETB 1,250.00). Switch between Dual mode or Single language (English or Amharic) anytime in Settings.",
        am: "ሁሉም ዋጋዎች በኢትዮጵያ ብር (ETB) ይታያሉ። በቅንብሮች ውስጥ ድርብ ወይም ነጠላ ቋንቋ መምረጥ ይችላሉ።",
      },
    ],
  },
];

export function UserGuideModal({ open, onClose }: UserGuideModalProps) {
  const [openTopicId, setOpenTopicId] = useState<string>("roles");

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center bg-[#4a443f]/55 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-lg max-h-[88vh] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#ede9e1] flex flex-col overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95">
        <div className="p-5 bg-[#fcfaf7] border-b border-[#ede9e1] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#f5f2ed] border border-[#e5e1da] flex items-center justify-center text-[#c48d70] shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold text-[#4a443f]">
                <BilingualText
                  k="userGuide"
                  secondaryClassName="text-xs font-sans"
                />
              </h2>
              <BilingualText
                en="Quick reference — tap any topic to expand"
                am="ፈጣን መመሪያ — ለማንበብ ርዕስ ይንኩ"
                primaryClassName="text-xs text-[#8b8c7a]"
                secondaryClassName="text-[10px] text-[#8b8c7a] opacity-65"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close User Guide"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#8b8c7a] hover:bg-[#f5f2ed] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {GUIDE_TOPICS.map((topic) => {
            const Icon = topic.icon;
            const expanded = openTopicId === topic.id;
            return (
              <div
                key={topic.id}
                className={cn(
                  "rounded-2xl border transition-colors overflow-hidden",
                  expanded
                    ? "border-[#c48d70]/50 bg-[#fcfaf7]"
                    : "border-[#ede9e1] bg-white"
                )}
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenTopicId(expanded ? "" : topic.id)
                  }
                  className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#f5f2ed] flex items-center justify-center text-[#c48d70] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <BilingualText
                      en={topic.titleEn}
                      am={topic.titleAm}
                      primaryClassName="text-sm font-bold text-[#4a443f]"
                      secondaryClassName="text-[11px] text-[#8b8c7a] opacity-65"
                    />
                  </div>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-[#8b8c7a] shrink-0 transition-transform",
                      expanded && "rotate-180 text-[#c48d70]"
                    )}
                  />
                </button>

                {expanded && (
                  <div className="px-4 pb-4 pt-1 space-y-2.5 border-t border-[#ede9e1]/80">
                    {topic.points.map((pt, idx) => (
                      <div key={idx} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#c48d70] mt-2 shrink-0" />
                        <BilingualText
                          en={pt.en}
                          am={pt.am}
                          primaryClassName="text-xs text-[#4a443f] leading-relaxed"
                          secondaryClassName="text-[11px] text-[#8b8c7a] opacity-70 leading-relaxed mt-0.5"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-4 bg-[#fcfaf7] border-t border-[#ede9e1] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-6 py-2 rounded-full bg-[#8b8c7a] hover:bg-[#7a7b6a] text-white text-sm font-bold transition-colors"
          >
            <BilingualText
              k="close"
              secondaryClassName="text-white/80 opacity-100"
            />
          </button>
        </div>
      </div>
    </div>
  );
}

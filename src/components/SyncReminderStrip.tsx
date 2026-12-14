import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, Clock, ArrowRight, ShieldAlert } from "lucide-react";
import { useStore } from "../store";
import { computeNextSyncDue } from "../sync/syncEngine";
import { BilingualText } from "./BilingualText";

/**
 * Slim, non-intrusive sync reminder & Admin approval notification strip.
 * Never blocks POS transactions or modals, and stays hidden on the Sync page.
 */
export function SyncReminderStrip() {
  const location = useLocation();
  const {
    activeRole,
    syncSchedule,
    lastSyncAt,
    syncSnoozedUntil,
    snoozeSyncReminder,
    unreadAdminChangeCount,
    adminApprovalInbox,
  } = useStore();

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  if (location.pathname.startsWith("/sync")) return null;

  const { isDue } = computeNextSyncDue(syncSchedule, lastSyncAt, now);
  const isSnoozed = Boolean(syncSnoozedUntil && now < syncSnoozedUntil);
  const showDueReminder = isDue && !isSnoozed;
  const showAdminApprovalAlert =
    activeRole === "admin" &&
    (unreadAdminChangeCount > 0 || adminApprovalInbox.length > 0);

  if (!showDueReminder && !showAdminApprovalAlert) return null;

  return (
    <div className="bg-[#fcfaf7] border-b border-[#e5e1da] px-2.5 sm:px-6 py-1.5 flex items-center justify-between gap-2 shrink-0 min-h-[44px]">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {showAdminApprovalAlert ? (
          <>
            <div className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <BilingualText
                en={`${adminApprovalInbox.length} edit(s) awaiting approval`}
                am={`${adminApprovalInbox.length} ለውጥ(ዎች) ማረጋገጫ ይጠብቃሉ`}
                primaryClassName="text-[11px] sm:text-xs font-bold text-[#4a443f] truncate block"
                secondaryClassName="text-[9.5px] sm:text-[10px] text-[#8b8c7a] opacity-70 truncate block"
              />
            </div>
          </>
        ) : (
          <>
            <div className="w-7 h-7 rounded-full bg-[#c48d70]/15 text-[#c48d70] flex items-center justify-center shrink-0">
              <Bell className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <BilingualText
                en="Time to sync devices"
                am="መሳሪያዎችን የማመሳሰያ ጊዜ ደርሷል"
                primaryClassName="text-[11px] sm:text-xs font-bold text-[#4a443f] truncate block"
                secondaryClassName="text-[9.5px] sm:text-[10px] text-[#8b8c7a] opacity-70 truncate block"
              />
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {showDueReminder && !showAdminApprovalAlert && (
          <button
            type="button"
            onClick={() => snoozeSyncReminder(30)}
            title="Snooze 30 minutes"
            aria-label="Snooze 30 minutes"
            className="min-h-[34px] px-2.5 sm:px-3 py-1 rounded-full bg-white border border-[#e5e1da] text-[11px] font-bold text-[#8b8c7a] hover:bg-[#f5f2ed] active:scale-95 inline-flex items-center gap-1 whitespace-nowrap transition-all shrink-0"
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">30m</span>
            <span className="hidden sm:inline">
              <BilingualText
                k="snooze30m"
                primaryClassName="text-[11px] font-bold"
                secondaryClassName="text-[9px] opacity-65 mt-0"
              />
            </span>
          </button>
        )}
        <Link
          to="/sync"
          className="min-h-[34px] px-3 sm:px-3.5 py-1 rounded-full bg-[#8b8c7a] hover:bg-[#7a7b6a] active:scale-95 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-all shrink-0"
        >
          <span className="sm:hidden">Sync</span>
          <span className="hidden sm:inline">
            <BilingualText
              k="syncNowBtn"
              primaryClassName="text-[11px] font-bold"
              secondaryClassName="text-[9px] text-white/80 opacity-100 mt-0"
            />
          </span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </Link>
      </div>
    </div>
  );
}

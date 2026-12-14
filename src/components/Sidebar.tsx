import {
  BarChart3,
  Package,
  ShoppingCart,
  RefreshCw,
  Settings,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "../utils";
import { BrandLogo } from "./BrandLogo";
import { BilingualText } from "./BilingualText";
import { TranslationKey } from "../i18n";
import { useStore } from "../store";
import { computeNextSyncDue } from "../sync/syncEngine";

const navItems: { key: TranslationKey; path: string; icon: typeof BarChart3 }[] = [
  { key: "navDashboard", path: "/", icon: BarChart3 },
  { key: "navInventory", path: "/inventory", icon: Package },
  { key: "navRecordSales", path: "/pos", icon: ShoppingCart },
  { key: "navSync", path: "/sync", icon: RefreshCw },
  { key: "navSettings", path: "/settings", icon: Settings },
];

export function Sidebar() {
  const location = useLocation();
  const {
    activeRole,
    adminApprovalInbox,
    salesPendingChanges,
    syncSchedule,
    lastSyncAt,
  } = useStore();

  const { isDue } = computeNextSyncDue(syncSchedule, lastSyncAt);
  const syncBadgeCount =
    activeRole === "admin"
      ? adminApprovalInbox.length
      : salesPendingChanges.length;
  const showSyncBadge = syncBadgeCount > 0 || isDue;
  const isAdmin = activeRole === "admin";

  return (
    <div className="w-64 bg-white border-r border-[#e5e1da] hidden md:flex flex-col h-screen sticky top-0">
      <div className="p-6 pb-5">
        <Link to="/" className="flex items-center gap-3 group">
          <BrandLogo
            size="md"
            className="group-hover:scale-[1.03] transition-transform"
          />
          <div className="min-w-0">
            <h1 className="text-xl font-serif font-bold tracking-tight text-[#8b8c7a] leading-tight">
              Bruktawit <span className="text-[#c48d70]">Boutique</span>
            </h1>
            <p className="text-[10px] uppercase tracking-widest mt-1 font-bold text-[#8b8c7a] truncate">
              App Developer: Abel H.
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.path !== "/" && location.pathname.startsWith(item.path));

          const Icon = item.icon;
          const isSyncTab = item.path === "/sync";

          return (
            <Link
              key={item.key}
              to={item.path}
              className={cn(
                "flex items-center justify-between px-4 py-3 rounded-xl transition-colors font-semibold",
                isActive
                  ? "bg-[#f5f2ed] text-[#8b8c7a]"
                  : "text-[#8b8c7a] opacity-85 hover:bg-[#f9f7f4] hover:opacity-100"
              )}
            >
              <div className="flex items-center space-x-3">
                <Icon
                  className={cn("w-5 h-5 shrink-0", !isActive && "opacity-40")}
                />
                <BilingualText
                  k={item.key}
                  primaryClassName="text-sm font-semibold"
                  secondaryClassName="text-[11px] opacity-60"
                />
              </div>
              {isSyncTab && showSyncBadge && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#c48d70] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {syncBadgeCount > 0 ? syncBadgeCount : "!"}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-6 mt-auto">
        <Link
          to="/settings"
          className="block bg-[#f5f2ed] hover:bg-[#ede9e1] transition-colors p-4 rounded-2xl space-y-1"
        >
          <BilingualText
            k="storeProfile"
            primaryClassName="text-xs font-semibold opacity-60 uppercase text-[#8b8c7a]"
            secondaryClassName="text-[10px] text-[#8b8c7a] opacity-50 normal-case"
            className="mb-1"
          />
          <BilingualText
            k={isAdmin ? "adminMode" : "salesMode"}
            primaryClassName="font-serif italic text-[#4a443f]"
            secondaryClassName="text-[11px] text-[#4a443f] opacity-60 not-italic"
          />
          <BilingualText
            k={isAdmin ? "fullAccess" : "counterAccess"}
            primaryClassName="text-xs text-[#c48d70] font-semibold mt-1"
            secondaryClassName="text-[10px] text-[#c48d70] opacity-70"
          />
        </Link>
      </div>
    </div>
  );
}

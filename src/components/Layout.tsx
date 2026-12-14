import React, { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { BrandLogo } from "./BrandLogo";
import { BilingualText } from "./BilingualText";
import { UserGuideModal } from "./UserGuideModal";
import { SyncReminderStrip } from "./SyncReminderStrip";
import { useStore } from "../store";
import { computeNextSyncDue } from "../sync/syncEngine";
import { TranslationKey, useI18n } from "../i18n";
import {
  BarChart3,
  Package,
  ShoppingCart,
  RefreshCw,
  Settings as SettingsIcon,
  Info,
  BookOpen,
  X,
  Phone,
  Mail,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "../utils";

const navItems: { key: TranslationKey; path: string; icon: typeof BarChart3 }[] = [
  { key: "navDashboard", path: "/", icon: BarChart3 },
  { key: "navInventory", path: "/inventory", icon: Package },
  { key: "navSales", path: "/pos", icon: ShoppingCart },
  { key: "navSync", path: "/sync", icon: RefreshCw },
  { key: "navSettings", path: "/settings", icon: SettingsIcon },
];

export function Layout() {
  const {
    shops,
    activeShopId,
    setActiveShopId,
    activeRole,
    adminApprovalInbox,
    salesPendingChanges,
    syncSchedule,
    lastSyncAt,
  } = useStore();
  const { tPlain, languageMode } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [showDevInfo, setShowDevInfo] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const headerMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShowHeaderMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!showHeaderMenu) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        headerMenuRef.current &&
        !headerMenuRef.current.contains(e.target as Node)
      ) {
        setShowHeaderMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowHeaderMenu(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showHeaderMenu]);

  const { isDue } = computeNextSyncDue(syncSchedule, lastSyncAt);
  const syncBadgeCount =
    activeRole === "admin"
      ? adminApprovalInbox.length
      : salesPendingChanges.length;
  const showSyncBadge = syncBadgeCount > 0 || isDue;

  return (
    <div className="flex min-h-[100dvh] bg-[#fdfbf7] text-[#4a443f] font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden relative">
        <header className="h-14 md:h-20 bg-white border-b border-[#e5e1da] sticky top-0 z-30 px-2.5 sm:px-4 md:px-8 flex items-center justify-between gap-2 shrink-0">
          <Link
            to="/"
            className="flex items-center gap-2 min-w-0 md:hidden min-h-[44px] active:scale-[0.98] transition-transform"
          >
            <BrandLogo size="sm" className="shrink-0" />
            <div className="flex flex-col justify-center min-w-0">
              <h1 className="font-serif text-[15px] sm:text-base font-bold tracking-tight text-[#8b8c7a] leading-tight whitespace-nowrap">
                Bruktawit <span className="text-[#c48d70]">Boutique</span>
              </h1>
              <span className="text-[8.5px] sm:text-[9px] uppercase tracking-wider text-[#8b8c7a] font-bold mt-0.5 whitespace-nowrap">
                App Developer: Abel H.
              </span>
            </div>
          </Link>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-3 md:gap-4 shrink-0">
            {/* Desktop Utility Icons */}
            <div className="hidden md:flex items-center space-x-2 border-r border-[#e5e1da] pr-4">
              <div className="flex flex-col items-end mr-1">
                <span className="text-[10px] uppercase font-bold tracking-widest text-[#8b8c7a] leading-none mb-1">
                  App Developed By
                </span>
                <span className="text-sm font-bold text-[#4a443f] leading-none">
                  Abel H.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-[#f5f2ed] hover:bg-[#ede9e1] rounded-full text-[#8b8c7a] hover:text-[#4a443f] transition-colors"
                title={tPlain("userGuide")}
                aria-label={tPlain("userGuide")}
              >
                <BookOpen className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setShowDevInfo(true)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-[#f5f2ed] hover:bg-[#ede9e1] rounded-full text-[#c48d70] transition-colors"
                title={tPlain("developerInfo")}
                aria-label={tPlain("developerInfo")}
              >
                <Info className="w-5 h-5" />
              </button>
            </div>

            {shops.length > 0 ? (
              <select
                className="min-h-[40px] md:min-h-[44px] bg-[#f5f2ed] border-none text-[#4a443f] text-xs sm:text-sm font-semibold rounded-full px-2.5 sm:px-3.5 md:px-4 py-1.5 outline-none focus:ring-1 focus:ring-[#8b8c7a] max-w-[100px] sm:max-w-[148px] md:max-w-none truncate"
                value={activeShopId || ""}
                onChange={(e) => setActiveShopId(e.target.value)}
                aria-label={tPlain("selectShop")}
              >
                <option value="" disabled>
                  {tPlain("selectShop")}
                </option>
                {shops.map((s) => (
                  <option key={s.id} value={s.id} className="truncate">
                    {s.name}
                  </option>
                ))}
              </select>
            ) : (
              <Link
                to="/settings"
                className="min-h-[40px] md:min-h-[44px] inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-white bg-[#8b8c7a] hover:bg-[#7a7b6a] active:scale-[0.98] px-3 sm:px-4 py-1.5 rounded-full whitespace-nowrap transition-all shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <BilingualText
                  k="addShop"
                  secondaryClassName="text-[9px] text-white/80 opacity-100 mt-0"
                />
              </Link>
            )}

            {/* Mobile Combined Preferences Dropdown Menu */}
            <div ref={headerMenuRef} className="relative md:hidden">
              <button
                type="button"
                onClick={() => setShowHeaderMenu((prev) => !prev)}
                aria-expanded={showHeaderMenu}
                aria-haspopup="menu"
                aria-label="Preferences and Info"
                className={cn(
                  "min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full transition-colors",
                  showHeaderMenu
                    ? "bg-[#c48d70] text-white"
                    : "bg-[#f5f2ed] hover:bg-[#ede9e1] text-[#8b8c7a]"
                )}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              {showHeaderMenu && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+8px)] w-60 bg-white rounded-2xl shadow-xl border border-[#e5e1da] py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 origin-top-right"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowHeaderMenu(false);
                      setShowGuide(true);
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2 flex items-center gap-3 text-left hover:bg-[#fcfaf7] active:bg-[#f5f2ed] transition-colors"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#f5f2ed] text-[#8b8c7a] flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <BilingualText
                      k="userGuide"
                      primaryClassName="text-xs font-bold text-[#4a443f]"
                      secondaryClassName="text-[10px] text-[#8b8c7a] opacity-65"
                    />
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowHeaderMenu(false);
                      setShowDevInfo(true);
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2 flex items-center gap-3 text-left hover:bg-[#fcfaf7] active:bg-[#f5f2ed] transition-colors"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#c48d70]/15 text-[#c48d70] flex items-center justify-center shrink-0">
                      <Info className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <BilingualText
                        k="developerInfo"
                        primaryClassName="text-xs font-bold text-[#4a443f]"
                        secondaryClassName="text-[10px] text-[#8b8c7a] opacity-65"
                      />
                    </div>
                  </button>

                  <div className="my-1 border-t border-[#ede9e1]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowHeaderMenu(false);
                      navigate("/settings");
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2 flex items-center gap-3 text-left hover:bg-[#fcfaf7] active:bg-[#f5f2ed] transition-colors"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#f5f2ed] text-[#8b8c7a] flex items-center justify-center shrink-0">
                      <SettingsIcon className="w-4 h-4" />
                    </div>
                    <BilingualText
                      en="Settings & Alerts"
                      am="ቅንብሮች እና ማሳወቂያዎች"
                      primaryClassName="text-xs font-bold text-[#4a443f]"
                      secondaryClassName="text-[10px] text-[#8b8c7a] opacity-65"
                    />
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <SyncReminderStrip />

        <main className="flex-1 overflow-y-auto px-3.5 py-3.5 sm:p-5 md:p-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-8 flex flex-col">
          <Outlet />
        </main>

        {/* Mobile Navigation */}
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-[#e5e1da] flex justify-around items-center z-50 transition-all shadow-[0_-2px_10px_rgba(0,0,0,0.02)]"
          style={{
            paddingBottom: "env(safe-area-inset-bottom)",
            height:
              languageMode === "dual"
                ? "calc(4.75rem + env(safe-area-inset-bottom))"
                : "calc(4.5rem + env(safe-area-inset-bottom))",
          }}
        >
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
                  "flex flex-col items-center justify-center w-full h-full px-0.5 transition-all duration-200 relative",
                  isActive
                    ? "text-[#c48d70]"
                    : "text-[#8b8c7a] hover:text-[#4a443f] active:scale-95"
                )}
              >
                <div
                  className={cn(
                    "p-1 rounded-full mb-0.5 transition-all duration-300 relative",
                    isActive ? "bg-[#c48d70]/10 scale-105" : "bg-transparent"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-[19px] h-[19px]",
                      isActive && "fill-[#c48d70]/20"
                    )}
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                  {isSyncTab && showSyncBadge && (
                    <span className="absolute -top-0.5 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#c48d70] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {syncBadgeCount > 0 ? syncBadgeCount : "!"}
                    </span>
                  )}
                </div>
                <BilingualText
                  k={item.key}
                  align="center"
                  primaryClassName={cn(
                    "text-[9px] uppercase tracking-wider leading-none",
                    isActive ? "font-extrabold" : "font-bold opacity-75"
                  )}
                  secondaryClassName="text-[8px] font-medium opacity-60 mt-0.5 leading-none normal-case tracking-normal"
                />
              </Link>
            );
          })}
        </nav>
      </div>

      <UserGuideModal open={showGuide} onClose={() => setShowGuide(false)} />

      {showDevInfo && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#4a443f]/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDevInfo(false);
          }}
        >
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-[#ede9e1] overflow-hidden flex flex-col animate-in zoom-in-95 relative">
            <button
              type="button"
              onClick={() => setShowDevInfo(false)}
              aria-label="Close"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center absolute top-3 right-3 bg-white/80 hover:bg-[#f5f2ed] rounded-full text-[#8b8c7a] transition-colors z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="bg-[#fcfaf7] pt-8 pb-6 px-6 border-b border-[#ede9e1] flex flex-col items-center text-center">
              <div className="w-24 h-24 rounded-2xl bg-[#f5f2ed] shadow-sm border border-[#ede9e1] overflow-hidden mb-4 flex items-center justify-center relative">
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#c48d70_1px,transparent_1px)] [background-size:8px_8px]"></div>
                <img
                  src="/Abel App Developer Logo.jpeg"
                  alt="Developer Logo"
                  className="w-full h-full object-cover relative z-10"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
              <h2 className="font-serif font-bold text-2xl text-[#4a443f] mb-1">
                Eng. Abel Hailemichael
              </h2>
              <BilingualText
                k="devSubtitle"
                align="center"
                primaryClassName="text-xs text-[#8b8c7a] font-medium uppercase tracking-widest"
                secondaryClassName="text-[11px] text-[#8b8c7a] opacity-65 normal-case tracking-normal"
              />
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-[#f5f2ed] p-4 rounded-2xl text-center border border-[#e5e1da]">
                <BilingualText
                  k="devCta"
                  align="center"
                  primaryClassName="font-bold text-[#c48d70] text-sm md:text-base leading-snug"
                  secondaryClassName="text-xs text-[#8b8c7a] opacity-80 mt-1"
                />
              </div>

              <div className="space-y-4">
                <a
                  href="tel:+251929338421"
                  className="flex items-center space-x-4 p-4 rounded-2xl border border-[#ede9e1] hover:border-[#c48d70] hover:shadow-sm transition-all group bg-white"
                >
                  <div className="bg-[#f5f2ed] group-hover:bg-[#c48d70]/10 p-3 rounded-full text-[#8b8c7a] group-hover:text-[#c48d70] transition-colors">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <BilingualText
                      k="phoneNo"
                      primaryClassName="text-[10px] font-bold uppercase tracking-widest text-[#8b8c7a]"
                      secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60 normal-case tracking-normal"
                      className="mb-0.5"
                    />
                    <p className="text-sm font-semibold text-[#4a443f]">+2519 29 33 8421</p>
                  </div>
                </a>

                <a
                  href="mailto:kingabelo@gmail.com"
                  className="flex items-center space-x-4 p-4 rounded-2xl border border-[#ede9e1] hover:border-[#c48d70] hover:shadow-sm transition-all group bg-white"
                >
                  <div className="bg-[#f5f2ed] group-hover:bg-[#c48d70]/10 p-3 rounded-full text-[#8b8c7a] group-hover:text-[#c48d70] transition-colors">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <BilingualText
                      k="email"
                      primaryClassName="text-[10px] font-bold uppercase tracking-widest text-[#8b8c7a]"
                      secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60 normal-case tracking-normal"
                      className="mb-0.5"
                    />
                    <p className="text-sm font-semibold text-[#4a443f]">kingabelo@gmail.com</p>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

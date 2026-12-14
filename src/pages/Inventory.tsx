import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { Search, Package, Image as ImageIcon, Edit2, Plus } from "lucide-react";
import { BilingualText } from "../components/BilingualText";
import { useI18n } from "../i18n";
import { cn, formatETB } from "../utils";

export function Inventory() {
  const {
    items,
    categories,
    activeShopId,
    activeRole,
    salesPendingChanges,
    adminApprovalInbox,
  } = useStore();
  const isAdmin = activeRole === "admin";
  const pendingItemIds = new Set(
    (isAdmin ? adminApprovalInbox : salesPendingChanges).map((c) => c.itemId)
  );
  const { tPlain, formatCategory } = useI18n();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const shopItems = items.filter((i) => i.shopId === activeShopId);

  const filteredItems = shopItems.filter((item) => {
    const matchesSearch =
      item.description.toLowerCase().includes(search.toLowerCase()) ||
      item.itemNumber.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" || item.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (!activeShopId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center max-w-md mx-auto py-16">
        <Package className="w-12 h-12 text-[#8b8c7a] opacity-40 mb-4" />
        <h3 className="font-serif text-2xl font-bold text-[#8b8c7a] mb-2">
          <BilingualText
            k="noShopSelected"
            align="center"
            secondaryClassName="text-sm font-sans"
          />
        </h3>
        <div className="text-sm text-[#8b8c7a] opacity-80 mb-6">
          <BilingualText k="inventoryEmptyShopDesc" align="center" />
        </div>
        <Link
          to="/settings"
          className="min-h-[48px] inline-flex items-center gap-2 bg-[#8b8c7a] hover:bg-[#7a7b6a] active:scale-[0.98] text-white font-semibold px-6 py-3 rounded-full transition-all shadow-sm"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <BilingualText
            k="goToSettings"
            secondaryClassName="text-white/80 opacity-100"
          />
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-3.5 sm:gap-5">
      {/* Inline Search + Compact Add Button */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="relative flex-1 min-w-0 sm:max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3.5 sm:pl-4 flex items-center pointer-events-none">
            <Search className="h-4 w-4 sm:h-5 sm:w-5 text-[#8b8c7a]" />
          </span>
          <input
            type="text"
            placeholder={tPlain("searchInventoryPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block w-full min-h-[46px] pl-10 sm:pl-11 pr-3.5 py-2 border border-[#e5e1da] rounded-full text-sm leading-5 bg-[#fcfaf7] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a] text-[#4a443f]"
          />
        </div>
        <Link
          to="/inventory/new"
          className="min-h-[46px] inline-flex items-center justify-center gap-1.5 bg-[#8b8c7a] text-white text-xs sm:text-sm font-semibold px-3.5 sm:px-5 py-2 rounded-full hover:bg-[#7a7b6a] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 shadow-xs"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="sm:hidden">
            <BilingualText
              en="Add"
              am="ጨምር"
              align="left"
              primaryClassName="text-xs font-bold leading-tight"
              secondaryClassName="text-[9px] text-white/80 opacity-100 mt-0 leading-tight"
            />
          </span>
          <span className="hidden sm:inline">
            <BilingualText
              k="registerItem"
              align="center"
              secondaryClassName="text-[10px] text-white/80 opacity-100"
            />
          </span>
        </Link>
      </div>

      {/* Unclipped Horizontal Category Chips + Item Count */}
      <div className="shrink-0 flex flex-col gap-2">
        <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar py-1 -mx-1 px-1">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={cn(
              "shrink-0 min-h-[44px] px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-colors flex flex-col items-center justify-center leading-tight",
              selectedCategory === "all"
                ? "bg-[#8b8c7a] text-white shadow-xs"
                : "bg-white border border-[#e5e1da] text-[#8b8c7a] hover:bg-[#fcfaf7]"
            )}
          >
            <BilingualText
              k="allItems"
              align="center"
              primaryClassName="leading-tight"
              secondaryClassName={cn(
                "text-[10px] mt-0.5 leading-tight",
                selectedCategory === "all" ? "text-white/80 opacity-100" : "opacity-60"
              )}
            />
          </button>
          {categories.map((c) => {
            const catPair = formatCategory(c);
            const active = selectedCategory === c.id;
            return (
              <button
                type="button"
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={cn(
                  "shrink-0 min-h-[44px] px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-colors flex flex-col items-center justify-center leading-tight",
                  active
                    ? "bg-[#8b8c7a] text-white shadow-xs"
                    : "bg-white border border-[#e5e1da] text-[#8b8c7a] hover:bg-[#fcfaf7]"
                )}
              >
                <span className="leading-tight">{catPair.primary}</span>
                {catPair.secondary && (
                  <span
                    className={cn(
                      "text-[10px] font-normal mt-0.5 leading-tight",
                      active ? "text-white/80" : "opacity-60"
                    )}
                  >
                    {catPair.secondary}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between px-0.5">
          <p className="text-xs italic opacity-70 text-[#8b8c7a] tabular-nums">
            {tPlain("showingItems")}: {filteredItems.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 md:gap-5 pb-4">
        {filteredItems.length > 0 ? (
          filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-3xl border border-[#ede9e1] overflow-hidden group flex flex-row md:flex-col min-h-[144px] md:h-auto"
            >
              <div className="w-32 md:w-full min-h-full md:h-48 bg-[#f5f2ed] flex items-center justify-center relative p-2 md:p-4 shrink-0">
                {item.photoUrl ? (
                  <img
                    src={item.photoUrl}
                    alt={item.description}
                    className="w-full h-full object-contain rounded md:rounded-lg shadow-sm"
                  />
                ) : (
                  <div className="w-16 h-20 md:w-24 md:h-32 bg-[#e5e1da] rounded md:rounded-lg shadow-sm border border-white flex items-center justify-center text-[#8b8c7a]/30">
                    <ImageIcon className="w-6 h-6 md:w-8 md:h-8" />
                  </div>
                )}
                <span className="absolute top-2 left-2 md:top-3 md:left-3 bg-white px-2 py-0.5 md:py-1 rounded-full text-[9px] md:text-[10px] font-bold uppercase tracking-tighter text-[#4a443f] shadow-sm tabular-nums">
                  {item.itemNumber}
                </span>
              </div>
              <div className="p-3 md:p-5 flex-1 flex flex-col justify-between min-w-0">
                <div className="flex justify-between items-start gap-1 mb-1 md:mb-2">
                  <h4
                    className="font-serif font-bold text-sm md:text-lg leading-tight text-[#4a443f] line-clamp-2 md:truncate"
                    title={item.description}
                  >
                    {item.description}
                  </h4>
                  <Link
                    to={`/inventory/edit/${item.id}`}
                    aria-label={`Edit ${item.description}`}
                    title={tPlain("edit")}
                    className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-full text-[#8b8c7a] hover:text-[#c48d70] hover:bg-[#fcfaf7] transition-colors shrink-0"
                  >
                    <Edit2 className="w-4 h-4 md:w-5 md:h-5" />
                  </Link>
                </div>
                <div className="flex flex-col text-xs mb-2 md:mb-4 space-y-1 tabular-nums">
                  {isAdmin && (
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[#8b8c7a] text-[11px]">{tPlain("cost")}:</span>
                      <span className="font-bold text-[#4a443f]">
                        {formatETB(item.costPrice || 0)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[#8b8c7a] text-[11px]">{tPlain("base")}:</span>
                    <span className="font-bold text-[#c48d70]">
                      {formatETB(item.basePrice || item.price || 0)}
                    </span>
                  </div>
                </div>
                <div className="flex justify-between items-center gap-1.5 flex-wrap mt-auto md:mt-0">
                  <span
                    className={cn(
                      "px-2.5 py-1 text-[10px] font-bold uppercase tracking-tighter rounded tabular-nums",
                      item.stockQuantity > 5
                        ? "bg-[#f5f2ed] text-[#8b8c7a]"
                        : item.stockQuantity > 0
                        ? "bg-amber-50 text-amber-700"
                        : "bg-red-50 text-red-700"
                    )}
                  >
                    {item.stockQuantity === 0
                      ? tPlain("outOfStock")
                      : `${tPlain("stock")}: ${item.stockQuantity}`}
                  </span>
                  {pendingItemIds.has(item.id) && (
                    <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-tight rounded bg-amber-100 text-amber-800">
                      {tPlain("pendingApproval")}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-12 sm:py-20 text-center text-[#8b8c7a]">
            <Package className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-serif font-bold text-[#4a443f] mb-1">
              <BilingualText
                k="noItemsFound"
                align="center"
                secondaryClassName="text-xs font-sans"
              />
            </p>
            <div className="text-sm opacity-80">
              <BilingualText k="noItemsFoundHint" align="center" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

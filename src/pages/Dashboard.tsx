import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { computeBetweenSyncSummary } from "../sync/syncEngine";
import { format, startOfDay, endOfDay, parseISO, subDays } from "date-fns";
import { CalendarDays, Plus, AlertCircle, RefreshCw } from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { BilingualText } from "../components/BilingualText";
import { TranslationKey, useI18n } from "../i18n";
import { cn, formatETB } from "../utils";

type DatePreset = "today" | "7d" | "30d" | "all" | "custom";

export function Dashboard() {
  const { items, sales, activeShopId, activeRole, lastSyncAt } = useStore();
  const { tPlain } = useI18n();
  const isAdmin = activeRole === "admin";

  const [activePreset, setActivePreset] = useState<DatePreset>("today");
  const [startDate, setStartDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(() => format(new Date(), "yyyy-MM-dd"));

  const shopItems = items.filter((i) => i.shopId === activeShopId);
  const shopSales = sales.filter((s) => s.shopId === activeShopId);

  const itemById = useMemo(() => {
    const map = new Map(items.map((i) => [i.id, i]));
    return map;
  }, [items]);

  const betweenSyncSummary = useMemo(
    () => computeBetweenSyncSummary(sales, items, lastSyncAt, activeShopId),
    [sales, items, lastSyncAt, activeShopId]
  );

  const totalStock = shopItems.reduce((acc, item) => acc + item.stockQuantity, 0);
  const totalValue = shopItems.reduce(
    (acc, item) => acc + (item.basePrice || item.price || 0) * item.stockQuantity,
    0
  );
  const totalRevenue = shopSales.reduce((acc, sale) => acc + sale.totalAmount, 0);
  const totalItemsSold = shopSales.reduce(
    (acc, sale) => acc + sale.items.reduce((sum, item) => sum + item.quantity, 0),
    0
  );
  const totalEstimatedProfit = shopSales.reduce((acc, sale) => {
    return (
      acc +
      sale.items.reduce((sum, sold) => {
        const unitCost =
          typeof sold.costAtSale === "number"
            ? sold.costAtSale
            : itemById.get(sold.itemId)?.costPrice ?? 0;
        return sum + (sold.priceAtSale - unitCost) * sold.quantity;
      }, 0)
    );
  }, 0);

  const recentSales = [...shopSales].sort((a, b) => b.date - a.date).slice(0, 8);

  const applyPreset = (preset: Exclude<DatePreset, "custom">) => {
    const today = new Date();
    const todayStr = format(today, "yyyy-MM-dd");
    setActivePreset(preset);

    if (preset === "today") {
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === "7d") {
      setStartDate(format(subDays(today, 6), "yyyy-MM-dd"));
      setEndDate(todayStr);
    } else if (preset === "30d") {
      setStartDate(format(subDays(today, 29), "yyyy-MM-dd"));
      setEndDate(todayStr);
    } else if (preset === "all") {
      if (shopSales.length > 0) {
        const earliest = Math.min(...shopSales.map((s) => s.date));
        setStartDate(format(new Date(earliest), "yyyy-MM-dd"));
      } else {
        setStartDate(todayStr);
      }
      setEndDate(todayStr);
    }
  };

  const dateRangeInvalid = useMemo(() => {
    if (activePreset === "all") return false;
    try {
      const start = startOfDay(parseISO(startDate)).getTime();
      const end = endOfDay(parseISO(endDate)).getTime();
      return Number.isNaN(start) || Number.isNaN(end) || start > end;
    } catch {
      return true;
    }
  }, [activePreset, startDate, endDate]);

  const { reportBreakdown, periodUnits, periodRevenue, periodProfit } = useMemo(() => {
    if (dateRangeInvalid) {
      return { reportBreakdown: [], periodUnits: 0, periodRevenue: 0, periodProfit: 0 };
    }
    try {
      const filteredSales =
        activePreset === "all"
          ? shopSales
          : (() => {
              const start = startOfDay(parseISO(startDate)).getTime();
              const end = endOfDay(parseISO(endDate)).getTime();
              return shopSales.filter((s) => s.date >= start && s.date <= end);
            })();

      const itemMap: Record<
        string,
        { quantity: number; revenue: number; profit: number }
      > = {};

      let units = 0;
      let rev = 0;
      let prof = 0;

      filteredSales.forEach((sale) => {
        sale.items.forEach((item) => {
          if (!itemMap[item.itemId]) {
            itemMap[item.itemId] = { quantity: 0, revenue: 0, profit: 0 };
          }
          const lineRevenue = item.priceAtSale * item.quantity;
          const unitCost =
            typeof item.costAtSale === "number"
              ? item.costAtSale
              : itemById.get(item.itemId)?.costPrice ?? 0;
          const lineProfit = (item.priceAtSale - unitCost) * item.quantity;

          itemMap[item.itemId].quantity += item.quantity;
          itemMap[item.itemId].revenue += lineRevenue;
          itemMap[item.itemId].profit += lineProfit;

          units += item.quantity;
          rev += lineRevenue;
          prof += lineProfit;
        });
      });

      const breakdown = Object.keys(itemMap)
        .map((itemId) => {
          const storeItem = itemById.get(itemId);
          return {
            itemId,
            name: storeItem ? storeItem.description : tPlain("deletedItem"),
            quantity: itemMap[itemId].quantity,
            revenue: itemMap[itemId].revenue,
            profit: itemMap[itemId].profit,
          };
        })
        .sort((a, b) => b.revenue - a.revenue);

      return {
        reportBreakdown: breakdown,
        periodUnits: units,
        periodRevenue: rev,
        periodProfit: prof,
      };
    } catch {
      return { reportBreakdown: [], periodUnits: 0, periodRevenue: 0, periodProfit: 0 };
    }
  }, [activePreset, startDate, endDate, dateRangeInvalid, shopSales, itemById, tPlain]);

  if (!activeShopId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center max-w-md mx-auto">
        <BrandLogo size="lg" className="mb-6 shadow-md" />
        <h2 className="text-3xl font-serif font-bold text-[#8b8c7a] mb-2">
          <BilingualText
            k="welcomeTitle"
            align="center"
            secondaryClassName="text-base font-sans mt-1"
          />
        </h2>
        <div className="text-[#8b8c7a] opacity-80 mb-6">
          <BilingualText k="welcomeDesc" align="center" />
        </div>
        <Link
          to="/settings"
          className="min-h-[48px] inline-flex items-center gap-2 bg-[#8b8c7a] hover:bg-[#7a7b6a] active:scale-[0.98] text-white font-semibold px-6 py-3 rounded-full transition-all shadow-sm"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <BilingualText
            k="addFirstShop"
            secondaryClassName="text-white/80 opacity-100"
          />
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full space-y-5 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#8b8c7a]">
          <BilingualText
            k="dashboardOverview"
            secondaryClassName="text-sm font-sans"
          />
        </h2>

        {/* Compact Between-Sync Sales Summary Strip */}
        <Link
          to="/sync"
          className="bg-white hover:bg-[#fcfaf7] border border-[#ede9e1] rounded-2xl px-4 py-2.5 flex items-center justify-between sm:justify-end gap-4 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <RefreshCw className="w-4 h-4 text-[#c48d70] shrink-0" />
            <BilingualText
              k="betweenSyncSummary"
              primaryClassName="text-xs font-bold text-[#4a443f]"
              secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60"
            />
          </div>
          <div className="text-right tabular-nums shrink-0">
            <p className="text-xs sm:text-sm font-bold text-[#c48d70]">
              {formatETB(betweenSyncSummary.totalRevenue)}
            </p>
            <p className="text-[10px] font-bold text-[#8b8c7a]">
              {betweenSyncSummary.transactionCount} · {betweenSyncSummary.totalUnitsSold}{" "}
              {tPlain("unitsLower")}
            </p>
          </div>
        </Link>
      </div>

      <div
        className={cn(
          "grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-5",
          isAdmin ? "xl:grid-cols-6" : "xl:grid-cols-5"
        )}
      >
        <StatCard titleKey="totalStockItems" value={totalStock.toString()} />
        <StatCard titleKey="inventoryValue" value={formatETB(totalValue)} isCurrency />
        <StatCard titleKey="salesCount" value={shopSales.length.toString()} />
        <StatCard titleKey="totalSoldItems" value={totalItemsSold.toString()} />
        <StatCard titleKey="totalRevenue" value={formatETB(totalRevenue)} isCurrency />
        {isAdmin && (
          <StatCard
            titleKey="estimatedProfit"
            value={formatETB(totalEstimatedProfit)}
            isCurrency
            valueClassName={
              totalEstimatedProfit < 0 ? "text-red-600" : "text-[#4a443f]"
            }
          />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-[#ede9e1] p-4 sm:p-8 flex flex-col h-full max-h-[560px]">
          <h3 className="font-serif text-xl font-bold text-[#4a443f] mb-5 shrink-0">
            <BilingualText
              k="recentTransactions"
              secondaryClassName="text-xs font-sans"
            />
          </h3>
          {recentSales.length > 0 ? (
            <div className="space-y-3.5 overflow-y-auto pr-2 pb-2">
              {recentSales.map((sale) => {
                const totalUnits = sale.items.reduce(
                  (sum, item) => sum + item.quantity,
                  0
                );
                return (
                  <div
                    key={sale.id}
                    className="flex items-center justify-between p-4 rounded-2xl bg-[#fcfaf7] border border-[#ede9e1] hover:bg-[#f5f2ed] transition-colors"
                  >
                    <div className="flex flex-col">
                      <span className="font-bold text-[#4a443f] text-sm tabular-nums">
                        {tPlain("saleLabel")} #{sale.id.slice(0, 8)}
                      </span>
                      <span className="text-xs text-[#8b8c7a] mt-1 pr-2">
                        {format(sale.date, "MMM dd, yyyy - h:mm a")}
                      </span>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-serif font-bold text-[#c48d70]">
                        {formatETB(sale.totalAmount)}
                      </div>
                      <div className="text-[10px] uppercase tracking-widest font-bold text-[#8b8c7a] mt-1">
                        {totalUnits} {totalUnits === 1 ? tPlain("unit") : tPlain("unitsLower")}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-[#8b8c7a] opacity-70 m-auto">
              <BilingualText k="noRecentSales" align="center" />
            </div>
          )}
        </div>

        <div className="lg:col-span-1 bg-white rounded-3xl border border-[#ede9e1] p-4 sm:p-6 flex flex-col h-full max-h-[560px]">
          <h3 className="font-serif text-xl font-bold text-[#4a443f] mb-3 shrink-0 flex items-start">
            <CalendarDays className="w-5 h-5 mr-2 mt-1 text-[#c48d70] shrink-0" />
            <BilingualText
              k="dailySalesReport"
              secondaryClassName="text-xs font-sans"
            />
          </h3>

          {/* Quick Date Range Presets */}
          <div className="grid grid-cols-4 gap-1.5 mb-3 shrink-0 bg-[#f5f2ed] p-1 rounded-xl">
            {(
              [
                { id: "today", key: "presetToday" },
                { id: "7d", key: "preset7d" },
                { id: "30d", key: "preset30d" },
                { id: "all", key: "presetAll" },
              ] as const
            ).map((preset) => (
              <button
                type="button"
                key={preset.id}
                onClick={() => applyPreset(preset.id)}
                className={cn(
                  "min-h-[40px] px-1.5 py-1 rounded-lg transition-colors flex items-center justify-center",
                  activePreset === preset.id
                    ? "bg-white text-[#4a443f] shadow-xs"
                    : "text-[#8b8c7a] hover:text-[#4a443f]"
                )}
              >
                <BilingualText
                  k={preset.key}
                  align="center"
                  primaryClassName="text-[11px] font-bold"
                  secondaryClassName="text-[9px] opacity-60 mt-0"
                />
              </button>
            ))}
          </div>

          <div className="flex space-x-3 mb-3 shrink-0">
            <div className="flex flex-col flex-1 min-w-0">
              <label className="mb-1">
                <BilingualText
                  k="startDate"
                  primaryClassName="text-[10px] font-bold text-[#8b8c7a] uppercase tracking-widest"
                  secondaryClassName="text-[9px] text-[#8b8c7a] normal-case tracking-normal mt-0"
                />
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setActivePreset("custom");
                }}
                className="bg-[#fcfaf7] border border-[#e5e1da] rounded-lg px-2 sm:px-3 py-2 text-xs text-[#4a443f] font-semibold outline-none focus:ring-1 focus:ring-[#8b8c7a] w-full"
              />
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <label className="mb-1">
                <BilingualText
                  k="endDate"
                  primaryClassName="text-[10px] font-bold text-[#8b8c7a] uppercase tracking-widest"
                  secondaryClassName="text-[9px] text-[#8b8c7a] normal-case tracking-normal mt-0"
                />
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setActivePreset("custom");
                }}
                className="bg-[#fcfaf7] border border-[#e5e1da] rounded-lg px-2 sm:px-3 py-2 text-xs text-[#4a443f] font-semibold outline-none focus:ring-1 focus:ring-[#8b8c7a] w-full"
              />
            </div>
          </div>

          {dateRangeInvalid ? (
            <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2 shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <BilingualText k="invalidDateRange" />
            </div>
          ) : (
            <div
              className={cn(
                "grid gap-2 mb-3 p-2.5 rounded-2xl bg-[#fcfaf7] border border-[#ede9e1] text-center shrink-0 tabular-nums",
                isAdmin ? "grid-cols-3" : "grid-cols-2"
              )}
            >
              <div className="min-w-0">
                <BilingualText
                  k="units"
                  align="center"
                  primaryClassName="text-[10px] font-bold uppercase text-[#8b8c7a]"
                  secondaryClassName="text-[9px] text-[#8b8c7a] normal-case mt-0"
                />
                <p className="text-xs sm:text-sm font-bold text-[#4a443f] mt-0.5 truncate">
                  {periodUnits}
                </p>
              </div>
              <div className="min-w-0">
                <BilingualText
                  k="revenue"
                  align="center"
                  primaryClassName="text-[10px] font-bold uppercase text-[#8b8c7a]"
                  secondaryClassName="text-[9px] text-[#8b8c7a] normal-case mt-0"
                />
                <p className="text-xs sm:text-sm font-bold text-[#c48d70] mt-0.5 truncate">
                  {formatETB(periodRevenue)}
                </p>
              </div>
              {isAdmin && (
                <div className="min-w-0">
                  <BilingualText
                    k="profit"
                    align="center"
                    primaryClassName="text-[10px] font-bold uppercase text-[#8b8c7a]"
                    secondaryClassName="text-[9px] text-[#8b8c7a] normal-case mt-0"
                  />
                  <p
                    className={cn(
                      "text-xs sm:text-sm font-bold mt-0.5 truncate",
                      periodProfit < 0 ? "text-red-600" : "text-[#8b8c7a]"
                    )}
                  >
                    {formatETB(periodProfit)}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex-1 overflow-y-auto pr-2 space-y-3 pb-2">
            {!dateRangeInvalid && reportBreakdown.length > 0 ? (
              reportBreakdown.map((item) => (
                <div
                  key={item.itemId}
                  className="flex flex-col p-3 rounded-2xl bg-[#fcfaf7] border border-[#ede9e1]"
                >
                  <span className="font-bold text-[#4a443f] text-sm line-clamp-1 mb-1.5">
                    {item.name}
                  </span>
                  <div className="flex justify-between items-center gap-2 text-xs tabular-nums flex-wrap">
                    <span className="text-[#8b8c7a] font-bold uppercase tracking-wider">
                      {item.quantity} {tPlain("sold")}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#c48d70]">
                        {formatETB(item.revenue)}
                      </span>
                      {isAdmin && (
                        <span
                          className={cn(
                            "text-[11px] font-semibold",
                            item.profit < 0 ? "text-red-600" : "text-[#8b8c7a]"
                          )}
                        >
                          ({formatETB(item.profit, { signed: true })})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : !dateRangeInvalid ? (
              <div className="text-center py-8 text-[#8b8c7a] opacity-65 italic text-sm m-auto">
                <BilingualText k="noItemsSoldPeriod" align="center" />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  titleKey,
  value,
  isCurrency = false,
  valueClassName,
}: {
  titleKey: TranslationKey;
  value: string;
  isCurrency?: boolean;
  valueClassName?: string;
}) {
  return (
    <div className="bg-white p-4 sm:p-5 rounded-3xl border border-[#ede9e1] flex flex-col justify-between gap-2">
      <BilingualText
        k={titleKey}
        primaryClassName="text-[11px] font-bold text-[#c48d70] uppercase tracking-wider"
        secondaryClassName="text-[10px] text-[#8b8c7a] opacity-65 normal-case tracking-normal"
      />
      <h3
        className={cn(
          "font-serif font-bold text-[#4a443f] tabular-nums leading-tight break-words",
          isCurrency ? "text-lg sm:text-xl" : "text-2xl sm:text-3xl",
          valueClassName
        )}
      >
        {value}
      </h3>
    </div>
  );
}

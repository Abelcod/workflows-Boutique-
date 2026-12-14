import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore, Item } from "../store";
import { notifyPostSaleStockAlerts } from "../notifications/deviceNotifications";
import {
  Search,
  ShoppingCart,
  X,
  Plus,
  Minus,
  CreditCard,
  Receipt,
  Image as ImageIcon,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { BilingualText } from "../components/BilingualText";
import { useI18n } from "../i18n";
import { cn, formatETB } from "../utils";

interface CartItem extends Item {
  cartQuantity: number;
  salePrice: number;
}

export function POS() {
  const navigate = useNavigate();
  const { items, categories, activeShopId, activeRole, addSale } = useStore();
  const isAdmin = activeRole === "admin";
  const { tPlain, formatCategory } = useI18n();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showInvoice, setShowInvoice] = useState(false);
  const [lastSaleId, setLastSaleId] = useState("");
  const [lastSaleItems, setLastSaleItems] = useState<CartItem[]>([]);
  const [lastSaleTotal, setLastSaleTotal] = useState(0);
  const [mobileTab, setMobileTab] = useState<"products" | "cart">("products");

  // Numpad State
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [tempPrice, setTempPrice] = useState("");

  useEffect(() => {
    setCart([]);
    setEditingPriceId(null);
    setShowInvoice(false);
    setMobileTab("products");
    setSelectedCategory("all");
  }, [activeShopId]);

  const shopItems = items.filter(
    (i) => i.shopId === activeShopId && i.stockQuantity > 0
  );

  const filteredItems = shopItems.filter((item) => {
    const matchesSearch =
      item.description.toLowerCase().includes(search.toLowerCase()) ||
      item.itemNumber.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" || item.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const addToCart = (item: Item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        if (existing.cartQuantity >= item.stockQuantity) return prev;
        return prev.map((i) =>
          i.id === item.id ? { ...i, cartQuantity: i.cartQuantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          ...item,
          cartQuantity: 1,
          salePrice: item.basePrice || item.price || 0,
        },
      ];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newQ = item.cartQuantity + delta;
          if (newQ > 0 && newQ <= item.stockQuantity) {
            return { ...item, cartQuantity: newQ };
          }
        }
        return item;
      })
    );
  };

  const updateSalePrice = (id: string, newPrice: string) => {
    const parsed = parseFloat(newPrice);
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            salePrice: Number.isNaN(parsed) || parsed < 0 ? 0 : parsed,
          };
        }
        return item;
      })
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const openNumpad = (id: string, currentPrice: number) => {
    setEditingPriceId(id);
    setTempPrice(currentPrice.toString());
  };

  const handleNumpadInput = (val: string) => {
    if (val === "DEL") {
      setTempPrice((prev) => prev.slice(0, -1));
    } else if (val === "C") {
      setTempPrice("");
    } else if (val === ".") {
      setTempPrice((prev) => {
        if (prev.includes(".")) return prev;
        return prev === "" ? "0." : prev + ".";
      });
    } else {
      setTempPrice((prev) => {
        if (prev.includes(".")) {
          const [, dec] = prev.split(".");
          if (dec && dec.length >= 2) return prev;
        }
        return prev === "0" ? val : prev + val;
      });
    }
  };

  const applyNumpadPrice = () => {
    if (editingPriceId) {
      updateSalePrice(editingPriceId, tempPrice || "0");
      setEditingPriceId(null);
    }
  };

  const editingItem = editingPriceId
    ? cart.find((i) => i.id === editingPriceId) ?? null
    : null;
  const parsedTempPrice = parseFloat(tempPrice || "0");

  const getPriceWarning = (
    item: Pick<Item, "costPrice" | "basePrice" | "price">,
    price: number
  ) => {
    const cost = item.costPrice ?? 0;
    const base = item.basePrice ?? item.price ?? 0;
    if (isAdmin && price < cost) {
      return {
        level: "cost" as const,
        en: `Below cost (${formatETB(cost)})`,
        am: `ከመግዣ ዋጋ በታች (${formatETB(cost)})`,
        detailEn: `Below cost price (${formatETB(cost)}) — selling at a loss`,
        detailAm: `ከመግዣ ዋጋ በታች (${formatETB(cost)}) — በኪሳራ መሸጥ`,
      };
    }
    if (price < base) {
      return {
        level: "base" as const,
        en: `Below base (${formatETB(base)})`,
        am: `ከዝቅተኛ ዋጋ በታች (${formatETB(base)})`,
        detailEn: `Below minimum base price (${formatETB(base)})`,
        detailAm: `ከዝቅተኛ መሸጫ ዋጋ በታች (${formatETB(base)})`,
      };
    }
    return null;
  };

  const total = cart.reduce(
    (acc, item) => acc + item.salePrice * item.cartQuantity,
    0
  );
  const totalCartUnits = cart.reduce((a, c) => a + c.cartQuantity, 0);

  const handleCheckout = () => {
    if (!activeShopId || cart.length === 0) return;

    const saleItems = cart.map((item) => ({
      itemId: item.id,
      quantity: item.cartQuantity,
      priceAtSale: item.salePrice,
      costAtSale: item.costPrice ?? 0,
    }));

    const createdSaleId = addSale({
      shopId: activeShopId,
      customerId: null,
      items: saleItems,
      totalAmount: total,
    });

    // Check newly deducted inventory levels for Low Stock / Out-of-Stock device alert
    const latestState = useStore.getState();
    notifyPostSaleStockAlerts({
      soldItemIds: saleItems.map((si) => si.itemId),
      updatedItems: latestState.items,
      prefs: latestState.notificationPrefs,
      languageMode: latestState.languageMode,
      singleLanguage: latestState.singleLanguage,
      onRouteNavigate: (route) => navigate(route),
    });

    setLastSaleId(createdSaleId);
    setLastSaleItems([...cart]);
    setLastSaleTotal(total);
    setCart([]);
    setShowInvoice(true);
  };

  const resetPOS = () => {
    setCart([]);
    setShowInvoice(false);
    setSearch("");
    setMobileTab("products");
  };

  if (!activeShopId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center max-w-md mx-auto py-16">
        <ShoppingCart className="w-12 h-12 text-[#8b8c7a] opacity-40 mb-4" />
        <h3 className="font-serif text-2xl font-bold text-[#8b8c7a] mb-2">
          <BilingualText
            k="noShopSelected"
            align="center"
            secondaryClassName="text-sm font-sans"
          />
        </h3>
        <div className="text-sm text-[#8b8c7a] opacity-80 mb-6">
          <BilingualText k="posEmptyShopDesc" align="center" />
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

  if (showInvoice) {
    return (
      <div className="max-w-md mx-auto bg-white p-8 sm:p-10 rounded-3xl border border-[#ede9e1] text-center shadow-sm mt-6 sm:mt-10">
        <div className="w-16 h-16 bg-[#f5f2ed] rounded-full flex items-center justify-center mx-auto mb-6">
          <Receipt className="w-8 h-8 text-[#c48d70]" />
        </div>
        <h2 className="font-serif text-3xl font-bold text-[#8b8c7a] mb-2">
          <BilingualText
            k="salesRecorded"
            align="center"
            secondaryClassName="text-sm font-sans"
          />
        </h2>
        <p className="text-[#8b8c7a] mb-8 text-xs uppercase tracking-widest font-bold tabular-nums">
          {tPlain("saleLabel")} #{lastSaleId.slice(0, 8)}
        </p>

        <div className="border-t border-b border-dashed border-[#e5e1da] py-6 mb-8 text-left space-y-3">
          {lastSaleItems.map((item) => (
            <div
              key={item.id}
              className="flex justify-between gap-3 text-sm text-[#4a443f]"
            >
              <span className="font-medium">
                {item.cartQuantity}x {item.description}
              </span>
              <span className="font-bold tabular-nums shrink-0">
                {formatETB(item.salePrice * item.cartQuantity)}
              </span>
            </div>
          ))}
          <div className="flex justify-between items-center mt-6 pt-6 border-t border-[#ede9e1] font-bold text-lg text-[#4a443f]">
            <BilingualText k="total" secondaryClassName="text-xs font-sans" />
            <span className="tabular-nums text-[#c48d70]">
              {formatETB(lastSaleTotal)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={resetPOS}
          className="w-full min-h-[52px] py-3 bg-[#8b8c7a] text-white rounded-full font-bold hover:bg-[#7a7b6a] active:scale-[0.98] transition-all flex items-center justify-center"
        >
          <BilingualText
            k="recordAnotherSale"
            align="center"
            secondaryClassName="text-white/80 opacity-100"
          />
        </button>
      </div>
    );
  }

  const editingWarning =
    editingItem && !Number.isNaN(parsedTempPrice)
      ? getPriceWarning(editingItem, parsedTempPrice)
      : null;

  return (
    <div className="w-full flex flex-col flex-1 min-h-0">
      {/* Mobile Tab Toggle */}
      <div className="lg:hidden flex bg-[#f5f2ed] p-1 rounded-2xl mb-3 border border-[#e5e1da] shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab("products")}
          className={cn(
            "flex-1 min-h-[46px] py-1.5 text-sm font-bold rounded-xl transition-all flex items-center justify-center",
            mobileTab === "products"
              ? "bg-white text-[#4a443f] shadow-sm"
              : "text-[#8b8c7a]"
          )}
        >
          <BilingualText
            k="productsTab"
            align="center"
            secondaryClassName="text-[10px]"
          />
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("cart")}
          className={cn(
            "flex-1 min-h-[46px] py-1.5 text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2",
            mobileTab === "cart"
              ? "bg-white text-[#4a443f] shadow-sm"
              : "text-[#8b8c7a]"
          )}
        >
          <BilingualText
            k="cartTab"
            align="center"
            secondaryClassName="text-[10px]"
          />
          {cart.length > 0 && (
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider tabular-nums",
                mobileTab === "cart"
                  ? "bg-[#c48d70] text-white"
                  : "bg-[#e5e1da] text-[#8b8c7a]"
              )}
            >
              {totalCartUnits}
            </span>
          )}
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        {/* Products Section */}
        <div
          className={cn(
            "flex-1 flex-col bg-white rounded-3xl border border-[#ede9e1] overflow-hidden",
            mobileTab === "products" ? "flex" : "hidden lg:flex"
          )}
        >
          <div className="p-3.5 sm:p-5 border-b border-[#ede9e1] bg-[#fcfaf7] space-y-2.5 shrink-0">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 sm:pl-4 flex items-center pointer-events-none">
                <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#8b8c7a]" />
              </span>
              <input
                type="text"
                placeholder={tPlain("searchPosPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full min-h-[44px] pl-10 sm:pl-11 pr-4 py-2.5 bg-white border border-[#e5e1da] rounded-full text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a] text-[#4a443f]"
              />
            </div>

            {categories.length > 0 && (
              <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar py-1 -mx-1 px-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={cn(
                    "shrink-0 min-h-[42px] px-3.5 py-1.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-colors flex flex-col items-center justify-center leading-tight",
                    selectedCategory === "all"
                      ? "bg-[#8b8c7a] text-white shadow-xs"
                      : "bg-white border border-[#e5e1da] text-[#8b8c7a] hover:bg-[#f5f2ed]"
                  )}
                >
                  <BilingualText
                    en={`All (${shopItems.length})`}
                    am={`ሁሉም (${shopItems.length})`}
                    align="center"
                    primaryClassName="leading-tight"
                    secondaryClassName={cn(
                      "text-[9.5px] mt-0.5 leading-tight",
                      selectedCategory === "all"
                        ? "text-white/80 opacity-100"
                        : "opacity-60"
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
                        "shrink-0 min-h-[42px] px-3.5 py-1.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-colors flex flex-col items-center justify-center leading-tight",
                        active
                          ? "bg-[#8b8c7a] text-white shadow-xs"
                          : "bg-white border border-[#e5e1da] text-[#8b8c7a] hover:bg-[#f5f2ed]"
                      )}
                    >
                      <span className="leading-tight">{catPair.primary}</span>
                      {catPair.secondary && (
                        <span
                          className={cn(
                            "text-[9.5px] font-normal mt-0.5 leading-tight",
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
            )}
          </div>

          <div className="flex-1 p-3.5 lg:p-6 overflow-y-auto">
            <div className={cn("grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-5", cart.length > 0 ? "pb-20 lg:pb-0" : "pb-4 lg:pb-0")}>
              {filteredItems.map((item) => {
                const inCart = cart.find((c) => c.id === item.id);
                const maxedOut = inCart
                  ? inCart.cartQuantity >= item.stockQuantity
                  : false;

                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => addToCart(item)}
                    disabled={maxedOut}
                    className={cn(
                      "flex flex-col text-left group bg-white border rounded-3xl overflow-hidden transition-all active:scale-95",
                      maxedOut
                        ? "border-[#ede9e1] opacity-60 cursor-not-allowed"
                        : inCart
                        ? "border-[#c48d70] shadow-sm"
                        : "border-[#ede9e1] hover:border-[#c48d70] hover:shadow-sm"
                    )}
                  >
                    <div className="h-24 md:h-32 bg-[#f5f2ed] w-full overflow-hidden flex items-center justify-center p-2 relative">
                      {item.photoUrl ? (
                        <img
                          src={item.photoUrl}
                          alt={item.description}
                          className="w-auto h-full object-contain rounded drop-shadow-sm"
                        />
                      ) : (
                        <div className="w-12 h-16 md:w-16 md:h-20 bg-[#e5e1da] rounded shadow-sm border border-white flex items-center justify-center">
                          <ImageIcon className="w-5 h-5 md:w-6 md:h-6 text-[#8b8c7a]/30" />
                        </div>
                      )}
                      <span className="absolute top-2 left-2 bg-white/90 backdrop-blur px-1.5 py-0.5 rounded text-[9px] md:text-[10px] font-bold uppercase tracking-wider text-[#4a443f] shadow-sm tabular-nums">
                        {item.itemNumber}
                      </span>
                      {inCart && (
                        <span className="absolute top-2 right-2 bg-[#c48d70] text-white px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums shadow-sm">
                          {inCart.cartQuantity}
                        </span>
                      )}
                    </div>
                    <div className="p-3 md:p-4 flex-1 flex flex-col justify-between w-full">
                      <h3 className="font-serif font-bold text-xs md:text-sm text-[#4a443f] line-clamp-2 mb-2">
                        {item.description}
                      </h3>
                      <div className="flex flex-col gap-1 text-xs tabular-nums">
                        <span className="font-bold text-[#c48d70]">
                          {formatETB(item.basePrice || item.price || 0)}
                        </span>
                        <span className="text-[#8b8c7a] text-[10px] uppercase tracking-wider font-bold bg-[#f5f2ed] px-1.5 py-0.5 rounded self-start">
                          {tPlain("qty")}: {item.stockQuantity}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
              {filteredItems.length === 0 && (
                <div className="col-span-full py-10 text-center text-[#8b8c7a] opacity-65 italic text-sm">
                  <BilingualText k="noPosMatch" align="center" />
                </div>
              )}
            </div>
          </div>

          {/* Mobile Fast-Checkout Footer inside Products Tab */}
          <div className="lg:hidden fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-3.5 right-3.5 z-20 pointer-events-none">
            {cart.length > 0 && mobileTab === "products" && (
              <div className="pointer-events-auto shadow-2xl rounded-full">
                <button
                  type="button"
                  onClick={() => setMobileTab("cart")}
                  className="w-full min-h-[52px] flex items-center justify-between px-4 py-3 bg-[#8b8c7a] text-white rounded-full font-bold active:scale-[0.98] transition-all"
                >
                  <div className="flex items-center space-x-3">
                    <div className="bg-white/20 w-8 h-8 rounded-full flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-4 h-4" />
                    </div>
                    <span className="tabular-nums text-sm">
                      {totalCartUnits} {tPlain("items")}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 tabular-nums text-sm">
                    <span>{formatETB(total)}</span>
                    <span>→</span>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Cart Section */}
        <div
          className={cn(
            "w-full lg:w-[400px] flex-col bg-white rounded-3xl border border-[#ede9e1] overflow-hidden flex-shrink-0 h-full",
            mobileTab === "cart" ? "flex" : "hidden lg:flex"
          )}
        >
          <div className="p-4 lg:p-6 bg-[#fcfaf7] border-b border-[#ede9e1] flex items-center justify-between">
            <h3 className="font-serif font-bold text-lg lg:text-xl text-[#8b8c7a] flex items-center">
              <ShoppingCart className="w-5 h-5 mr-3 text-[#c48d70] shrink-0" />
              <BilingualText
                k="salesToRecord"
                secondaryClassName="text-xs font-sans"
              />
            </h3>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="min-h-[40px] px-3 text-xs font-bold text-[#8b8c7a] hover:text-red-600 rounded-full hover:bg-red-50 transition-colors"
              >
                <BilingualText k="clear" align="center" secondaryClassName="text-[9px]" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-3 pb-24 lg:pb-6">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-[#8b8c7a] opacity-60 gap-2">
                <ShoppingCart className="w-12 h-12 mb-2" />
                <BilingualText
                  k="cartEmptyTitle"
                  align="center"
                  primaryClassName="italic text-sm font-medium"
                  secondaryClassName="text-xs not-italic"
                />
                <BilingualText
                  k="cartEmptyHint"
                  align="center"
                  primaryClassName="italic text-xs"
                  secondaryClassName="text-[11px] not-italic"
                />
              </div>
            ) : (
              cart.map((item) => {
                const warning = getPriceWarning(item, item.salePrice);

                return (
                  <div
                    key={item.id}
                    className={cn(
                      "flex flex-col gap-2 bg-[#fcfaf7] border p-3 rounded-2xl relative",
                      warning?.level === "cost"
                        ? "border-red-300 bg-red-50/40"
                        : warning?.level === "base"
                        ? "border-amber-300 bg-amber-50/40"
                        : "border-[#e5e1da]"
                    )}
                  >
                    <div className="flex gap-3 items-center">
                      <div className="w-14 h-14 bg-white rounded-xl overflow-hidden flex-shrink-0 p-1 border border-[#e5e1da]">
                        {item.photoUrl ? (
                          <img
                            src={item.photoUrl}
                            alt={item.description}
                            className="w-full h-full object-contain rounded"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ImageIcon className="w-5 h-5 text-[#8b8c7a]/30" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 flex flex-col min-w-0">
                        <div className="flex justify-between items-start mb-1.5">
                          <span className="text-xs lg:text-sm font-serif font-bold leading-tight truncate text-[#4a443f] pr-8">
                            {item.description}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            aria-label={`Remove ${item.description}`}
                            className="absolute top-1.5 right-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#8b8c7a] hover:text-red-500 rounded-full hover:bg-white transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex justify-between items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openNumpad(item.id, item.salePrice)}
                            className={cn(
                              "min-h-[38px] flex items-center bg-white border px-2.5 py-1 rounded-xl active:bg-[#f5f2ed] transition-colors shadow-sm tabular-nums text-xs sm:text-sm font-bold",
                              warning?.level === "cost"
                                ? "border-red-300 text-red-600"
                                : warning?.level === "base"
                                ? "border-amber-300 text-amber-700"
                                : "border-[#e5e1da] text-[#c48d70]"
                            )}
                          >
                            {formatETB(item.salePrice)}
                          </button>

                          <div className="flex items-center bg-white border border-[#e5e1da] rounded-full px-1 py-0.5 shadow-sm shrink-0">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, -1)}
                              aria-label="Decrease quantity"
                              className="min-w-[34px] min-h-[34px] flex items-center justify-center text-[#8b8c7a] hover:text-[#c48d70] active:bg-[#f5f2ed] rounded-full disabled:opacity-30 transition-colors"
                              disabled={item.cartQuantity <= 1}
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-bold w-6 text-center text-[#4a443f] tabular-nums">
                              {item.cartQuantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, 1)}
                              aria-label="Increase quantity"
                              className="min-w-[34px] min-h-[34px] flex items-center justify-center text-[#8b8c7a] hover:text-[#c48d70] active:bg-[#f5f2ed] rounded-full disabled:opacity-30 transition-colors"
                              disabled={item.cartQuantity >= item.stockQuantity}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {warning && (
                      <div
                        className={cn(
                          "flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1.5 rounded-xl",
                          warning.level === "cost"
                            ? "bg-red-100/80 text-red-700"
                            : "bg-amber-100/80 text-amber-800"
                        )}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <BilingualText en={warning.en} am={warning.am} />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="p-4 lg:p-6 bg-[#fcfaf7] border-t border-[#ede9e1] space-y-4 shrink-0">
            <div className="flex justify-between text-lg lg:text-xl font-serif font-bold text-[#4a443f] items-center gap-2">
              <BilingualText
                k="totalSales"
                secondaryClassName="text-xs font-sans"
              />
              <span className="text-[#c48d70] tabular-nums text-right">
                {formatETB(total)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              disabled={cart.length === 0}
              className="w-full min-h-[52px] flex items-center justify-center space-x-2.5 py-3 bg-[#8b8c7a] hover:bg-[#7a7b6a] disabled:bg-[#e5e1da] disabled:text-[#8b8c7a] disabled:cursor-not-allowed text-white rounded-full font-bold active:scale-[0.98] transition-all shadow-sm"
            >
              <CreditCard className="w-5 h-5 shrink-0" />
              <BilingualText
                k="recordIntoSystem"
                secondaryClassName={cn(
                  "text-[11px]",
                  cart.length === 0 ? "opacity-60" : "text-white/80 opacity-100"
                )}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Numpad Modal Overlay */}
      {editingPriceId && editingItem && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[#4a443f]/40 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingPriceId(null);
          }}
        >
          <div className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#ede9e1] overflow-hidden flex flex-col animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-0 sm:zoom-in-95">
            <div className="p-5 border-b border-[#ede9e1] bg-[#fcfaf7] flex justify-between items-center shrink-0">
              <div className="min-w-0 pr-2">
                <h4 className="font-serif font-bold text-lg text-[#4a443f]">
                  <BilingualText
                    k="editSalePrice"
                    secondaryClassName="text-xs font-sans"
                  />
                </h4>
                <p className="text-xs text-[#8b8c7a] truncate tabular-nums mt-1">
                  {isAdmin && (
                    <>
                      {tPlain("cost")}: {formatETB(editingItem.costPrice ?? 0)} ·{" "}
                    </>
                  )}
                  {tPlain("base")}:{" "}
                  {formatETB(editingItem.basePrice ?? editingItem.price ?? 0)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPriceId(null)}
                aria-label="Close price editor"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-white rounded-full border border-[#e5e1da] text-[#8b8c7a] active:bg-[#f5f2ed] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 bg-white text-center border-b border-[#ede9e1] shrink-0 space-y-3">
              <div className="flex items-center justify-center gap-3">
                <div className="text-3xl font-bold text-[#c48d70] font-serif tracking-tight flex items-baseline justify-center tabular-nums">
                  <span className="text-lg opacity-60 mr-1.5 font-sans font-bold">
                    ETB
                  </span>
                  {tempPrice || "0"}
                </div>
                <button
                  type="button"
                  onClick={() => handleNumpadInput("C")}
                  aria-label={tPlain("clear")}
                  title={tPlain("clear")}
                  className="min-w-[36px] min-h-[36px] px-2.5 rounded-full bg-[#f5f2ed] hover:bg-[#e5e1da] text-xs font-bold text-[#8b8c7a] inline-flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{tPlain("clear").split(" / ")[0]}</span>
                </button>
              </div>

              {editingWarning && (
                <div
                  className={cn(
                    "px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 text-left",
                    editingWarning.level === "cost"
                      ? "bg-red-50 border border-red-200 text-red-700"
                      : "bg-amber-50 border border-amber-200 text-amber-800"
                  )}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <BilingualText
                    en={editingWarning.detailEn}
                    am={editingWarning.detailAm}
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-0 bg-[#f5f2ed] flex-1 min-h-[270px]">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "DEL"].map(
                (key) => (
                  <button
                    type="button"
                    key={key}
                    onClick={() => handleNumpadInput(key)}
                    className={cn(
                      "py-4 sm:py-5 border-b border-r border-[#e5e1da] text-2xl font-bold transition-colors active:bg-[#e5e1da]",
                      key === "." || key === "DEL"
                        ? "text-[#8b8c7a] bg-white"
                        : "text-[#4a443f] bg-[#fcfaf7]",
                      "[&:nth-child(3n)]:border-r-0"
                    )}
                  >
                    {key === "DEL" ? "⌫" : key}
                  </button>
                )
              )}
            </div>

            <div className="p-4 bg-white shrink-0 shadow-[0_-4px_15px_rgba(0,0,0,0.02)]">
              <button
                type="button"
                onClick={applyNumpadPrice}
                className="w-full min-h-[52px] py-3 bg-[#c48d70] text-white rounded-2xl font-bold active:bg-[#a9755b] active:scale-[0.98] transition-all text-base shadow-sm flex items-center justify-center"
              >
                <BilingualText
                  k="applyPrice"
                  align="center"
                  secondaryClassName="text-white/85 opacity-100"
                />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

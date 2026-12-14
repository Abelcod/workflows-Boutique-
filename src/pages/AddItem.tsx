import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useStore } from "../store";
import { Camera, Image as ImageIcon, ArrowLeft, AlertCircle, AlertTriangle } from "lucide-react";
import { BilingualText } from "../components/BilingualText";
import { TranslationKey, useI18n } from "../i18n";
import { compressImage, formatETB } from "../utils";

export function AddItem() {
  const navigate = useNavigate();
  const { categories, activeShopId, activeRole, addItem } = useStore();
  const isAdmin = activeRole === "admin";
  const { tPlain, formatCategoryPlain } = useI18n();

  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [stock, setStock] = useState("1");
  const [isProcessingImg, setIsProcessingImg] = useState(false);
  const [formErrorKey, setFormErrorKey] = useState<TranslationKey | null>(null);

  const parsedCost = isAdmin ? parseFloat(costPrice) : 0;
  const parsedBase = parseFloat(basePrice);
  const showMarginWarning =
    isAdmin &&
    costPrice !== "" &&
    basePrice !== "" &&
    !Number.isNaN(parsedCost) &&
    !Number.isNaN(parsedBase) &&
    parsedBase < parsedCost;

  const handleImageCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessingImg(true);
      setFormErrorKey(null);
      const compressedBase64 = await compressImage(file, 800, 800, 0.7);
      setPhotoUrl(compressedBase64);
    } catch (err) {
      console.error("Error processing image:", err);
      setFormErrorKey("errImageProcess");
    } finally {
      setIsProcessingImg(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShopId) {
      setFormErrorKey("errNoShop");
      return;
    }
    if (!categoryId) {
      setFormErrorKey("errSelectCategory");
      return;
    }
    const trimmedDesc = description.trim();
    const parsedStock = parseInt(stock, 10);

    if (!trimmedDesc || (isAdmin && costPrice === "") || basePrice === "" || stock === "") {
      setFormErrorKey("errRequiredFields");
      return;
    }
    if (
      (isAdmin && (Number.isNaN(parsedCost) || parsedCost < 0)) ||
      Number.isNaN(parsedBase) ||
      parsedBase < 0
    ) {
      setFormErrorKey("errInvalidPrices");
      return;
    }
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      setFormErrorKey("errInvalidStock");
      return;
    }

    addItem({
      shopId: activeShopId,
      categoryId,
      description: trimmedDesc,
      costPrice: isAdmin ? parsedCost : 0,
      basePrice: parsedBase,
      stockQuantity: parsedStock,
      photoUrl,
    });

    navigate("/inventory");
  };

  if (!activeShopId) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-5">
        <div className="text-[#8b8c7a] font-medium">
          <BilingualText k="addItemNeedShop" align="center" />
        </div>
        <Link
          to="/settings"
          className="min-h-[48px] inline-flex items-center px-6 py-3 rounded-full bg-[#8b8c7a] text-white font-semibold"
        >
          <BilingualText
            k="goToSettings"
            secondaryClassName="text-white/80 opacity-100"
          />
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 pb-8">
      <div className="flex items-center space-x-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label={tPlain("goBack")}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-white border border-[#e5e1da] rounded-full hover:bg-[#fcfaf7] transition-colors shrink-0"
        >
          <ArrowLeft className="w-5 h-5 text-[#8b8c7a]" />
        </button>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#8b8c7a]">
          <BilingualText
            k="registerNewItem"
            secondaryClassName="text-sm font-sans"
          />
        </h2>
      </div>

      {!isAdmin && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
          <BilingualText k="salesEditNotice" />
        </div>
      )}

      {formErrorKey && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <BilingualText k={formErrorKey} />
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#ede9e1] rounded-3xl overflow-hidden shadow-sm"
      >
        {/* Photo Section */}
        <div className="bg-[#fcfaf7] p-4 sm:p-8 flex flex-col items-center justify-center border-b border-[#ede9e1]">
          <div className="w-48 h-48 sm:w-64 sm:h-64 rounded-2xl bg-[#f5f2ed] border-2 border-dashed border-[#e5e1da] flex items-center justify-center relative overflow-hidden mb-6 group">
            {photoUrl ? (
              <img src={photoUrl} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center p-4">
                <ImageIcon className="w-12 h-12 text-[#8b8c7a] opacity-30 mx-auto mb-2" />
                <BilingualText
                  k="noImage"
                  align="center"
                  primaryClassName="text-xs uppercase tracking-widest font-bold text-[#8b8c7a] opacity-60"
                  secondaryClassName="text-[10px] text-[#8b8c7a] opacity-50 normal-case tracking-normal"
                />
              </div>
            )}

            <label className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-white">
              <Camera className="w-8 h-8 mb-1" />
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleImageCapture}
              />
            </label>

            {isProcessingImg && (
              <div className="absolute inset-0 bg-[#fcfaf7]/80 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-[#c48d70] border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>

          <label className="min-h-[48px] inline-flex items-center px-6 py-2 bg-white border border-[#e5e1da] rounded-full text-sm font-bold text-[#8b8c7a] hover:bg-[#f5f2ed] cursor-pointer transition-colors shadow-sm gap-2">
            <Camera className="w-4 h-4 text-[#c48d70] shrink-0" />
            <BilingualText k={photoUrl ? "retakePhoto" : "takePhoto"} />
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleImageCapture}
            />
          </label>
        </div>

        {/* Details Section */}
        <div className="p-4 sm:p-8 space-y-6">
          <div>
            <label className="block mb-2">
              <BilingualText
                k="category"
                primaryClassName="text-xs font-bold text-[#c48d70] uppercase tracking-wider"
                secondaryClassName="text-[11px] text-[#8b8c7a] normal-case tracking-normal"
              />
            </label>
            <select
              required
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                if (formErrorKey) setFormErrorKey(null);
              }}
              className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a]"
            >
              <option value="" disabled>
                {tPlain("selectCategoryPlaceholder")}
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {formatCategoryPlain(c)} ({c.prefix})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block mb-2">
              <BilingualText
                k="description"
                primaryClassName="text-xs font-bold text-[#c48d70] uppercase tracking-wider"
                secondaryClassName="text-[11px] text-[#8b8c7a] normal-case tracking-normal"
              />
            </label>
            <input
              required
              type="text"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (formErrorKey) setFormErrorKey(null);
              }}
              placeholder={tPlain("descriptionPlaceholder")}
              className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a]"
            />
          </div>

          <div className={isAdmin ? "grid grid-cols-1 md:grid-cols-3 gap-6" : "grid grid-cols-1 md:grid-cols-2 gap-6"}>
            {isAdmin && (
              <div>
                <label className="block mb-2">
                  <BilingualText
                    k="costPriceETB"
                    primaryClassName="text-xs font-bold text-[#c48d70] uppercase tracking-wider"
                    secondaryClassName="text-[11px] text-[#8b8c7a] normal-case tracking-normal"
                  />
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={costPrice}
                  onChange={(e) => {
                    setCostPrice(e.target.value);
                    if (formErrorKey) setFormErrorKey(null);
                  }}
                  placeholder="0.00"
                  className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a] tabular-nums"
                />
                <BilingualText
                  k="costPriceHint"
                  primaryClassName="text-[10px] text-[#8b8c7a] italic"
                  secondaryClassName="text-[9px] text-[#8b8c7a] opacity-55"
                  className="mt-1"
                />
              </div>
            )}
            <div>
              <label className="block mb-2">
                <BilingualText
                  k="basePriceETB"
                  primaryClassName="text-xs font-bold text-[#c48d70] uppercase tracking-wider"
                  secondaryClassName="text-[11px] text-[#8b8c7a] normal-case tracking-normal"
                />
              </label>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={basePrice}
                onChange={(e) => {
                  setBasePrice(e.target.value);
                  if (formErrorKey) setFormErrorKey(null);
                }}
                placeholder="0.00"
                className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a] tabular-nums"
              />
              <BilingualText
                k="basePriceHint"
                primaryClassName="text-[10px] text-[#8b8c7a] italic"
                secondaryClassName="text-[9px] text-[#8b8c7a] opacity-55"
                className="mt-1"
              />
            </div>
            <div>
              <label className="block mb-2">
                <BilingualText
                  k="stockQuantity"
                  primaryClassName="text-xs font-bold text-[#c48d70] uppercase tracking-wider"
                  secondaryClassName="text-[11px] text-[#8b8c7a] normal-case tracking-normal"
                />
              </label>
              <input
                required
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => {
                  setStock(e.target.value);
                  if (formErrorKey) setFormErrorKey(null);
                }}
                className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a] tabular-nums"
              />
            </div>
          </div>

          {showMarginWarning && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <BilingualText
                en={`Base price (${formatETB(parsedBase)}) is lower than cost price (${formatETB(parsedCost)}). Verify before saving.`}
                am={`ዝቅተኛ መሸጫ ዋጋ (${formatETB(parsedBase)}) ከመግዣ ዋጋ (${formatETB(parsedCost)}) ያነሰ ነው። ከማስቀመጥዎ በፊት ያረጋግጡ።`}
              />
            </div>
          )}
        </div>

        <div className="px-4 sm:px-8 py-5 bg-[#fcfaf7] border-t border-[#ede9e1] flex justify-end">
          <button
            type="submit"
            className="min-h-[50px] px-8 py-2.5 bg-[#8b8c7a] hover:bg-[#7a7b6a] active:scale-[0.98] text-white font-bold rounded-full transition-all"
          >
            <BilingualText
              k="saveItem"
              align="center"
              secondaryClassName="text-white/80 opacity-100"
            />
          </button>
        </div>
      </form>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { Lock, ShieldCheck, X, Delete, AlertCircle } from "lucide-react";
import { useStore } from "../store";
import { hashAdminPin, verifyAdminPin } from "../sync/security";
import { BilingualText } from "./BilingualText";
import { TranslationKey } from "../i18n";
import { cn } from "../utils";

export type AdminPinModalMode = "setup" | "unlock" | "change";

interface AdminPinModalProps {
  open: boolean;
  mode: AdminPinModalMode;
  onClose: () => void;
  onSuccess: () => void;
}

export function AdminPinModal({
  open,
  mode,
  onClose,
  onSuccess,
}: AdminPinModalProps) {
  const { adminPinHash, adminPinSalt, setAdminPin } = useStore();

  const [step, setStep] = useState<"verify" | "create" | "confirm">("verify");
  const [pin, setPin] = useState("");
  const [firstPin, setFirstPin] = useState("");
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPin("");
    setFirstPin("");
    setErrorKey(null);
    setBusy(false);
    if (mode === "setup") {
      setStep("create");
    } else if (mode === "unlock") {
      setStep("verify");
    } else {
      setStep(adminPinHash ? "verify" : "create");
    }
  }, [open, mode, adminPinHash]);

  if (!open) return null;

  const handleDigit = (d: string) => {
    if (busy) return;
    setErrorKey(null);
    if (d === "DEL") {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    if (d === "CLR") {
      setPin("");
      return;
    }
    if (pin.length < 6) {
      setPin((prev) => prev + d);
    }
  };

  const handleSubmit = async () => {
    if (busy) return;
    if (pin.length < 4) {
      setErrorKey("pinTooShort");
      return;
    }

    setBusy(true);
    try {
      if (step === "verify") {
        if (!adminPinHash || !adminPinSalt) {
          setStep("create");
          setPin("");
          return;
        }
        const ok = await verifyAdminPin(pin, adminPinHash, adminPinSalt);
        if (!ok) {
          setErrorKey("pinInvalid");
          setPin("");
          return;
        }
        if (mode === "change") {
          setStep("create");
          setPin("");
          return;
        }
        onSuccess();
      } else if (step === "create") {
        setFirstPin(pin);
        setPin("");
        setStep("confirm");
      } else if (step === "confirm") {
        if (pin !== firstPin) {
          setErrorKey("pinMismatch");
          setPin("");
          return;
        }
        const { hash, salt } = await hashAdminPin(pin);
        setAdminPin(hash, salt);
        onSuccess();
      }
    } finally {
      setBusy(false);
    }
  };

  const titleKey: TranslationKey =
    step === "verify"
      ? "enterAdminPin"
      : step === "create"
      ? mode === "change"
        ? "changeAdminPin"
        : "setAdminPin"
      : "confirmAdminPin";

  const subtitleKey: TranslationKey =
    step === "verify" ? "unlockAdminDesc" : "createAdminPinDesc";

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-[#4a443f]/55 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#ede9e1] overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95">
        <div className="p-5 bg-[#fcfaf7] border-b border-[#ede9e1] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#f5f2ed] border border-[#e5e1da] flex items-center justify-center text-[#c48d70] shrink-0">
              {step === "verify" ? (
                <Lock className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="font-serif text-lg font-bold text-[#4a443f]">
                <BilingualText
                  k={titleKey}
                  secondaryClassName="text-xs font-sans"
                />
              </h3>
              <BilingualText
                k={subtitleKey}
                primaryClassName="text-xs text-[#8b8c7a] mt-0.5"
                secondaryClassName="text-[10px] text-[#8b8c7a] opacity-65"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PIN modal"
            className="min-w-[44px] min-h-[44px] -mt-1 -mr-1 flex items-center justify-center rounded-full text-[#8b8c7a] hover:bg-[#f5f2ed]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* PIN Dots Display */}
          <div className="flex items-center justify-center gap-3 py-2">
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const filled = idx < pin.length;
              return (
                <div
                  key={idx}
                  className={cn(
                    "w-4 h-4 rounded-full border transition-all",
                    filled
                      ? "bg-[#c48d70] border-[#c48d70] scale-110"
                      : idx < 4
                      ? "bg-[#fcfaf7] border-[#8b8c7a]/50"
                      : "bg-transparent border-dashed border-[#e5e1da]"
                  )}
                />
              );
            })}
          </div>

          {errorKey && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <BilingualText k={errorKey} />
            </div>
          )}

          {/* Tactile Keypad */}
          <div className="grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "CLR", "0", "DEL"].map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleDigit(key)}
                  disabled={busy}
                  className={cn(
                    "min-h-[52px] rounded-2xl font-bold text-lg transition-all active:scale-95 flex items-center justify-center",
                    key === "CLR" || key === "DEL"
                      ? "bg-[#f5f2ed] text-[#8b8c7a] text-xs uppercase tracking-wider hover:bg-[#e5e1da]"
                      : "bg-[#fcfaf7] border border-[#ede9e1] text-[#4a443f] hover:bg-[#f5f2ed]"
                  )}
                >
                  {key === "DEL" ? <Delete className="w-5 h-5" /> : key}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={busy || pin.length < 4}
            className="w-full min-h-[50px] rounded-full bg-[#8b8c7a] hover:bg-[#7a7b6a] disabled:bg-[#e5e1da] disabled:text-[#8b8c7a] text-white font-bold transition-all active:scale-[0.98] flex items-center justify-center"
          >
            <BilingualText
              k={step === "create" ? "continue" : "save"}
              align="center"
              secondaryClassName="text-white/80 opacity-100"
            />
          </button>
        </div>
      </div>
    </div>
  );
}

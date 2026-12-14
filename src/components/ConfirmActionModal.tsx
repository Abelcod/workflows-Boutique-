import React, { useEffect, useState } from "react";
import { AlertTriangle, ShieldAlert, X, ArrowLeft } from "lucide-react";
import { cn } from "../utils";
import { BilingualText } from "./BilingualText";

export interface ConfirmImpactItem {
  label: React.ReactNode;
  value: React.ReactNode;
}

interface ConfirmActionModalProps {
  open: boolean;
  title: React.ReactNode;
  description: React.ReactNode;
  finalWarning?: React.ReactNode;
  confirmLabel: React.ReactNode;
  continueLabel?: React.ReactNode;
  cancelLabel?: React.ReactNode;
  tone?: "danger" | "warning";
  requireTwoStep?: boolean;
  impactItems?: ConfirmImpactItem[];
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmActionModal({
  open,
  title,
  description,
  finalWarning,
  confirmLabel,
  continueLabel,
  cancelLabel,
  tone = "danger",
  requireTwoStep = true,
  impactItems = [],
  onCancel,
  onConfirm,
}: ConfirmActionModalProps) {
  const [step, setStep] = useState<1 | 2>(1);

  useEffect(() => {
    if (open) {
      setStep(1);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const isDanger = tone === "danger";
  const isFinalStep = !requireTwoStep || step === 2;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-[#4a443f]/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#ede9e1] overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 bg-[#fcfaf7] border-b border-[#ede9e1] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0",
                isDanger
                  ? "bg-red-50 text-red-600 border border-red-100"
                  : "bg-amber-50 text-amber-700 border border-amber-100"
              )}
            >
              {isFinalStep ? (
                <ShieldAlert className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <div>
              {requireTwoStep && (
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8b8c7a] mb-0.5">
                  <BilingualText
                    en={`Step ${step} of 2`}
                    am={`ደረጃ ${step} ከ 2`}
                    secondaryClassName="text-[10px] normal-case tracking-normal"
                  />
                </p>
              )}
              <h3
                id="confirm-modal-title"
                className="font-serif text-xl font-bold text-[#4a443f] leading-snug"
              >
                {title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="min-w-[44px] min-h-[44px] -mt-1 -mr-2 flex items-center justify-center rounded-full text-[#8b8c7a] hover:bg-[#f5f2ed] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {step === 1 ? (
            <>
              <div className="text-sm text-[#4a443f] leading-relaxed">{description}</div>
              {impactItems.length > 0 && (
                <div className="bg-[#fcfaf7] border border-[#ede9e1] rounded-2xl p-4 space-y-2.5">
                  <BilingualText
                    k="affectedRecords"
                    primaryClassName="text-[11px] font-bold uppercase tracking-wider text-[#8b8c7a]"
                    secondaryClassName="text-[10px] text-[#8b8c7a] opacity-60 normal-case tracking-normal"
                  />
                  <div className="divide-y divide-[#ede9e1]">
                    {impactItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0 text-sm"
                      >
                        <span className="text-[#8b8c7a] font-medium">{item.label}</span>
                        <span className="font-bold text-[#4a443f] tabular-nums text-right">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div
              className={cn(
                "rounded-2xl p-4 border space-y-2",
                isDanger
                  ? "bg-red-50/70 border-red-200 text-red-900"
                  : "bg-amber-50/70 border-amber-200 text-amber-900"
              )}
            >
              <BilingualText
                k="finalSafetyCheck"
                primaryClassName="text-sm font-bold"
                secondaryClassName="text-xs opacity-75"
              />
              <div className="text-sm leading-relaxed opacity-90">
                {finalWarning ?? (
                  <BilingualText
                    en="This action is permanent and cannot be undone."
                    am="ይህ እርምጃ ቋሚ ነው እና ሊመለስ አይችልም።"
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="px-6 py-4 bg-[#fcfaf7] border-t border-[#ede9e1] flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          {step === 2 && requireTwoStep ? (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[48px] px-5 py-2.5 rounded-full bg-white border border-[#e5e1da] text-[#4a443f] text-sm font-semibold hover:bg-[#f5f2ed] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <BilingualText k="goBack" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[48px] px-5 py-2.5 rounded-full bg-white border border-[#e5e1da] text-[#4a443f] text-sm font-semibold hover:bg-[#f5f2ed] active:scale-[0.98] transition-all inline-flex items-center justify-center"
            >
              {cancelLabel ?? <BilingualText k="cancel" />}
            </button>
          )}

          {!isFinalStep ? (
            <button
              type="button"
              onClick={() => setStep(2)}
              className={cn(
                "min-h-[48px] px-6 py-2.5 rounded-full text-sm font-bold text-white active:scale-[0.98] transition-all shadow-sm inline-flex items-center justify-center",
                isDanger
                  ? "bg-[#c48d70] hover:bg-[#b07b5f]"
                  : "bg-[#8b8c7a] hover:bg-[#7a7b6a]"
              )}
            >
              {continueLabel ?? (
                <BilingualText
                  k="continue"
                  secondaryClassName="text-white/80 opacity-100"
                />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onConfirm}
              className={cn(
                "min-h-[48px] px-6 py-2.5 rounded-full text-sm font-bold text-white active:scale-[0.98] transition-all shadow-sm inline-flex items-center justify-center",
                isDanger
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-[#8b8c7a] hover:bg-[#7a7b6a]"
              )}
            >
              {confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

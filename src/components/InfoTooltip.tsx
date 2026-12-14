import React, { useState, useRef, useEffect } from "react";
import { HelpCircle, X } from "lucide-react";
import { BilingualText } from "./BilingualText";
import { cn } from "../utils";

interface InfoTooltipProps {
  titleEn: string;
  titleAm: string;
  bodyEn: string;
  bodyAm: string;
  align?: "left" | "right";
  className?: string;
}

/**
 * Quiet, on-demand contextual info trigger that never obstructs workflows.
 */
export function InfoTooltip({
  titleEn,
  titleAm,
  bodyEn,
  bodyAm,
  align = "right",
  className,
}: InfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn("relative inline-flex", className)}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={titleEn}
        aria-expanded={open}
        className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[#8b8c7a] hover:text-[#c48d70] hover:bg-[#f5f2ed] transition-colors shrink-0"
      >
        <HelpCircle className="w-4 h-4" />
      </button>

      {open && (
        <div
          role="dialog"
          className={cn(
            "absolute top-full mt-2 z-50 w-72 max-w-[calc(100vw-2rem)] bg-white border border-[#e5e1da] rounded-2xl shadow-xl p-4 text-left animate-in fade-in zoom-in-95 duration-150",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <BilingualText
              en={titleEn}
              am={titleAm}
              primaryClassName="text-xs font-bold text-[#4a443f]"
              secondaryClassName="text-[10px] text-[#8b8c7a] opacity-70"
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close tip"
              className="w-6 h-6 rounded-full flex items-center justify-center text-[#8b8c7a] hover:bg-[#f5f2ed] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <BilingualText
            en={bodyEn}
            am={bodyAm}
            primaryClassName="text-xs text-[#4a443f]/90 leading-relaxed"
            secondaryClassName="text-[11px] text-[#8b8c7a] opacity-75 leading-relaxed mt-1"
          />
        </div>
      )}
    </div>
  );
}

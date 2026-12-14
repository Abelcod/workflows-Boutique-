import React from "react";
import { TranslationKey, useI18n } from "../i18n";
import { cn } from "../utils";

interface BilingualTextProps {
  k?: TranslationKey;
  en?: string;
  am?: string | null;
  className?: string;
  primaryClassName?: string;
  secondaryClassName?: string;
  align?: "left" | "center" | "right";
}

export function BilingualText({
  k,
  en,
  am,
  className,
  primaryClassName,
  secondaryClassName,
  align,
}: BilingualTextProps) {
  const { t, resolvePair } = useI18n();

  const pair = k ? t(k) : resolvePair(en ?? "", am);

  return (
    <span
      className={cn(
        "inline-flex flex-col leading-tight",
        align === "center" && "items-center text-center",
        align === "right" && "items-end text-right",
        className
      )}
    >
      <span className={cn("leading-tight", primaryClassName)}>{pair.primary}</span>
      {pair.secondary && (
        <span
          className={cn(
            "text-[0.72em] font-normal opacity-60 leading-snug mt-0.5",
            secondaryClassName
          )}
        >
          {pair.secondary}
        </span>
      )}
    </span>
  );
}

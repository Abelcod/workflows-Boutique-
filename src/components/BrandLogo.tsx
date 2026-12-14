import React, { useState } from "react";
import { Store } from "lucide-react";
import { cn } from "../utils";

export const SHOP_LOGO_SRC = "/assets/aistudio/1797267399686_dec94f6d.jpg";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClasses: Record<NonNullable<BrandLogoProps["size"]>, string> = {
  sm: "w-10 h-10 rounded-xl",
  md: "w-12 h-12 rounded-2xl",
  lg: "w-24 h-24 rounded-3xl",
};

const fallbackIconClasses: Record<NonNullable<BrandLogoProps["size"]>, string> = {
  sm: "w-5 h-5",
  md: "w-6 h-6",
  lg: "w-10 h-10",
};

export function BrandLogo({ size = "md", className }: BrandLogoProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden bg-[#f8dcd4] border border-[#ede9e1] shadow-xs flex items-center justify-center",
        sizeClasses[size],
        className
      )}
    >
      {hasError ? (
        <Store className={cn("text-[#c48d70]", fallbackIconClasses[size])} />
      ) : (
        <img
          src={SHOP_LOGO_SRC}
          alt="Bruktawit Boutique Logo"
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="w-full h-full object-cover scale-[1.52] select-none pointer-events-none"
        />
      )}
    </div>
  );
}

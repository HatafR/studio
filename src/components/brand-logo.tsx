
"use client";

import React from "react";
import { Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  iconSize?: number;
  textSize?: string;
  showText?: boolean;
}

export function BrandLogo({ 
  className, 
  iconSize = 24, 
  textSize = "text-2xl", 
  showText = true 
}: BrandLogoProps) {
  return (
    <div className={cn("flex items-center gap-3 group", className)}>
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 transition-transform group-hover:scale-110 duration-300">
        <Wallet style={{ width: iconSize, height: iconSize }} />
        {/* Subtle decorative ring */}
        <div className="absolute inset-0 rounded-xl border-2 border-white/20 animate-pulse"></div>
      </div>
      {showText && (
        <span className={cn("font-headline font-black tracking-tighter text-primary", textSize)}>
          my<span className="text-foreground/90">Uang</span>
        </span>
      )}
    </div>
  );
}

"use client";

import React from "react";
import { VerdictRating } from "@/types";

export interface VerdictBadgeProps {
  /** The recommendation rating from the investment verdict */
  rating: VerdictRating;
  /** Confidence score from 0.0 to 1.0 */
  confidence: number;
  /** Optional custom container CSS classes */
  className?: string;
}

export function VerdictBadge({
  rating,
  confidence,
  className = "",
}: VerdictBadgeProps) {
  // Determine if recommendation is an investment opportunity
  // "strong_buy" and "buy" map to INVEST (Green)
  // "hold", "sell", and "strong_sell" map to PASS (Red)
  const isInvest = rating === "buy" || rating === "strong_buy";
  
  // Format confidence value as a percentage (e.g., 0.85 -> 85%)
  const confidencePercent = Math.round(confidence * 100);

  // Configure styling based on the action verdict
  const styles = isInvest
    ? {
        label: "INVEST",
        badgeBg: "bg-emerald-500/10 border-emerald-500/25",
        textPrimary: "text-emerald-400",
        pillBg: "bg-emerald-500/20 text-emerald-300",
        glowEffect: "shadow-emerald-500/10",
        icon: (
          <svg className="w-5 h-5 mr-1.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        ),
      }
    : {
        label: "PASS",
        badgeBg: "bg-rose-500/10 border-rose-500/25",
        textPrimary: "text-rose-400",
        pillBg: "bg-rose-500/20 text-rose-300",
        glowEffect: "shadow-rose-500/10",
        icon: (
          <svg className="w-5 h-5 mr-1.5 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ),
      };

  return (
    <div
      role="status"
      aria-label={`Verdict: ${styles.label} with ${confidencePercent}% confidence`}
      className={`inline-flex items-center border rounded-2xl p-1.5 pr-3.5 transition-all duration-300 ${styles.badgeBg} ${styles.glowEffect} shadow-lg select-none transform hover:scale-102 animate-scaleIn ${className}`}
    >
      {/* Action Indicator (INVEST or PASS) */}
      <span className={`inline-flex items-center px-4 py-1.5 rounded-xl font-black text-sm tracking-wider uppercase ${styles.pillBg}`}>
        {styles.icon}
        {styles.label}
      </span>

      {/* Confidence Segment */}
      <div className="ml-3 flex flex-col items-start leading-none">
        <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">
          Confidence
        </span>
        <span className={`text-lg font-extrabold ${styles.textPrimary} mt-0.5`}>
          {confidencePercent}%
        </span>
      </div>
    </div>
  );
}

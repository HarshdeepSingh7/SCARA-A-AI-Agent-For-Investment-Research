"use client";

import React from "react";
import { RiskLevel } from "@/types";

export interface ScoreCardProps {
  /** Financial health evaluation label */
  financialHealth: "Excellent" | "Good" | "Fair" | "Poor" | string;
  /** Growth prospects category label */
  growthProspects: "High" | "Medium" | "Low" | string;
  /** Overall risk level category */
  riskLevel: RiskLevel | string;
  
  /** Custom description text for financial health */
  financialHealthDesc?: string;
  /** Custom description text for growth prospects */
  growthProspectsDesc?: string;
  /** Custom description text for risk level */
  riskLevelDesc?: string;
  
  /** Optional custom container CSS classes */
  className?: string;
}

export function ScoreCard({
  financialHealth,
  growthProspects,
  riskLevel,
  financialHealthDesc,
  growthProspectsDesc,
  riskLevelDesc,
  className = "",
}: ScoreCardProps) {
  // 1. Resolve Financial Health Configuration
  const getHealthConfig = (health: string) => {
    const formatted = health.toLowerCase();
    if (formatted.includes("excellent")) {
      return {
        score: "A+",
        percent: 95,
        colorClass: "text-emerald-400",
        barClass: "bg-emerald-500",
        borderClass: "border-emerald-500/20",
        bgClass: "bg-emerald-500/5",
        desc: financialHealthDesc || "Strong liquidity, outstanding margins, and solid cash flows with no leverage threat.",
      };
    }
    if (formatted.includes("good")) {
      return {
        score: "B",
        percent: 75,
        colorClass: "text-teal-400",
        barClass: "bg-teal-500",
        borderClass: "border-teal-500/20",
        bgClass: "bg-teal-500/5",
        desc: financialHealthDesc || "Healthy financial metrics, comfortable debt service capabilities, and stable margins.",
      };
    }
    if (formatted.includes("fair")) {
      return {
        score: "C",
        percent: 50,
        colorClass: "text-amber-400",
        barClass: "bg-amber-500",
        borderClass: "border-amber-500/20",
        bgClass: "bg-amber-500/5",
        desc: financialHealthDesc || "Moderate metrics. Showing some points of vulnerability in growth rates or cash flow ratios.",
      };
    }
    return {
      score: "D",
      percent: 25,
      colorClass: "text-rose-400",
      barClass: "bg-rose-500",
      borderClass: "border-rose-500/20",
      bgClass: "bg-rose-500/5",
      desc: financialHealthDesc || "Compromised solvency, low cash reserve coverages, or structural operating losses detected.",
    };
  };

  // 2. Resolve Growth Prospects Configuration
  const getGrowthConfig = (growth: string) => {
    const formatted = growth.toLowerCase();
    if (formatted.includes("high")) {
      return {
        score: "High",
        percent: 90,
        colorClass: "text-indigo-400",
        barClass: "bg-indigo-500",
        borderClass: "border-indigo-500/20",
        bgClass: "bg-indigo-500/5",
        desc: growthProspectsDesc || "Double-digit revenue and EPS expansion with strong market tailwinds and catalyst capture.",
      };
    }
    if (formatted.includes("medium") || formatted.includes("moderate")) {
      return {
        score: "Moderate",
        percent: 60,
        colorClass: "text-blue-400",
        barClass: "bg-blue-500",
        borderClass: "border-blue-500/20",
        bgClass: "bg-blue-500/5",
        desc: growthProspectsDesc || "Stable single-digit revenue growth. Maturing products with defensive revenue streams.",
      };
    }
    return {
      score: "Low",
      percent: 30,
      colorClass: "text-zinc-400",
      barClass: "bg-zinc-500",
      borderClass: "border-zinc-500/20",
      bgClass: "bg-zinc-500/5",
      desc: growthProspectsDesc || "Stagnating or declining top-line performance. Facing structural industry headwinds.",
    };
  };

  // 3. Resolve Risk Level Configuration
  const getRiskConfig = (risk: string) => {
    const formatted = risk.toLowerCase();
    if (formatted.includes("low")) {
      return {
        score: "Low",
        percent: 20, // Lower risk score is better
        colorClass: "text-emerald-400",
        barClass: "bg-emerald-500",
        borderClass: "border-emerald-500/20",
        bgClass: "bg-emerald-500/5",
        desc: riskLevelDesc || "Excellent stability. programmatically clean balance sheet with zero news-based red flags.",
      };
    }
    if (formatted.includes("medium") || formatted.includes("moderate")) {
      return {
        score: "Medium",
        percent: 50,
        colorClass: "text-amber-400",
        barClass: "bg-amber-500",
        borderClass: "border-amber-500/20",
        bgClass: "bg-amber-500/5",
        desc: riskLevelDesc || "Standard risk levels. A few minor warnings in leverage or news keyword flags to monitor.",
      };
    }
    if (formatted.includes("high")) {
      return {
        score: "High",
        percent: 80,
        colorClass: "text-orange-400",
        barClass: "bg-orange-500",
        borderClass: "border-orange-500/20",
        bgClass: "bg-orange-500/5",
        desc: riskLevelDesc || "Elevated threat. High debt levels, net losses, or severe negative news headlines.",
      };
    }
    return {
      score: "Critical",
      percent: 100,
      colorClass: "text-rose-400",
      barClass: "bg-rose-500",
      borderClass: "border-rose-500/20",
      bgClass: "bg-rose-500/5",
      desc: riskLevelDesc || "Severe corporate threat. Active solvency issues, multiple red flags, or regulatory audits.",
    };
  };

  const healthCfg = getHealthConfig(financialHealth);
  const growthCfg = getGrowthConfig(growthProspects);
  const riskCfg = getRiskConfig(riskLevel);

  const metrics = [
    { title: "Financial Health", ...healthCfg },
    { title: "Growth Prospects", ...growthCfg },
    { title: "Risk Assessment", ...riskCfg },
  ];

  return (
    <div className={`grid grid-cols-1 md:grid-cols-3 gap-6 w-full ${className}`}>
      {metrics.map((m) => (
        <div
          key={m.title}
          className={`flex flex-col bg-zinc-950/70 border ${m.borderClass} rounded-2xl p-6 shadow-xl relative overflow-hidden transition-all duration-300 hover:translate-y-[-2px]`}
        >
          {/* Subtle top background highlight */}
          <div className={`absolute top-0 inset-x-0 h-[3px] ${m.barClass} opacity-60`} />
          <div className={`absolute -right-4 -top-4 w-20 h-20 rounded-full ${m.bgClass} blur-xl`} />

          {/* Title and Rating Label */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
              {m.title}
            </span>
            <span className={`text-sm font-black px-2.5 py-0.5 rounded-md ${m.bgClass} ${m.colorClass} border border-zinc-800`}>
              {m.score}
            </span>
          </div>

          {/* Description */}
          <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed mb-6 flex-grow">
            {m.desc}
          </p>

          {/* Progress Bar Group */}
          <div className="mt-auto">
            <div className="flex items-center justify-between mb-1.5 text-xs">
              <span className="text-zinc-500 font-medium">Strength Indicator</span>
              <span className={`font-bold ${m.colorClass}`}>{m.percent}%</span>
            </div>
            <div className="w-full bg-zinc-800/80 rounded-full h-2 overflow-hidden border border-zinc-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${m.barClass}`}
                style={{ width: `${m.percent}%` }}
                role="progressbar"
                aria-valuenow={m.percent}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

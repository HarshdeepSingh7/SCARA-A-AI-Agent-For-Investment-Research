"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { FinancialData, NewsArticle, AnalysisResult, InvestmentVerdict } from "@/types";
import { VerdictBadge } from "./VerdictBadge";

export interface ResearchReportProps {
  /** Target stock ticker */
  ticker: string;
  /** Resolved company name */
  companyName: string;
  /** Normalized quote details and price history points */
  financialData: FinancialData | null;
  /** List of news articles analyzed */
  news: NewsArticle[];
  /** Warning markers triggered during execution */
  redFlags: string[];
  /** Synthesis analysis report from LLM */
  analysis: AnalysisResult | null;
  /** Decision recommendation verdict */
  verdict: InvestmentVerdict | null;
  /** Pipeline diagnostics or non-fatal warnings */
  errors?: string[];
  /** Custom container styling */
  className?: string;
}

export function ResearchReport({
  ticker,
  companyName,
  financialData,
  news = [],
  redFlags = [],
  analysis,
  verdict,
  errors = [],
  className = "",
}: ResearchReportProps) {
  // State to control individual accordion expansions
  const [activeSections, setActiveSections] = useState({
    chart: true,
    financials: false,
    news: false,
    sources: false,
  });

  const toggleSection = (section: keyof typeof activeSections) => {
    setActiveSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Safe checks for empty datasets
  const hasHistory = (financialData?.priceHistory?.length ?? 0) > 0;
  const isPriceUp = (financialData?.priceChange ?? 0) >= 0;
  const priceColor = isPriceUp ? "text-emerald-400" : "text-rose-400";
  const priceBg = isPriceUp ? "bg-emerald-500/10 border-emerald-500/20" : "bg-rose-500/10 border-rose-500/20";
  
  // Format large currencies (e.g. 1.2T, 500M)
  const formatCompactVal = (val: number | null) => {
    if (val === null) return "N/A";
    if (val >= 1e12) return `${(val / 1e12).toFixed(2)}T`;
    if (val >= 1e9) return `${(val / 1e9).toFixed(2)}B`;
    if (val >= 1e6) return `${(val / 1e6).toFixed(2)}M`;
    return val.toLocaleString();
  };

  return (
    <div className={`w-full text-zinc-100 max-w-5xl mx-auto space-y-6 ${className}`}>
      
      {/* 1. Header Metadata card */}
      <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl md:text-4xl font-black tracking-tight bg-gradient-to-r from-zinc-100 to-zinc-400 bg-clip-text text-transparent">
                {companyName || ticker}
              </h1>
              <span className="text-xs font-bold bg-zinc-800 text-zinc-300 px-3 py-1 rounded-lg border border-zinc-700/60 uppercase">
                {ticker}
              </span>
            </div>
            <p className="text-sm text-zinc-500 mt-1 font-medium">
              Report Generated • {analysis?.generatedAt ? new Date(analysis.generatedAt).toLocaleDateString() : new Date().toLocaleDateString()}
            </p>
          </div>

          {financialData && (
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-2xl md:text-3xl font-black">
                  ${financialData.currentPrice.toFixed(2)}
                </div>
                <div className={`flex items-center justify-end text-sm font-bold gap-1 mt-0.5 ${priceColor}`}>
                  <span>{isPriceUp ? "+" : ""}</span>
                  <span>${Math.abs(financialData.priceChange).toFixed(2)}</span>
                  <span>({financialData.priceChangePercent.toFixed(2)}%)</span>
                </div>
              </div>
              <div className={`px-3 py-1.5 rounded-xl border text-xs font-semibold uppercase tracking-wider ${priceBg} ${priceColor}`}>
                {isPriceUp ? "Bullish" : "Bearish"}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Verdict & Core Thesis Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Recommendation Pill */}
        <div className="md:col-span-1 bg-zinc-950/70 border border-zinc-800/80 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest block mb-4">
              Investment Rating
            </span>
            {verdict ? (
              <VerdictBadge rating={verdict.rating} confidence={verdict.confidence} />
            ) : (
              <span className="text-zinc-500 text-sm">Rating unavailable</span>
            )}
          </div>

          {verdict && (
            <div className="mt-6 space-y-3 pt-4 border-t border-zinc-850">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-zinc-500">Target Price</span>
                <span className="font-bold text-zinc-200">
                  {verdict.targetPrice ? `$${verdict.targetPrice.toFixed(2)}` : "N/A"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-zinc-500">Time Horizon</span>
                <span className="font-bold text-zinc-200 capitalize">
                  {verdict.timeHorizon ? verdict.timeHorizon.replace("_", " ") : "N/A"}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Executive Summary Thesis */}
        <div className="md:col-span-2 bg-zinc-950/70 border border-zinc-800/80 rounded-2xl p-6 shadow-xl">
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest block mb-3.5">
            Investment Thesis
          </span>
          <div className="space-y-4">
            <p className="text-zinc-300 text-sm sm:text-base leading-relaxed">
              {analysis?.summary || "No executive summary available."}
            </p>
            {verdict?.rationale && (
              <div className="bg-zinc-900/50 border border-zinc-850 rounded-xl p-4 mt-2">
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider block mb-1">
                  Core Rationale
                </span>
                <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                  {verdict.rationale}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Strengths, Weaknesses, and Risks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Core Reasoning */}
        <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-2xl p-6 shadow-xl space-y-4">
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest block">
            Core Reasoning
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Strengths */}
            <div>
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block mb-2.5">
                Key Strengths
              </span>
              {analysis?.strengths && analysis.strengths.length > 0 ? (
                <ul className="space-y-2">
                  {analysis.strengths.map((str, i) => (
                    <li key={i} className="text-zinc-300 text-xs sm:text-sm flex items-start gap-2">
                      <span className="text-emerald-400 font-extrabold mt-0.5">✓</span>
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-zinc-500 text-xs">No notable strengths listed.</p>
              )}
            </div>

            {/* Weaknesses */}
            <div>
              <span className="text-xs font-bold text-rose-400/80 uppercase tracking-wider block mb-2.5">
                Potential Headwinds
              </span>
              {analysis?.weaknesses && analysis.weaknesses.length > 0 ? (
                <ul className="space-y-2">
                  {analysis.weaknesses.map((weak, i) => (
                    <li key={i} className="text-zinc-300 text-xs sm:text-sm flex items-start gap-2">
                      <span className="text-rose-400 font-extrabold mt-0.5">▪</span>
                      <span>{weak}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-zinc-500 text-xs">No notable weaknesses listed.</p>
              )}
            </div>
          </div>
        </div>

        {/* Risks & Warnings */}
        <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-2xl p-6 shadow-xl space-y-4">
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest block">
            Systematic Risks & Warnings
          </span>
          {redFlags && redFlags.length > 0 ? (
            <div className="space-y-2.5 max-h-[170px] overflow-y-auto pr-1">
              {redFlags.map((flag, i) => (
                <div key={i} className="bg-rose-950/15 border border-rose-900/35 rounded-xl p-3 flex items-start gap-2.5">
                  <span className="text-rose-400 text-sm mt-0.5">⚠️</span>
                  <span className="text-zinc-300 text-xs leading-relaxed">{flag}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-emerald-950/10 border border-emerald-900/25 rounded-xl p-4 flex items-center gap-3">
              <span className="text-emerald-400 text-lg">🛡️</span>
              <p className="text-zinc-400 text-xs sm:text-sm">
                No active news warning keywords or programmatic financial red flags were triggered.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 4. EXPANDABLE ACCORDIONS */}
      <div className="space-y-4 pt-2">

        {/* A. Historical Performance Chart */}
        <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-2xl overflow-hidden shadow-xl">
          <button
            type="button"
            onClick={() => toggleSection("chart")}
            className="w-full flex items-center justify-between p-5 text-left font-bold text-zinc-200 hover:bg-zinc-900/50 transition-colors"
          >
            <span className="flex items-center gap-2.5 text-sm uppercase tracking-wider text-zinc-400">
              📊 Historical Performance Chart
            </span>
            <span className="text-zinc-500">{activeSections.chart ? "▲" : "▼"}</span>
          </button>

          {activeSections.chart && (
            <div className="p-5 border-t border-zinc-850/60 bg-zinc-900/25">
              {hasHistory ? (
                <div className="w-full h-[320px] mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={financialData?.priceHistory}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={isPriceUp ? "#10b981" : "#f43f5e"} stopOpacity={0.25} />
                          <stop offset="95%" stopColor={isPriceUp ? "#10b981" : "#f43f5e"} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#27272a" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="date"
                        stroke="#71717a"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        dy={10}
                      />
                      <YAxis
                        stroke="#71717a"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        domain={["auto", "auto"]}
                        dx={-5}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#09090b",
                          border: "1px solid #27272a",
                          borderRadius: "12px",
                          color: "#f4f4f5",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="close"
                        name="Price"
                        stroke={isPriceUp ? "#10b981" : "#f43f5e"}
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorPrice)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-zinc-500 text-sm text-center py-8">Historical price points unavailable.</p>
              )}
            </div>
          )}
        </div>

        {/* B. Financial Ratios Matrix */}
        <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-2xl overflow-hidden shadow-xl">
          <button
            type="button"
            onClick={() => toggleSection("financials")}
            className="w-full flex items-center justify-between p-5 text-left font-bold text-zinc-200 hover:bg-zinc-900/50 transition-colors"
          >
            <span className="flex items-center gap-2.5 text-sm uppercase tracking-wider text-zinc-400">
              💵 Valuation Ratios & Metrics
            </span>
            <span className="text-zinc-500">{activeSections.financials ? "▲" : "▼"}</span>
          </button>

          {activeSections.financials && (
            <div className="p-5 border-t border-zinc-850/60 bg-zinc-900/25 space-y-6">
              {financialData ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-zinc-900/40 border border-zinc-850 p-4 rounded-xl">
                      <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest block">Market Cap</span>
                      <span className="text-base font-extrabold text-zinc-100 mt-1 block">
                        {formatCompactVal(financialData.marketCap)}
                      </span>
                    </div>
                    <div className="bg-zinc-900/40 border border-zinc-850 p-4 rounded-xl">
                      <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest block">Trailing P/E</span>
                      <span className="text-base font-extrabold text-zinc-100 mt-1 block">
                        {financialData.trailingPE ? financialData.trailingPE.toFixed(2) : "N/A"}
                      </span>
                    </div>
                    <div className="bg-zinc-900/40 border border-zinc-850 p-4 rounded-xl">
                      <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest block">Forward P/E</span>
                      <span className="text-base font-extrabold text-zinc-100 mt-1 block">
                        {financialData.forwardPE ? financialData.forwardPE.toFixed(2) : "N/A"}
                      </span>
                    </div>
                    <div className="bg-zinc-900/40 border border-zinc-850 p-4 rounded-xl">
                      <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest block">Dividend Yield</span>
                      <span className="text-base font-extrabold text-zinc-100 mt-1 block">
                        {financialData.dividendYield ? `${financialData.dividendYield.toFixed(2)}%` : "0.00%"}
                      </span>
                    </div>
                    <div className="bg-zinc-900/40 border border-zinc-850 p-4 rounded-xl">
                      <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest block">52w High</span>
                      <span className="text-base font-extrabold text-zinc-100 mt-1 block">
                        ${financialData.fiftyTwoWeekHigh?.toFixed(2) || "N/A"}
                      </span>
                    </div>
                    <div className="bg-zinc-900/40 border border-zinc-850 p-4 rounded-xl">
                      <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest block">52w Low</span>
                      <span className="text-base font-extrabold text-zinc-100 mt-1 block">
                        ${financialData.fiftyTwoWeekLow?.toFixed(2) || "N/A"}
                      </span>
                    </div>
                    <div className="bg-zinc-900/40 border border-zinc-850 p-4 rounded-xl">
                      <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest block">Avg Volume</span>
                      <span className="text-base font-extrabold text-zinc-100 mt-1 block">
                        {formatCompactVal(financialData.averageVolume)}
                      </span>
                    </div>
                    <div className="bg-zinc-900/40 border border-zinc-850 p-4 rounded-xl">
                      <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest block">Updated At</span>
                      <span className="text-[11px] font-bold text-zinc-400 mt-2 block truncate">
                        {new Date(financialData.fetchedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>

                  {/* Section content from LLM analysis */}
                  {analysis?.sections && analysis.sections.length > 0 && (
                    <div className="space-y-4 pt-2">
                      <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest block border-b border-zinc-800 pb-2">
                        Detailed Narrative Sections
                      </span>
                      {analysis.sections.map((sect, idx) => (
                        <div key={idx} className="space-y-1.5">
                          <h4 className="text-xs sm:text-sm font-bold text-indigo-400">{sect.title}</h4>
                          <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                            {sect.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-zinc-500 text-sm text-center py-8">Financial database metrics are currently unavailable.</p>
              )}
            </div>
          )}
        </div>

        {/* C. News sentiment & Articles */}
        <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-2xl overflow-hidden shadow-xl">
          <button
            type="button"
            onClick={() => toggleSection("news")}
            className="w-full flex items-center justify-between p-5 text-left font-bold text-zinc-200 hover:bg-zinc-900/50 transition-colors"
          >
            <span className="flex items-center gap-2.5 text-sm uppercase tracking-wider text-zinc-400">
              📰 News Coverage & Articles ({news.length})
            </span>
            <span className="text-zinc-500">{activeSections.news ? "▲" : "▼"}</span>
          </button>

          {activeSections.news && (
            <div className="p-5 border-t border-zinc-850/60 bg-zinc-900/25 space-y-4">
              {news.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {news.map((item) => (
                    <div
                      key={item.id}
                      className="bg-zinc-900/40 border border-zinc-850 rounded-xl p-4 hover:border-zinc-700 transition-colors flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">
                          <span>{item.source}</span>
                          <span>{new Date(item.publishedAt).toLocaleDateString()}</span>
                        </div>
                        <h4 className="font-bold text-sm text-zinc-200 line-clamp-2 leading-snug">
                          {item.title}
                        </h4>
                        <p className="text-zinc-400 text-xs line-clamp-3 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 mt-1 cursor-pointer w-fit"
                      >
                        Read Full Article →
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-zinc-500 text-sm text-center py-8">No articles found matching the company context.</p>
              )}
            </div>
          )}
        </div>

        {/* D. Sources, Citations & Errors */}
        <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-2xl overflow-hidden shadow-xl">
          <button
            type="button"
            onClick={() => toggleSection("sources")}
            className="w-full flex items-center justify-between p-5 text-left font-bold text-zinc-200 hover:bg-zinc-900/50 transition-colors"
          >
            <span className="flex items-center gap-2.5 text-sm uppercase tracking-wider text-zinc-400">
              ⛓️ Citations & System Diagnostics
            </span>
            <span className="text-zinc-500">{activeSections.sources ? "▲" : "▼"}</span>
          </button>

          {activeSections.sources && (
            <div className="p-5 border-t border-zinc-850/60 bg-zinc-900/25 space-y-4">
              {/* Citations List */}
              <div>
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest block mb-2.5">
                  Sources Cited
                </span>
                {verdict?.citations && verdict.citations.length > 0 ? (
                  <ul className="list-disc pl-5 space-y-1.5">
                    {verdict.citations.map((cite, i) => (
                      <li key={i} className="text-zinc-400 text-xs leading-relaxed">
                        {cite}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-zinc-500 text-xs">No explicit source citations mapped for this verdict.</p>
                )}
              </div>

              {/* Execution Warnings */}
              {errors.length > 0 && (
                <div className="pt-2 border-t border-zinc-850/60">
                  <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest block mb-2.5">
                    Pipeline Execution Diagnostic Flags
                  </span>
                  <div className="space-y-1.5">
                    {errors.map((err, i) => (
                      <div key={i} className="text-amber-500/80 text-xs flex items-start gap-1.5 leading-normal">
                        <span>⚠</span>
                        <span>{err}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

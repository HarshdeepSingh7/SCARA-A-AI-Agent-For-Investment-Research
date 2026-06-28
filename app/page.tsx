"use client";

import React, { useState, useEffect } from "react";
import { CompanyInput } from "@/components/CompanyInput";
import { ResearchReport } from "@/components/ResearchReport";
import { ScoreCard } from "@/components/ScoreCard";
import { VerdictRating, FinancialData, NewsArticle, AnalysisResult, InvestmentVerdict } from "@/types";

interface RecentSearch {
  ticker: string;
  companyName: string;
  rating: VerdictRating;
  timestamp: number;
}

interface AnalysisResponse {
  success: boolean;
  ticker: string;
  companyName: string;
  financialData: FinancialData | null;
  news: NewsArticle[];
  redFlags: string[];
  analysis: AnalysisResult | null;
  verdict: InvestmentVerdict | null;
  errors: string[];
}

type LoadingStage = "financials" | "news" | "analysis" | "decision" | "complete";

export default function Home() {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState<LoadingStage>("financials");
  const [reportData, setReportData] = useState<AnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const getProgressPercent = (stage: LoadingStage) => {
    switch (stage) {
      case "financials": return 25;
      case "news": return 50;
      case "analysis": return 75;
      case "decision": return 90;
      case "complete": return 100;
      default: return 0;
    }
  };

  // 1. Initialise search history from localStorage in useEffect to avoid hydration errors
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("recent_analyses");
      if (stored) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setRecentSearches(JSON.parse(stored));
      }
    } catch (err) {
      console.error("Failed to load search history from localStorage:", err);
    }
  }, []);

  // 2. Simulated loading stage progression logic
  useEffect(() => {
    if (!isLoading) return;
    
    const timers = [
      setTimeout(() => setLoadingStage("news"), 2000),      // Stage 2 after 2s
      setTimeout(() => setLoadingStage("analysis"), 4500),  // Stage 3 after 4.5s
      setTimeout(() => setLoadingStage("decision"), 7000),  // Stage 4 after 7s
    ];

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [isLoading]);

  // 3. Save a successful analysis to history list
  const saveToHistory = (ticker: string, companyName: string, rating: VerdictRating) => {
    const updated = [
      { ticker, companyName, rating, timestamp: Date.now() },
      ...recentSearches.filter((s) => s.ticker !== ticker), // Avoid duplicates
    ].slice(0, 5); // Cap at 5 items

    setRecentSearches(updated);
    try {
      localStorage.setItem("recent_analyses", JSON.stringify(updated));
    } catch (err) {
      console.error("Failed to save search history to localStorage:", err);
    }
  };

  // 4. API Request Trigger Handler
  const handleSearchSubmit = async (searchQuery: string) => {
    setLoadingStage("financials");
    setIsLoading(true);
    setError(null);
    setReportData(null);
    setQuery(searchQuery);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ companyName: searchQuery }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "An error occurred during company analysis execution.");
      }

      setReportData(data);
      if (data.verdict?.rating) {
        saveToHistory(data.ticker, data.companyName, data.verdict.rating);
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      setError(errorMsg);
    } finally {
      setIsLoading(false);
      setLoadingStage("complete");
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col selection:bg-indigo-500/35">
      {/* Glow highlight in background */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-indigo-900/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-violet-900/10 rounded-full blur-3xl pointer-events-none" />

      {/* Navigation Header */}
      <header className="border-b border-zinc-900/80 bg-zinc-950/80 backdrop-blur px-6 py-5 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center font-black text-sm text-white shadow-lg shadow-indigo-500/20">
              Ω
            </div>
            <div>
              <h1 className="text-base font-black tracking-tight leading-none text-zinc-100">
                Scara Research
              </h1>
              <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase mt-1 block">
                LangGraph Multi-Agent Synthesis
              </span>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              OpenAI Engine Active
            </span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow max-w-5xl w-full mx-auto px-6 py-10 space-y-12">
        
        {/* Intro Hero Section */}
        <section className="text-center space-y-4 max-w-2xl mx-auto py-4">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-zinc-100 via-zinc-300 to-zinc-500 bg-clip-text text-transparent">
            AI-Driven Market Due Diligence
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-medium">
            Retrieve real-time fundamentals, perform news sentiment parsing, scan red flags, and synthesize buy/pass verdicts in under 10 seconds.
          </p>
        </section>

        {/* Input Trigger Form */}
        <section aria-label="Search Form">
          <CompanyInput
            onSubmit={handleSearchSubmit}
            isLoading={isLoading}
            initialValue={query}
          />
        </section>
        {/* Empty State / Welcome Section */}
        {!reportData && !isLoading && !error && (
          <section className="bg-zinc-900/30 border border-zinc-900 rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-6 shadow-xl animate-fadeIn">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-3xl">
              🔍
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-zinc-200">Awaiting Research Target</h3>
              <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                Enter a stock ticker or company name above to invoke the multi-agent orchestration pipeline. The agent will execute real-time quote lookups, aggregate recent GNews headlines, calculate leverage ratios, and synthesize a structured recommendation thesis.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
              <span>1. Research nodes</span>
              <span className="hidden sm:inline">•</span>
              <span>2. Sentiment Extraction</span>
              <span className="hidden sm:inline">•</span>
              <span>3. Synthesis Report</span>
              <span className="hidden sm:inline">•</span>
              <span>4. Final Verdict</span>
            </div>
          </section>
        )}

        {/* Progress Stepper Loading Indicator */}
        {isLoading && (
          <div className="space-y-10 animate-fadeIn">
            <section aria-label="Analysis progress status" className="max-w-md mx-auto bg-zinc-900/60 border border-zinc-850 rounded-2xl p-6 shadow-xl space-y-5 overflow-hidden relative">
              {/* Horizontal Progress Track */}
              <div className="absolute top-0 left-0 w-full h-1 bg-zinc-800">
                <div 
                  className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500 ease-out" 
                  style={{ width: `${getProgressPercent(loadingStage)}%` }}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <svg className="animate-spin h-5 w-5 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span className="text-sm font-bold text-zinc-300">Assembling Agent State...</span>
                </div>
                <span className="text-xs font-black text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                  {getProgressPercent(loadingStage)}%
                </span>
              </div>

              {/* Stepper Checklist */}
              <div className="space-y-3.5 pt-2">
                {/* Step 1 */}
                <div className="flex items-center gap-3 text-xs sm:text-sm">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold border ${
                    loadingStage !== "financials" 
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" 
                      : "border-indigo-500 text-indigo-400 bg-indigo-500/5"
                  }`}>
                    {loadingStage !== "financials" ? "✓" : "1"}
                  </div>
                  <span className={loadingStage !== "financials" ? "text-zinc-500 line-through" : "text-zinc-300 font-medium"}>
                    Fetching financial metrics & price history
                  </span>
                </div>

                {/* Step 2 */}
                <div className="flex items-center gap-3 text-xs sm:text-sm">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold border ${
                    loadingStage === "financials"
                      ? "border-zinc-800 text-zinc-600"
                      : loadingStage === "news"
                      ? "border-indigo-500 text-indigo-400 bg-indigo-500/5"
                      : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  }`}>
                    {loadingStage === "analysis" || loadingStage === "decision" || loadingStage === "complete" ? "✓" : "2"}
                  </div>
                  <span className={
                    loadingStage === "financials"
                      ? "text-zinc-600"
                      : loadingStage === "analysis" || loadingStage === "decision" || loadingStage === "complete"
                      ? "text-zinc-500 line-through"
                      : "text-zinc-300 font-medium"
                  }>
                    Retrieving recent press coverage & GNews
                  </span>
                </div>

                {/* Step 3 */}
                <div className="flex items-center gap-3 text-xs sm:text-sm">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold border ${
                    loadingStage === "financials" || loadingStage === "news"
                      ? "border-zinc-800 text-zinc-600"
                      : loadingStage === "analysis"
                      ? "border-indigo-500 text-indigo-400 bg-indigo-500/5"
                      : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  }`}>
                    {loadingStage === "decision" || loadingStage === "complete" ? "✓" : "3"}
                  </div>
                  <span className={
                    loadingStage === "financials" || loadingStage === "news"
                      ? "text-zinc-600"
                      : loadingStage === "decision" || loadingStage === "complete"
                      ? "text-zinc-500 line-through"
                      : "text-zinc-300 font-medium"
                  }>
                    Running GPT-4o-mini Synthesis
                  </span>
                </div>

                {/* Step 4 */}
                <div className="flex items-center gap-3 text-xs sm:text-sm">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold border ${
                    loadingStage === "decision"
                      ? "border-indigo-500 text-indigo-400 bg-indigo-500/5"
                      : loadingStage === "complete"
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                      : "border-zinc-800 text-zinc-600"
                  }`}>
                    {loadingStage === "complete" ? "✓" : "4"}
                  </div>
                  <span className={
                    loadingStage === "complete"
                      ? "text-zinc-500 line-through"
                      : loadingStage === "decision"
                      ? "text-zinc-300 font-medium"
                      : "text-zinc-600"
                  }>
                    Compiling investment rating & rationale
                  </span>
                </div>
              </div>
            </section>

            {/* Skeleton Dashboard Placeholder UI */}
            <div className="space-y-8 animate-pulse">
              {/* 3 Metrics Cards Skeleton */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6 h-40 flex flex-col justify-between">
                    <div className="flex justify-between items-center">
                      <div className="h-3.5 w-24 bg-zinc-800/80 rounded" />
                      <div className="h-6 w-12 bg-zinc-855 rounded-full" />
                    </div>
                    <div className="space-y-2 py-2">
                      <div className="h-3 w-full bg-zinc-800/60 rounded" />
                      <div className="h-3 w-5/6 bg-zinc-850/50 rounded" />
                    </div>
                    <div className="h-2 w-full bg-zinc-850 rounded-full" />
                  </div>
                ))}
              </div>

              {/* Large Report Header Skeleton */}
              <div className="bg-zinc-900/20 border border-zinc-850 rounded-3xl p-8 space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-900 pb-6">
                  <div className="space-y-2">
                    <div className="h-6 w-56 bg-zinc-800 rounded" />
                    <div className="h-4 w-32 bg-zinc-850 rounded" />
                  </div>
                  <div className="h-12 w-28 bg-zinc-800 rounded-xl" />
                </div>
                {/* Executive Summary Skeleton */}
                <div className="space-y-3">
                  <div className="h-3.5 w-full bg-zinc-800/85 rounded" />
                  <div className="h-3.5 w-11/12 bg-zinc-800/70 rounded" />
                  <div className="h-3.5 w-4/5 bg-zinc-850/50 rounded" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Error Notification Alert & Retry Banner */}
        {error && (
          <section aria-label="Error report" className="max-w-2xl mx-auto bg-rose-955/10 border border-rose-900/35 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl animate-fadeIn">
            <div className="flex items-start gap-4">
              <span className="text-2xl mt-0.5 sm:mt-0">⚠️</span>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-rose-400">Analysis Pipeline Failed</h3>
                <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                  {error}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSearchSubmit(query)}
              className="w-full sm:w-auto bg-rose-900/20 border border-rose-800/30 text-rose-300 hover:bg-rose-900/35 hover:border-rose-700/40 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-98 shrink-0"
            >
              Retry Analysis
            </button>
          </section>
        )}

        {/* No-Results State */}
        {reportData && !reportData.success && !isLoading && (
          <section className="bg-amber-955/10 border border-amber-900/25 rounded-2xl p-6 max-w-2xl mx-auto space-y-4 shadow-xl animate-fadeIn">
            <div className="flex items-start gap-4">
              <span className="text-2xl">🔍</span>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-amber-400">No Analysis Results Available</h3>
                <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                  The request for &quot;{reportData.ticker || query}&quot; completed but returned empty analytical output. Please verify that the ticker represents a valid, active publicly traded entity on Yahoo Finance.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Report Dashboard & Visualizations */}
        {reportData && reportData.success && !isLoading && (
          <section aria-label="Analysis report results" className="space-y-8 animate-fadeIn">
            {/* Ratios Metrics Cards */}
            <ScoreCard
              financialHealth={reportData.analysis?.summary ? reportData.analysis.summary : "Fair"}
              growthProspects={reportData.verdict?.rating === "buy" || reportData.verdict?.rating === "strong_buy" ? "High" : "Medium"}
              riskLevel={reportData.redFlags?.length > 2 ? "high" : reportData.redFlags?.length > 0 ? "medium" : "low"}
            />
            
            {/* Primary Report Component */}
            <ResearchReport
              ticker={reportData.ticker}
              companyName={reportData.companyName}
              financialData={reportData.financialData}
              news={reportData.news}
              redFlags={reportData.redFlags}
              analysis={reportData.analysis}
              verdict={reportData.verdict}
              errors={reportData.errors}
            />
          </section>
        )}

        {/* Recent Search History Panel */}
        {recentSearches.length > 0 && !isLoading && (
          <section aria-label="Recent Analyses History" className="max-w-3xl mx-auto border-t border-zinc-900 pt-8 space-y-4">
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest block text-center sm:text-left pl-2">
              Recent Analyses
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
              {recentSearches.map((search) => (
                <button
                  key={search.ticker}
                  type="button"
                  onClick={() => handleSearchSubmit(search.ticker)}
                  className="bg-zinc-900/40 border border-zinc-850 hover:border-indigo-500/40 p-3 rounded-xl hover:bg-zinc-900 transition-all duration-150 cursor-pointer text-left flex flex-col justify-between h-24 group relative overflow-hidden active:scale-98"
                >
                  <div className="absolute top-0 right-0 w-8 h-8 rounded-full bg-zinc-800/10 group-hover:bg-indigo-500/5 blur-sm" />
                  <div className="space-y-0.5">
                    <span className="text-xs font-black text-zinc-300 block uppercase">
                      {search.ticker}
                    </span>
                    <span className="text-[10px] text-zinc-500 block truncate font-medium">
                      {search.companyName}
                    </span>
                  </div>
                  <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded border self-start ${
                    search.rating === "buy" || search.rating === "strong_buy"
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                      : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                  }`}>
                    {search.rating === "buy" || search.rating === "strong_buy" ? "Invest" : "Pass"}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

      </main>

      {/* Footer Branding */}
      <footer className="border-t border-zinc-900/80 bg-zinc-950 px-6 py-6 mt-12 text-center text-xs text-zinc-500">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-medium">
            © {new Date().getFullYear()} Scara Research Agent. All rights reserved.
          </p>
          <p className="text-[10px] uppercase font-bold tracking-widest text-zinc-600">
            Next.js 16 • LangGraph.js • OpenAI GPT-4o-mini
          </p>
        </div>
      </footer>
    </div>
  );
}

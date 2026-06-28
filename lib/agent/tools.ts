/**
 * Reusable helper functions for the AI Investment Research Agent.
 *
 * Contains calculations, heuristic scoring, data normalization, and
 * formatting helpers that are independent of the LangGraph state.
 */

import type { FinancialData, NewsArticle, PricePoint } from "@/types";

// ==========================================
// Data Normalization Helpers
// ==========================================

/**
 * Normalize and combine multiple raw Yahoo Finance queries into a standard FinancialData object.
 *
 * @param symbol The ticker symbol of the company
 * @param quote Raw quote snapshot from Yahoo Finance
 * @param summary Raw company profile summary
 * @param historicalPrices Chronological daily price list
 */
export function normalizeFinancialData(
  symbol: string,
  quote: {
    symbol: string;
    companyName: string;
    currentPrice: number;
    priceChange: number;
    priceChangePercent: number;
    previousClose: number;
    marketCap: number | null;
    trailingPE: number | null;
    forwardPE: number | null;
    dividendYield: number | null;
    fiftyTwoWeekHigh: number | null;
    fiftyTwoWeekLow: number | null;
    averageVolume: number | null;
  },
  summary: {
    companyName: string;
  },
  historicalPrices: {
    prices: PricePoint[];
  }
): FinancialData {
  return {
    symbol,
    companyName: summary.companyName || quote.companyName || symbol,
    currentPrice: quote.currentPrice,
    priceChange: quote.priceChange,
    priceChangePercent: quote.priceChangePercent,
    previousClose: quote.previousClose,
    marketCap: quote.marketCap,
    trailingPE: quote.trailingPE,
    forwardPE: quote.forwardPE,
    dividendYield: quote.dividendYield,
    fiftyTwoWeekHigh: quote.fiftyTwoWeekHigh,
    fiftyTwoWeekLow: quote.fiftyTwoWeekLow,
    averageVolume: quote.averageVolume,
    priceHistory: historicalPrices.prices || [],
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Format retrieved news articles into a clean text outline for LLM context ingestion.
 */
export function formatNews(news: NewsArticle[]): string {
  if (!news || news.length === 0) {
    return "No recent news articles available.";
  }

  return news
    .map((art, idx) => {
      return `[Article ${idx + 1}]
Source:      ${art.source}
Published:   ${art.publishedAt}
Title:       ${art.title}
Summary:     ${art.description}
URL:         ${art.url}`;
    })
    .join("\n\n");
}

// ==========================================
// Financial Calculation Heuristics
// ==========================================

/**
 * Check if the company exhibits YoY revenue decline or operating shrinkage.
 *
 * @param financials Statements metrics (revenueGrowth)
 */
export function detectRevenueDecline(financials: { revenueGrowth: number | null }): boolean {
  if (financials.revenueGrowth === null) {
    return false;
  }
  return financials.revenueGrowth < 0;
}

/**
 * Check if the company exhibits high leverage based on Debt-to-Equity ratio.
 *
 * Supports ratios (e.g. 1.5) and percentages (e.g. 150).
 *
 * @param financials Statements metrics (debtToEquity)
 */
export function detectHighDebt(financials: { debtToEquity: number | null }): boolean {
  if (financials.debtToEquity === null) {
    return false;
  }
  // If expressed as percentage, threshold is 150%. If expressed as ratio, threshold is 1.5.
  return financials.debtToEquity > 150 || (financials.debtToEquity > 1.5 && financials.debtToEquity < 10);
}

/**
 * Perform a composite scoring of financial health indicators.
 *
 * Analyzes liquidity, leverage, profit margins, and revenue momentum.
 *
 * @param financials Key financial statement metrics
 */
export function calculateFinancialHealth(financials: {
  currentRatio: number | null;
  debtToEquity: number | null;
  profitMargin: number | null;
  revenueGrowth: number | null;
}): "Excellent" | "Good" | "Fair" | "Poor" {
  let score = 0;
  let totalMetrics = 0;

  if (financials.currentRatio !== null) {
    totalMetrics++;
    if (financials.currentRatio >= 1.5) score += 2;
    else if (financials.currentRatio >= 1.0) score += 1;
  }

  if (financials.debtToEquity !== null) {
    totalMetrics++;
    const isHigh = detectHighDebt(financials);
    if (!isHigh) score += 2;
    else if (financials.debtToEquity < 300 || financials.debtToEquity < 3.0) score += 1;
  }

  if (financials.profitMargin !== null) {
    totalMetrics++;
    if (financials.profitMargin >= 15) score += 2;
    else if (financials.profitMargin > 0) score += 1;
  }

  if (financials.revenueGrowth !== null) {
    totalMetrics++;
    if (financials.revenueGrowth >= 10) score += 2;
    else if (financials.revenueGrowth >= 0) score += 1;
  }

  if (totalMetrics === 0) return "Fair";

  const percentage = (score / (totalMetrics * 2)) * 100;
  if (percentage >= 80) return "Excellent";
  if (percentage >= 60) return "Good";
  if (percentage >= 40) return "Fair";
  return "Poor";
}

/**
 * Extract positive expansion signals (catalysts) from statements.
 */
export function extractGrowthSignals(financials: {
  revenueGrowth: number | null;
  profitMargin: number | null;
  currentRatio: number | null;
}): string[] {
  const signals: string[] = [];

  if (financials.revenueGrowth !== null && financials.revenueGrowth >= 15) {
    signals.push(`High Growth: YoY revenue growth is strong at ${financials.revenueGrowth.toFixed(2)}%.`);
  }
  if (financials.profitMargin !== null && financials.profitMargin >= 20) {
    signals.push(`Highly Profitable: Net profit margin is excellent at ${financials.profitMargin.toFixed(2)}%.`);
  }
  if (financials.currentRatio !== null && financials.currentRatio >= 2.0) {
    signals.push(`Strong Liquidity: Current ratio is robust at ${financials.currentRatio.toFixed(2)}.`);
  }

  return signals;
}

/**
 * Quantify analysis confidence between 0.1 and 1.0.
 *
 * Confidence is calculated based on:
 * - Data presence (base confidence is 0.7 if financials and news exist).
 * - Risk discount (each red flag decreases confidence by 0.05).
 * - Positive boost (presence of strong growth signals boosts confidence by 0.05).
 *
 * @param hasFinancials True if financial statement is present
 * @param hasNews True if news is present
 * @param redFlagsCount Number of red flags detected
 * @param growthSignalsCount Number of positive growth signals
 */
export function calculateConfidence(
  hasFinancials: boolean,
  hasNews: boolean,
  redFlagsCount: number,
  growthSignalsCount: number
): number {
  if (!hasFinancials) return 0.2; // Severely limited without financial records

  let confidence = 0.7; // Base confidence

  if (hasNews) confidence += 0.1; // News visibility bonus

  // Deduct for red flags
  confidence -= redFlagsCount * 0.05;

  // Add for growth signals
  confidence += growthSignalsCount * 0.05;

  // Bound between 0.1 and 1.0
  return Math.max(0.1, Math.min(1.0, confidence));
}

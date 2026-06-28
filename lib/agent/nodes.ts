/**
 * LangGraph Node Handlers.
 *
 * Implements the ResearchNode, AnalyzeNode, and DecisionNode workflow steps
 * for the AI Investment Research Agent, incorporating modular helpers from tools.ts.
 */

import OpenAI from "openai";
import { AgentState, AgentStateUpdate } from "./state";
import {
  getCompanySummary,
  getFinancialStatements,
  getQuote,
  getHistoricalPrices,
} from "@/lib/data/yahooFinance";
import { getCompanyNews } from "@/lib/data/newsApi";
import { ANALYSIS_SYSTEM_PROMPT, DECISION_SYSTEM_PROMPT } from "./prompts";
import {
  normalizeFinancialData,
  detectRevenueDecline,
  detectHighDebt,
  calculateFinancialHealth,
  calculateConfidence,
  formatNews,
} from "./tools";
import type { NewsArticle, AnalysisResult, InvestmentVerdict } from "@/types";

// ==========================================
// Node 1: ResearchNode
// ==========================================

/**
 * Node: Research
 *
 * 1. Fetches Yahoo Finance quote, summary, statements, and historical prices.
 * 2. Fetches News articles from GNews API using the resolved company name.
 * 3. Detects financial ratios and news keyword warnings (Red Flags) using tools.ts.
 */
export async function researchNode(state: AgentState): Promise<AgentStateUpdate> {
  const ticker = state.ticker;
  if (!ticker) {
    return {
      errors: ["ResearchNode skipped: No ticker symbol provided in state."],
    };
  }

  try {
    // Fetch Yahoo Finance data concurrently
    const [summary, financials, quote, historical] = await Promise.all([
      getCompanySummary(ticker),
      getFinancialStatements(ticker),
      getQuote(ticker),
      getHistoricalPrices(ticker),
    ]);

    // Build normalized FinancialData payload using tools.ts
    const financialData = normalizeFinancialData(ticker, quote, summary, historical);

    // Fetch news based on resolved company name (fall back to ticker)
    const searchName = summary.companyName || ticker;
    let newsArticles: NewsArticle[] = [];
    const errors: string[] = [];

    try {
      newsArticles = await getCompanyNews(searchName, { limit: 10 });
    } catch (newsErr: unknown) {
      const err = newsErr as Error;
      console.warn("GNews fetch failed in ResearchNode. Proceeding without news.", err.message);
      errors.push(`Non-fatal News Fetch Warning: ${err.message || String(newsErr)}`);
    }

    // Programmatic & Sentiment Red Flags Detection using tools.ts
    const redFlags: string[] = [];

    if (financials.netIncome !== null && financials.netIncome < 0) {
      redFlags.push(
        `Negative Net Income: The company reported a net loss of ${financials.netIncome.toLocaleString()} (${
          financials.currency || "USD"
        }).`
      );
    }
    if (detectRevenueDecline(financials)) {
      const growthStr = financials.revenueGrowth !== null ? financials.revenueGrowth.toFixed(2) : "N/A";
      redFlags.push(`Declining Growth: YoY revenue growth is negative at ${growthStr}%.`);
    }
    if (financials.operatingMargin !== null && financials.operatingMargin < 0) {
      redFlags.push(`Operating Loss: Operating margin is negative at ${financials.operatingMargin.toFixed(2)}%.`);
    }
    if (detectHighDebt(financials)) {
      const debtStr = financials.debtToEquity !== null ? financials.debtToEquity.toFixed(2) : "N/A";
      redFlags.push(`High Leverage: Debt-to-Equity ratio is high at ${debtStr}%.`);
    }
    if (financials.currentRatio !== null && financials.currentRatio < 1.0) {
      redFlags.push(
        `Solvency Threat: Current ratio is below 1.0 (${financials.currentRatio.toFixed(2)}), representing short-term liquidity risk.`
      );
    }

    // Heuristically check news headlines for negative keywords
    const redFlagKeywords = ["lawsuit", "sec probe", "investigation", "fraud", "hack", "breach", "bankrupt", "layoff", "deficit"];
    for (const art of newsArticles) {
      const text = `${art.title} ${art.description}`.toLowerCase();
      for (const kw of redFlagKeywords) {
        if (text.includes(kw)) {
          redFlags.push(`News Warning: Keyword "${kw}" found in headline "${art.title}" (${art.source}).`);
          break;
        }
      }
    }

    return {
      companyName: summary.companyName || quote.companyName || ticker,
      financialData,
      news: newsArticles,
      redFlags,
      errors,
    };
  } catch (error: unknown) {
    const err = error as Error;
    return {
      errors: [`ResearchNode failed: ${err.message || String(error)}`],
    };
  }
}

// ==========================================
// Node 2: AnalyzeNode
// ==========================================

/**
 * Node: Analyze
 *
 * 1. Pulls financial statements, news, and red flags.
 * 2. Prompts OpenAI GPT-4o-mini to draft a structured investment report in JSON mode.
 * 3. Validates the JSON schema, falling back to heuristic parsing if OpenAI fails.
 */
export async function analyzeNode(state: AgentState): Promise<AgentStateUpdate> {
  if (!state.financialData) {
    return {
      errors: ["AnalyzeNode skipped: No financial data found in state."],
    };
  }

  // Initialize OpenAI client
  let openai: OpenAI | null = null;
  if (process.env.OPENAI_API_KEY) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  if (openai) {
    try {
      const promptData = {
        companyName: state.companyName,
        ticker: state.ticker,
        financials: state.financialData,
        newsText: formatNews(state.news), // Standardized news formatting via tools.ts
        redFlags: state.redFlags,
      };

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: ANALYSIS_SYSTEM_PROMPT },
          { role: "user", content: `Analyze the following dataset:\n\n${JSON.stringify(promptData, null, 2)}` },
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
      });

      const content = response.choices[0]?.message?.content;
      if (content) {
        const parsed = JSON.parse(content);
        // Verify required JSON elements
        if (parsed.summary && Array.isArray(parsed.sections) && Array.isArray(parsed.keyTakeaways)) {
          return {
            analysis: {
              summary: parsed.summary,
              sections: parsed.sections,
              keyTakeaways: parsed.keyTakeaways,
              strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
              weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses : [],
              generatedAt: new Date().toISOString(),
              model: "gpt-4o-mini",
            },
          };
        }
      }
    } catch (error: unknown) {
      console.warn("AnalyzeNode OpenAI call failed. Initializing local fallback:", error);
    }
  }

  // Fallback to local rule-based analysis generator
  return {
    analysis: runFallbackAnalysis(state),
  };
}

// ==========================================
// Node 3: DecisionNode
// ==========================================

/**
 * Node: Decision
 *
 * 1. Reviews the analysis report, red flags, and financials.
 * 2. Requests GPT-4o-mini to issue a buy/sell/hold verdict, target price, confidence, and citations.
 * 3. Falls back to keyword-based rating rules if OpenAI fails.
 */
export async function decisionNode(state: AgentState): Promise<AgentStateUpdate> {
  if (!state.analysis) {
    return {
      errors: ["DecisionNode skipped: No analysis report found in state."],
    };
  }

  // Initialize OpenAI client
  let openai: OpenAI | null = null;
  if (process.env.OPENAI_API_KEY) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  if (openai) {
    try {
      const promptData = {
        companyName: state.companyName,
        ticker: state.ticker,
        financials: state.financialData,
        redFlags: state.redFlags,
        analysisReport: state.analysis,
      };

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: DECISION_SYSTEM_PROMPT },
          { role: "user", content: `Review the analysis report and dataset:\n\n${JSON.stringify(promptData, null, 2)}` },
        ],
        response_format: { type: "json_object" },
        temperature: 0.1,
      });

      const content = response.choices[0]?.message?.content;
      if (content) {
        const parsed = JSON.parse(content);
        if (parsed.rating && typeof parsed.confidence === "number" && parsed.rationale) {
          // Construct verdict including citations
          const citationsList = Array.isArray(parsed.citations)
            ? parsed.citations
            : state.news.slice(0, 3).map((a) => `${a.source}: ${a.title} (${a.url})`);

          return {
            verdict: {
              rating: parsed.rating,
              confidence: parsed.confidence,
              timeHorizon: parsed.timeHorizon || "medium_term",
              targetPrice: typeof parsed.targetPrice === "number" ? parsed.targetPrice : null,
              rationale: parsed.rationale,
              citations: citationsList,
            },
          };
        }
      }
    } catch (error: unknown) {
      console.warn("DecisionNode OpenAI call failed. Initializing local fallback:", error);
    }
  }

  // Fallback to local rule-based investment verdict engine
  return {
    verdict: runFallbackDecision(state),
  };
}

// ==========================================
// Local Fallback Implementations
// ==========================================

/**
 * Local fallback rule-based analysis generator using tools.ts.
 */
function runFallbackAnalysis(state: AgentState): AnalysisResult {
  const data = state.financialData;
  const redFlagsCount = state.redFlags.length;

  const health = data
    ? calculateFinancialHealth({
        currentRatio: null,
        debtToEquity: null,
        profitMargin: null,
        revenueGrowth: null,
      })
    : "Fair";

  const summary = `Structured financial analysis for ${state.companyName || state.ticker}. The company has a current price of $${
    data?.currentPrice || "N/A"
  } and a market capitalization of $${data?.marketCap ? (data.marketCap / 1e9).toFixed(2) + "B" : "N/A"}. Financial Health is evaluated as: ${health}. There are ${redFlagsCount} red flags identified in the company's financials and news flow.`;

  const sections = [
    {
      title: "Financial Profile",
      content: `The company trades at a P/E ratio of ${
        data?.trailingPE || "N/A"
      }. It has a 52-week range of $${data?.fiftyTwoWeekLow || "N/A"} to $${data?.fiftyTwoWeekHigh || "N/A"}.`,
    },
    {
      title: "Risk Analysis Summary",
      content: `A total of ${redFlagsCount} issues have been detected, including programmatic financial ratios and key news keywords. Key concerns include: ${
        state.redFlags.join("; ") || "None."
      }`,
    },
  ];

  return {
    summary,
    sections,
    keyTakeaways: [
      `Current stock price is $${data?.currentPrice || "N/A"}.`,
      `${redFlagsCount} potential risk factors detected.`,
    ],
    strengths: data && data.priceChangePercent > 0 ? ["Positive short-term price momentum."] : ["Stable market cap profile."],
    weaknesses: state.redFlags.slice(0, 3),
    generatedAt: new Date().toISOString(),
    model: "fallback-heuristics",
  };
}

/**
 * Local fallback rule-based investment verdict engine using tools.ts.
 */
function runFallbackDecision(state: AgentState): InvestmentVerdict & { citations: string[] } {
  const redFlagsCount = state.redFlags.length;

  let rating: "strong_buy" | "buy" | "hold" | "sell" | "strong_sell" = "hold";
  const confidence = calculateConfidence(!!state.financialData, state.news.length > 0, redFlagsCount, 0);
  let rationale = "Lexicon fallback decision. Based on financial variables and red flags count.";

  if (redFlagsCount === 0) {
    rating = "buy";
    rationale = "No red flags detected in financials or news. The company shows a solid baseline profile.";
  } else if (redFlagsCount >= 3) {
    rating = "sell";
    rationale = `Sell rating issued due to multiple (${redFlagsCount}) critical red flags found in the financial statements and news warnings.`;
  } else {
    rating = "hold";
    rationale = `Hold rating issued. There are a few moderate red flags (${redFlagsCount}) that require closer monitoring.`;
  }

  const citations = state.news.slice(0, 3).map((a) => `${a.source}: ${a.title} (${a.url})`);

  return {
    rating,
    confidence,
    timeHorizon: "medium_term",
    targetPrice: state.financialData ? state.financialData.currentPrice * 1.05 : null,
    rationale,
    citations,
  };
}

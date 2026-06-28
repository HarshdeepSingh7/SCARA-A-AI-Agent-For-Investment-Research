/**
 * News API Data Access Layer.
 *
 * Integrates the GNews REST API (https://gnews.io) with OpenAI GPT-4o-mini
 * to retrieve, summarize, and analyze the sentiment of financial news.
 * Includes rate-limiting checks, timeouts, and fallback heuristic modes.
 */

import OpenAI from "openai";
import type { NewsArticle } from "@/types";

// ==========================================
// Type Definitions
// ==========================================

/** Detailed sentiment analysis results returned by extractSentimentHints */
export interface NewsSentiment {
  /** Count of articles classified as positive */
  positiveCount: number;
  /** Count of articles classified as negative */
  negativeCount: number;
  /** Count of articles classified as neutral */
  neutralCount: number;
  /** Aggregate sentiment score between -1.0 (very negative) and 1.0 (very positive) */
  sentimentScore: number;
  /** Overall computed sentiment label */
  overallSentiment: "positive" | "negative" | "neutral";
  /** Bullet points highlighting specific sentiment drivers or findings */
  hints: string[];
}

/** Summarized headline results returned by summarizeHeadlines */
export interface HeadlineSummary {
  /** Concise paragraph summarizing the overall news narrative */
  summary: string;
  /** Major themes identified across all news articles */
  keyThemes: string[];
}

/** Mapped news article extending standard NewsArticle to include a direct headline alias */
export interface MappedNewsArticle extends NewsArticle {
  /** Direct alias for title, matching the prompt's explicit requirement */
  headline: string;
}

// ==========================================
// Error Handling System
// ==========================================

/** Custom error for GNews API data access layer failures */
export class GNewsError extends Error {
  /** Machine-readable error code */
  readonly code: string;
  /** HTTP status code from the server, when available */
  readonly status?: number;
  /** Original underlying error or cause */
  readonly cause?: unknown;

  constructor(message: string, code: string, status?: number, cause?: unknown) {
    super(message);
    this.name = "GNewsError";
    this.code = code;
    this.status = status;
    this.cause = cause;
  }
}

// ==========================================
// Initialization & Helpers
// ==========================================

// Initialize OpenAI client if API key is provided
let openai: OpenAI | null = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

/**
 * Generate a deterministic stable ID for a news article from its URL.
 * Used because GNews v4 does not return unique identifiers.
 */
function generateDeterministicId(url: string): string {
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    const char = url.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return `gnews-${Math.abs(hash).toString(36)}`;
}

// ==========================================
// Core Exports
// ==========================================

interface GNewsArticleRaw {
  title?: string;
  description?: string;
  url?: string;
  image?: string;
  publishedAt?: string;
  source?: {
    name?: string;
    url?: string;
  };
}

/**
 * Fetch recent news articles for a company or search query.
 *
 * Uses the GNews Search endpoint. Maps results to typed articles,
 * implements a 10-second timeout, handles rate-limits, and returns empty array on zero results.
 *
 * @param query Search query term (e.g. company name or ticker)
 * @param options Query modifier options (such as result limits)
 * @throws {GNewsError} On rate-limiting, missing configuration, timeouts, or API failure
 */
export async function getCompanyNews(
  query: string,
  options: { limit?: number } = {}
): Promise<MappedNewsArticle[]> {
  const apiKey = process.env.GNEWS_API_KEY;
  if (!apiKey) {
    throw new GNewsError(
      "GNews API key is not configured. Please define GNEWS_API_KEY in your environment.",
      "CONFIG_MISSING"
    );
  }

  const trimmedQuery = query.trim();
  if (!trimmedQuery) {
    return [];
  }

  const limit = options.limit ?? 10;
  // Construct GNews Search API URL
  const url = `https://gnews.io/api/v4/search?q=${encodeURIComponent(
    trimmedQuery
  )}&lang=en&max=${limit}&apikey=${apiKey}`;

  // Implement AbortController for a strict 10-second timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
      },
    });

    clearTimeout(timeoutId);

    // If HTTP status is not successful, parse and handle appropriately
    if (!response.ok) {
      const status = response.status;
      let errMsg = `GNews API request failed with status code ${status}`;
      let code = "API_FAILURE";

      if (status === 429) {
        errMsg = "GNews API rate limit exceeded (100 requests/day limit on free tier).";
        code = "RATE_LIMIT_EXCEEDED";
      } else if (status === 403 || status === 401) {
        errMsg = "GNews API authentication failed. Verify your GNEWS_API_KEY.";
        code = "AUTHENTICATION_FAILED";
      } else if (status === 400) {
        errMsg = "GNews API validation failed (invalid query parameter format).";
        code = "BAD_REQUEST";
      }

      // Try parsing detailed GNews error message
      try {
        const errorJson = await response.json();
        if (errorJson?.errors && Array.isArray(errorJson.errors)) {
          errMsg += `: ${errorJson.errors.join("; ")}`;
        } else if (typeof errorJson?.errors === "object") {
          errMsg += `: ${JSON.stringify(errorJson.errors)}`;
        }
      } catch {
        // Discard parsing errors if response is not JSON
      }

      throw new GNewsError(errMsg, code, status);
    }

    const data = await response.json();
    const articles = data.articles;

    // Handle no results
    if (!articles || !Array.isArray(articles) || articles.length === 0) {
      return [];
    }

    // Map GNews properties to normalized MappedNewsArticle shape
    return (articles as GNewsArticleRaw[]).map((art, index) => {
      const articleUrl = art.url || "";
      const id = generateDeterministicId(articleUrl || art.title || String(index));
      const title = art.title || "";
      
      return {
        id,
        title,
        headline: title, // Explicit headline alias requested by prompt
        description: art.description || "",
        url: articleUrl,
        source: art.source?.name || "Unknown Source",
        publishedAt: art.publishedAt || new Date().toISOString(),
        imageUrl: art.image || undefined,
      };
    });
  } catch (error: unknown) {
    clearTimeout(timeoutId);

    const err = error as Error;
    if (err.name === "AbortError") {
      throw new GNewsError(
        "GNews API request timed out (limit: 10000ms).",
        "TIMEOUT"
      );
    }

    if (error instanceof GNewsError) {
      throw error;
    }

    throw new GNewsError(
      `Network error or failed to fetch GNews: ${err.message || String(error)}`,
      "NETWORK_FAILURE",
      undefined,
      error
    );
  }
}

/**
 * Summarize headline and description content of news articles.
 *
 * Employs OpenAI GPT-4o-mini to summarize the collective news flow.
 * Falls back to a deterministic rule-based template summary if OpenAI is missing or fails.
 *
 * @param articles Mapped news articles to summarize
 */
export async function summarizeHeadlines(
  articles: NewsArticle[]
): Promise<HeadlineSummary> {
  if (!articles || articles.length === 0) {
    return {
      summary: "No news articles found to summarize.",
      keyThemes: [],
    };
  }

  if (openai) {
    try {
      const articleText = articles
        .map((a, i) => `[${i + 1}] Title: ${a.title}\nDescription: ${a.description}`)
        .join("\n\n");

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are an expert investment research summary assistant. Summarize the provided company news articles and extract 3 to 5 key themes. Return a JSON object matching this schema:\n{\n  \"summary\": \"A high-quality 2-3 sentence overview of the news narrative\",\n  \"keyThemes\": [\"Theme 1\", \"Theme 2\", ...]\n}",
          },
          {
            role: "user",
            content: `Analyze and summarize the following articles:\n\n${articleText}`,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      });

      const content = response.choices[0]?.message?.content;
      if (content) {
        const parsed = JSON.parse(content);
        return {
          summary: parsed.summary || "Summary generation complete.",
          keyThemes: Array.isArray(parsed.keyThemes) ? parsed.keyThemes : [],
        };
      }
    } catch (error) {
      console.warn("OpenAI headline summarization failed. Falling back to rule-based generator.", error);
    }
  }

  // Fallback Rule-Based Summary Generator
  return runRuleBasedSummary(articles);
}

/**
 * Perform sentiment analysis on the articles' headlines and descriptions.
 *
 * Classifies each article as positive, negative, or neutral.
 * Computes counts and an aggregate sentiment score.
 * Employs OpenAI GPT-4o-mini JSON mode, or falls back to a keyword-based lexicon approach.
 *
 * @param articles News articles to classify and analyze
 */
export async function extractSentimentHints(
  articles: NewsArticle[]
): Promise<NewsSentiment> {
  if (!articles || articles.length === 0) {
    return {
      positiveCount: 0,
      negativeCount: 0,
      neutralCount: 0,
      sentimentScore: 0.0,
      overallSentiment: "neutral",
      hints: ["No news articles available for sentiment analysis."],
    };
  }

  if (openai) {
    try {
      const articleText = articles
        .map((a, i) => `[${i + 1}] Title: ${a.title}\nDescription: ${a.description}`)
        .join("\n\n");

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a financial sentiment analyzer. Analyze each article, classify it as "positive", "negative", or "neutral", and compile the statistics.
Compute an overall sentimentScore between -1.0 (very bearish/negative) and 1.0 (very bullish/positive).
Draft 3-5 concise "hints" summarizing the drivers of the sentiment (e.g. key positive catalysts or negative risks).
Return a JSON object conforming exactly to this schema:
{
  "positiveCount": number,
  "negativeCount": number,
  "neutralCount": number,
  "sentimentScore": number,
  "overallSentiment": "positive" | "negative" | "neutral",
  "hints": [string]
}`,
          },
          {
            role: "user",
            content: `Analyze the sentiment of these articles:\n\n${articleText}`,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.1,
      });

      const content = response.choices[0]?.message?.content;
      if (content) {
        const parsed = JSON.parse(content);
        return {
          positiveCount: typeof parsed.positiveCount === "number" ? parsed.positiveCount : 0,
          negativeCount: typeof parsed.negativeCount === "number" ? parsed.negativeCount : 0,
          neutralCount: typeof parsed.neutralCount === "number" ? parsed.neutralCount : 0,
          sentimentScore: typeof parsed.sentimentScore === "number" ? parsed.sentimentScore : 0.0,
          overallSentiment: ["positive", "negative", "neutral"].includes(parsed.overallSentiment)
            ? parsed.overallSentiment
            : "neutral",
          hints: Array.isArray(parsed.hints) ? parsed.hints : [],
        };
      }
    } catch (error) {
      console.warn("OpenAI sentiment extraction failed. Falling back to rule-based keyword lexicon.", error);
    }
  }

  // Fallback Rule-Based Lexicon Classifier
  return runRuleBasedSentiment(articles);
}

// ==========================================
// Heuristic Fallback Algorithms
// ==========================================

/**
 * Rule-based heuristic to summarize articles when OpenAI is unavailable.
 */
function runRuleBasedSummary(articles: NewsArticle[]): HeadlineSummary {
  const sources = Array.from(new Set(articles.map((a) => a.source)));
  const topHeadlines = articles.slice(0, 3).map((a) => `"${a.title}" (${a.source})`);

  const summary = `Retrieved ${articles.length} news items across ${
    sources.length
  } publishers (including ${sources.slice(0, 3).join(", ")}). Key headlines include ${topHeadlines.join(
    ", and "
  )}. The general coverage discusses recent business developments, industry conditions, and investor interest.`;

  // Heuristically map key words in titles/descriptions to standard themes
  const themeMap: { [keyword: string]: string } = {
    revenue: "Financial Performance",
    earnings: "Financial Performance",
    profit: "Financial Performance",
    growth: "Business Expansion",
    expand: "Business Expansion",
    acquisition: "Mergers & Acquisitions",
    partnership: "Strategic Alliances",
    lawsuit: "Legal & Regulatory",
    investigation: "Legal & Regulatory",
    product: "Product Innovation",
    launch: "Product Innovation",
    ai: "Artificial Intelligence",
    tech: "Technology Adoption",
    layoff: "Labor & Restructuring",
    hiring: "Labor & Restructuring",
  };

  const detectedThemes = new Set<string>();
  for (const art of articles) {
    const text = `${art.title} ${art.description}`.toLowerCase();
    for (const [kw, theme] of Object.entries(themeMap)) {
      if (text.includes(kw)) {
        detectedThemes.add(theme);
      }
    }
  }

  // Default themes if none are detected
  if (detectedThemes.size === 0) {
    detectedThemes.add("General Corporate Updates");
    detectedThemes.add("Market Trends");
  }

  return {
    summary,
    keyThemes: Array.from(detectedThemes).slice(0, 5),
  };
}

/**
 * Keyword-based lexicon sentiment analyzer when OpenAI is unavailable.
 */
function runRuleBasedSentiment(articles: NewsArticle[]): NewsSentiment {
  // Lexicons
  const positiveWords = [
    "growth", "gain", "profit", "up", "higher", "buy", "upgrade", "beat", "success",
    "expansion", "positive", "strong", "bullish", "soar", "surge", "innovative", "partnership",
    "dividend", "raise", "increase", "optimistic", "outperform", "lead", "leading", "boost",
    "accelerate", "revenue", "expand", "beat expectation"
  ];

  const negativeWords = [
    "decline", "loss", "drop", "down", "lower", "sell", "downgrade", "miss", "fail",
    "lawsuit", "fine", "investigation", "cut", "debt", "negative", "weak", "bearish",
    "fall", "plunge", "deficit", "warn", "warning", "layoff", "restructure", "dispute",
    "risk", "slump", "scandal", "controversy", "underperform", "shrink", "slowdown"
  ];

  let positiveCount = 0;
  let negativeCount = 0;
  let neutralCount = 0;

  const positiveDrivers: string[] = [];
  const negativeDrivers: string[] = [];

  for (const article of articles) {
    const text = `${article.title} ${article.description}`.toLowerCase();

    let posScore = 0;
    let negScore = 0;

    for (const word of positiveWords) {
      const regex = new RegExp(`\\b${word}\\b`, "g");
      const matches = text.match(regex);
      if (matches) posScore += matches.length;
    }

    for (const word of negativeWords) {
      const regex = new RegExp(`\\b${word}\\b`, "g");
      const matches = text.match(regex);
      if (matches) negScore += matches.length;
    }

    if (posScore > negScore) {
      positiveCount++;
      if (positiveDrivers.length < 2) {
        positiveDrivers.push(`"${article.title}" contains positive keywords (${posScore} hits).`);
      }
    } else if (negScore > posScore) {
      negativeCount++;
      if (negativeDrivers.length < 2) {
        negativeDrivers.push(`"${article.title}" indicates headwind or downside risk (${negScore} hits).`);
      }
    } else {
      neutralCount++;
    }
  }

  const total = articles.length;
  const sentimentScore = total > 0 ? (positiveCount - negativeCount) / total : 0;

  let overallSentiment: "positive" | "negative" | "neutral" = "neutral";
  if (sentimentScore > 0.15) {
    overallSentiment = "positive";
  } else if (sentimentScore < -0.15) {
    overallSentiment = "negative";
  }

  // Construct structured hints based on heuristics
  const hints: string[] = [];
  if (positiveDrivers.length > 0) {
    hints.push(`Upward sentiment drivers found in ${positiveCount} articles highlighting growth or positive catalysts.`);
    positiveDrivers.forEach((d) => hints.push(`Positive catalyst: ${d}`));
  }
  if (negativeDrivers.length > 0) {
    hints.push(`Downward pressure or risk signals found in ${negativeCount} articles highlighting corporate or macro challenges.`);
    negativeDrivers.forEach((d) => hints.push(`Risk factor: ${d}`));
  }
  if (neutralCount > 0) {
    hints.push(`${neutralCount} articles reported stable, standard developments with no strong sentiment indicators.`);
  }

  if (hints.length === 0) {
    hints.push("Balanced headlines coverage; no distinct sentiment direction detected.");
  }

  return {
    positiveCount,
    negativeCount,
    neutralCount,
    sentimentScore,
    overallSentiment,
    hints: hints.slice(0, 5),
  };
}

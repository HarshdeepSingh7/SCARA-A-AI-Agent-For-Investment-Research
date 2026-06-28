/**
 * Central type definitions for the AI Investment Research Agent.
 *
 * All interfaces are designed for LangGraph partial state updates: nodes return
 * subsets of AgentState fields, which merge into the full graph state.
 */

/** Pipeline stage identifiers tracked in ResearchState.stage */
export type ResearchStage =
  | "idle"
  | "fetching_financials"
  | "fetching_news"
  | "analyzing"
  | "complete"
  | "error";

/** Investment recommendation rating scale */
export type VerdictRating =
  | "strong_buy"
  | "buy"
  | "hold"
  | "sell"
  | "strong_sell";

/** Aggregated and per-factor risk severity levels */
export type RiskLevel = "low" | "medium" | "high" | "critical";

/** Suggested holding period for the investment verdict */
export type TimeHorizon = "short_term" | "medium_term" | "long_term";

/**
 * User-provided input that initiates a research run.
 * Passed to the LangGraph entry node and echoed in API responses.
 */
export interface CompanyInput {
  /** Stock ticker symbol in uppercase (e.g. "AAPL", "MSFT") */
  ticker: string;

  /** Optional resolved company name; used as a fallback GNews search term */
  companyName?: string;

  /** Number of months of historical OHLCV data to retrieve (default: 6) */
  historyMonths?: number;

  /** Maximum number of news articles to fetch from GNews (default: 10) */
  newsLimit?: number;
}

/**
 * Single OHLCV data point for price history charts and trend analysis.
 */
export interface PricePoint {
  /** ISO 8601 calendar date for the trading session (YYYY-MM-DD) */
  date: string;

  /** Session opening price in USD */
  open: number;

  /** Session high price in USD */
  high: number;

  /** Session low price in USD */
  low: number;

  /** Session closing price in USD */
  close: number;

  /** Number of shares traded during the session */
  volume: number;
}

/**
 * Normalized market data fetched from yahoo-finance2.
 * Populated by the financial-data node and consumed by analysis nodes.
 */
export interface FinancialData {
  /** Ticker symbol this dataset belongs to */
  symbol: string;

  /** Full company name from quote metadata */
  companyName: string;

  /** Latest traded or closing price in USD */
  currentPrice: number;

  /** Absolute change from previous close in USD */
  priceChange: number;

  /** Percentage change from previous close (e.g. 1.25 for +1.25%) */
  priceChangePercent: number;

  /** Previous session closing price in USD */
  previousClose: number;

  /** Total market capitalization in USD; null when unavailable */
  marketCap: number | null;

  /** Trailing twelve-month price-to-earnings ratio; null when unavailable */
  trailingPE: number | null;

  /** Forward price-to-earnings ratio; null when unavailable */
  forwardPE: number | null;

  /** Annual dividend yield as a percentage (e.g. 0.52 for 0.52%); null when unavailable */
  dividendYield: number | null;

  /** Highest price over the trailing 52 weeks in USD; null when unavailable */
  fiftyTwoWeekHigh: number | null;

  /** Lowest price over the trailing 52 weeks in USD; null when unavailable */
  fiftyTwoWeekLow: number | null;

  /** Average daily trading volume; null when unavailable */
  averageVolume: number | null;

  /** Chronological OHLCV series for charting and momentum analysis */
  priceHistory: PricePoint[];

  /** ISO 8601 timestamp when this data was fetched from Yahoo Finance */
  fetchedAt: string;
}

/**
 * Single company match from a Yahoo Finance symbol search.
 */
export interface CompanySearchMatch {
  /** Resolved ticker symbol */
  symbol: string;

  /** Short display name; null when unavailable */
  shortName: string | null;

  /** Full company name; null when unavailable */
  longName: string | null;

  /** Exchange code (e.g. "NMS", "NYQ") */
  exchange: string;

  /** Instrument type (e.g. "EQUITY", "ETF") */
  quoteType: string;

  /** Business sector; null when unavailable */
  sector: string | null;

  /** Industry classification; null when unavailable */
  industry: string | null;
}

/**
 * Normalized result from searchCompany().
 */
export interface CompanySearchResult {
  /** Original search query string */
  query: string;

  /** Ranked list of matching instruments */
  matches: CompanySearchMatch[];

  /** ISO 8601 timestamp when the search was performed */
  fetchedAt: string;
}

/**
 * Company profile and business overview from quoteSummary modules.
 */
export interface CompanySummary {
  /** Ticker symbol */
  symbol: string;

  /** Primary company display name */
  companyName: string;

  /** Business sector; null when unavailable */
  sector: string | null;

  /** Industry classification; null when unavailable */
  industry: string | null;

  /** Corporate website URL; null when unavailable */
  website: string | null;

  /** Headquarters country; null when unavailable */
  country: string | null;

  /** Full-time employee count; null when unavailable */
  employees: number | null;

  /** Long-form business description; null when unavailable */
  businessSummary: string | null;

  /** Market capitalization in USD; null when unavailable */
  marketCap: number | null;

  /** ISO 8601 timestamp when the summary was fetched */
  fetchedAt: string;
}

/**
 * Key financial metrics extracted from Yahoo Finance for fundamental analysis.
 * Percentage fields are expressed as human-readable percentages (e.g. 25.5 = 25.5%).
 */
export interface FinancialStatements {
  /** Ticker symbol */
  symbol: string;

  /** Reporting currency code; null when unavailable */
  currency: string | null;

  /** Total revenue in reporting currency; null when unavailable */
  revenue: number | null;

  /** Net income in reporting currency; null when unavailable */
  netIncome: number | null;

  /** Operating margin as a percentage; null when unavailable */
  operatingMargin: number | null;

  /** Net profit margin as a percentage; null when unavailable */
  profitMargin: number | null;

  /** Debt-to-equity ratio; null when unavailable */
  debtToEquity: number | null;

  /** Current ratio (current assets / current liabilities); null when unavailable */
  currentRatio: number | null;

  /** Trailing price-to-earnings ratio; null when unavailable */
  peRatio: number | null;

  /** Trailing earnings per share in USD; null when unavailable */
  eps: number | null;

  /** Free cash flow in reporting currency; operating cash flow used as fallback */
  cashFlow: number | null;

  /** Year-over-year revenue growth as a percentage; null when unavailable */
  revenueGrowth: number | null;

  /** Market capitalization in USD; null when unavailable */
  marketCap: number | null;

  /** Dividend yield as a percentage; null when unavailable */
  dividendYield: number | null;

  /** 52-week high price in USD; null when unavailable */
  fiftyTwoWeekHigh: number | null;

  /** 52-week low price in USD; null when unavailable */
  fiftyTwoWeekLow: number | null;

  /** ISO 8601 timestamp when metrics were fetched */
  fetchedAt: string;
}

/**
 * Real-time or delayed quote snapshot from Yahoo Finance.
 */
export interface QuoteData {
  /** Ticker symbol */
  symbol: string;

  /** Company display name */
  companyName: string;

  /** Latest traded or regular market price */
  currentPrice: number;

  /** Absolute change from previous close */
  priceChange: number;

  /** Percentage change from previous close */
  priceChangePercent: number;

  /** Previous session closing price */
  previousClose: number;

  /** Market capitalization; null when unavailable */
  marketCap: number | null;

  /** Trailing P/E ratio; null when unavailable */
  trailingPE: number | null;

  /** Forward P/E ratio; null when unavailable */
  forwardPE: number | null;

  /** Dividend yield as a percentage; null when unavailable */
  dividendYield: number | null;

  /** 52-week high price; null when unavailable */
  fiftyTwoWeekHigh: number | null;

  /** 52-week low price; null when unavailable */
  fiftyTwoWeekLow: number | null;

  /** Average daily volume; null when unavailable */
  averageVolume: number | null;

  /** Quote currency code (e.g. "USD") */
  currency: string;

  /** Current market session state (e.g. "REGULAR", "CLOSED") */
  marketState: string;

  /** ISO 8601 timestamp when the quote was fetched */
  fetchedAt: string;
}

/**
 * Historical OHLCV price series for a ticker over a date range.
 */
export interface HistoricalPricesResult {
  /** Ticker symbol */
  symbol: string;

  /** ISO 8601 start date of the requested range (YYYY-MM-DD) */
  periodStart: string;

  /** ISO 8601 end date of the requested range (YYYY-MM-DD) */
  periodEnd: string;

  /** Chronological OHLCV data points (oldest first) */
  prices: PricePoint[];

  /** ISO 8601 timestamp when prices were fetched */
  fetchedAt: string;
}

/**
 * Normalized financial news article from the GNews API.
 * Stored in AgentState.newsArticles and rendered in the NewsPanel.
 */
export interface NewsArticle {
  /** Stable article identifier from GNews or a deterministic hash */
  id: string;

  /** Article headline */
  title: string;

  /** Short summary or lede text */
  description: string;

  /** Canonical URL to the full article */
  url: string;

  /** Publisher or source name (e.g. "Reuters", "Bloomberg") */
  source: string;

  /** ISO 8601 publication timestamp */
  publishedAt: string;

  /** Optional thumbnail image URL */
  imageUrl?: string;
}

/**
 * Pipeline progress metadata updated by each LangGraph node.
 * Enables UI loading states and observability without inspecting nullable data fields.
 */
export interface ResearchState {
  /** Current stage in the research pipeline */
  stage: ResearchStage;

  /** Human-readable status message suitable for UI display */
  message: string;

  /** ISO 8601 timestamp when the research run started */
  startedAt: string;

  /** ISO 8601 timestamp of the most recent state transition */
  updatedAt: string;

  /** True when all pipeline steps completed without fatal errors */
  isComplete: boolean;
}

/**
 * Named section within a structured LLM analysis report.
 */
export interface AnalysisSection {
  /** Section heading (e.g. "Business Overview", "Competitive Landscape") */
  title: string;

  /** Markdown or plain-text body content for the section */
  content: string;
}

/**
 * Structured output from the GPT-4o-mini analysis node.
 * Null on AgentState until the analyzing stage completes.
 */
export interface AnalysisResult {
  /** Executive summary of the investment research (2–4 paragraphs) */
  summary: string;

  /** Ordered narrative sections comprising the full report */
  sections: AnalysisSection[];

  /** Concise bullet-point takeaways for quick scanning */
  keyTakeaways: string[];

  /** Notable company or stock strengths identified during analysis */
  strengths: string[];

  /** Notable weaknesses or headwinds identified during analysis */
  weaknesses: string[];

  /** ISO 8601 timestamp when this analysis was generated */
  generatedAt: string;

  /** OpenAI model identifier used for generation (e.g. "gpt-4o-mini") */
  model: string;
}

/**
 * Final buy/hold/sell recommendation produced by the verdict node.
 */
export interface InvestmentVerdict {
  /** Recommended action on a five-point scale */
  rating: VerdictRating;

  /** Model confidence from 0 (no confidence) to 1 (full confidence) */
  confidence: number;

  /** Primary rationale supporting the recommendation */
  rationale: string;

  /** Suggested holding period for the thesis */
  timeHorizon: TimeHorizon;

  /** Analyst-style target price in USD; null when not estimated */
  targetPrice: number | null;

  /** News sources and data points cited for this verdict */
  citations?: string[];
}

/**
 * Individual risk factor identified during risk assessment.
 */
export interface RiskFactor {
  /** Risk category label (e.g. "Market", "Regulatory", "Competitive") */
  category: string;

  /** Detailed description of the specific risk */
  description: string;

  /** Severity assigned to this individual factor */
  severity: RiskLevel;
}

/**
 * Structured risk evaluation produced by the risk assessment node.
 */
export interface RiskAssessment {
  /** Aggregated risk level across all identified factors */
  overallRisk: RiskLevel;

  /** Enumerated risk factors with per-factor severity */
  factors: RiskFactor[];

  /** Suggested mitigations or monitoring actions for the investor */
  mitigations: string[];
}

/**
 * Full LangGraph agent state.
 *
 * Nodes return Partial<AgentState> patches; LangGraph merges them into this
 * shape. Nullable fields start as null and are populated as the pipeline runs.
 */
export interface AgentState {
  /** User input that triggered this research run */
  companyInput: CompanyInput;

  /** Normalized Yahoo Finance data; null until the fetch_financials node completes */
  financialData: FinancialData | null;

  /** GNews articles relevant to the company; empty array until fetch_news completes */
  newsArticles: NewsArticle[];

  /** Pipeline progress metadata updated by every node */
  researchState: ResearchState;

  /** LLM-generated research report; null until the analyze node completes */
  analysisResult: AnalysisResult | null;

  /** Investment recommendation; null until the verdict node completes */
  investmentVerdict: InvestmentVerdict | null;

  /** Risk evaluation; null until the assess_risk node completes */
  riskAssessment: RiskAssessment | null;

  /** Non-fatal errors collected during the pipeline (append-only via reducer) */
  errors: string[];
}

/**
 * Partial state patch returned by LangGraph nodes.
 * Use this as the return type for node handlers to enforce safe partial updates.
 */
export type AgentStateUpdate = Partial<AgentState>;

/**
 * Complete research payload returned by POST /api/analyze on success.
 * Assembled from final AgentState after the graph run completes.
 */
export interface ResearchResponse {
  /** Analyzed ticker symbol (uppercase) */
  ticker: string;

  /** Resolved company display name */
  companyName: string;

  /** Market data snapshot used in the analysis */
  financialData: FinancialData;

  /** News articles incorporated into the research */
  newsArticles: NewsArticle[];

  /** Full structured analysis report */
  analysis: AnalysisResult;

  /** Investment recommendation */
  verdict: InvestmentVerdict;

  /** Risk profile assessment */
  risk: RiskAssessment;

  /** Final pipeline state at completion */
  researchState: ResearchState;

  /** ISO 8601 timestamp when the response was assembled */
  completedAt: string;
}

/**
 * Generic successful API response envelope.
 * Wraps typed payloads for consistent client-side parsing.
 */
export interface ApiResponse<T> {
  /** Discriminator indicating a successful response */
  success: true;

  /** Typed response payload */
  data: T;

  /** ISO 8601 timestamp of the response */
  timestamp: string;
}

/**
 * Standardized API error envelope returned on validation or server failures.
 */
export interface ApiError {
  /** Discriminator indicating a failed response */
  success: false;

  /** Machine-readable error code (e.g. "INVALID_TICKER", "AGENT_FAILED") */
  code: string;

  /** Human-readable error message safe to display in the UI */
  message: string;

  /** Optional field-level validation errors keyed by field name */
  details?: Record<string, string[]>;

  /** ISO 8601 timestamp of the error response */
  timestamp: string;
}

/** Discriminated union for type-safe API result handling on the client */
export type ApiResult<T> = ApiResponse<T> | ApiError;

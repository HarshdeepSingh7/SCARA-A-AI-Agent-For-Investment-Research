/**
 * Yahoo Finance data access layer.
 *
 * Wraps yahoo-finance2 with typed async helpers, error handling, and
 * normalized return shapes for the LangGraph agent and API routes.
 */

import YahooFinance from "yahoo-finance2";
import type {
  CompanySearchMatch,
  CompanySearchResult,
  CompanySummary,
  FinancialStatements,
  HistoricalPricesResult,
  PricePoint,
  QuoteData,
} from "@/types";

/** Shared Yahoo Finance client instance (server-side only) */
const yahooFinance = new YahooFinance();

/** Custom error for Yahoo Finance data layer failures */
export class YahooFinanceError extends Error {
  /** Machine-readable error code */
  readonly code: string;

  /** Ticker symbol associated with the failure, when applicable */
  readonly symbol?: string;

  /** Original underlying error */
  readonly cause?: unknown;

  constructor(
    message: string,
    code: string,
    symbol?: string,
    cause?: unknown,
  ) {
    super(message);
    this.name = "YahooFinanceError";
    this.code = code;
    this.symbol = symbol;
    this.cause = cause;
  }
}

/** Options for searchCompany() */
export interface SearchCompanyOptions {
  /** Maximum number of matches to return (default: 10) */
  limit?: number;
}

/** Options for getHistoricalPrices() */
export interface HistoricalPricesOptions {
  /** Number of months of history to retrieve (default: 6) */
  months?: number;
}

/** Minimal shape for fundamentals time-series financials rows */
interface FundamentalsFinancialsRow {
  totalRevenue?: number;
  netIncome?: number;
  netIncomeCommonStockholders?: number;
}

/** Minimal shape for fundamentals time-series cash-flow rows */
interface FundamentalsCashFlowRow {
  freeCashFlow?: number;
  operatingCashFlow?: number;
}

/** Normalize a ticker to uppercase trimmed form */
function normalizeTicker(ticker: string): string {
  return ticker.trim().toUpperCase();
}

/** Current ISO 8601 timestamp */
function nowIso(): string {
  return new Date().toISOString();
}

/** Format a Date as YYYY-MM-DD */
function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Compute a calendar date N months before today */
function monthsAgo(months: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return formatDate(date);
}

/** Safely coerce an unknown value to a finite number or fallback */
function toNumber(
  value: unknown,
  fallback: number | null = null,
): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return fallback;
}

/** Convert Yahoo decimal ratio (0.255) to percentage (25.5) */
function decimalToPercent(value: unknown): number | null {
  const decimal = toNumber(value);
  if (decimal === null) {
    return null;
  }
  return decimal * 100;
}

/** Pick the first non-null numeric value from candidates */
function firstNumber(...candidates: unknown[]): number | null {
  for (const candidate of candidates) {
    const value = toNumber(candidate);
    if (value !== null) {
      return value;
    }
  }
  return null;
}

/** Pick the first non-empty string from candidates */
function firstString(...candidates: unknown[]): string | null {
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  return null;
}

/** Wrap unknown errors in YahooFinanceError with context */
function rethrowYahooError(
  error: unknown,
  message: string,
  code: string,
  symbol?: string,
): never {
  if (error instanceof YahooFinanceError) {
    throw error;
  }

  throw new YahooFinanceError(message, code, symbol, error);
}

/**
 * Search for companies and tickers by name or symbol.
 *
 * Uses `yahooFinance.search()` and returns normalized equity matches suitable
 * for autocomplete or resolving a user query to a ticker before analysis.
 */
export async function searchCompany(
  query: string,
  options: SearchCompanyOptions = {},
): Promise<CompanySearchResult> {
  const trimmedQuery = query.trim();

  if (!trimmedQuery) {
    throw new YahooFinanceError(
      "Search query cannot be empty.",
      "INVALID_QUERY",
    );
  }

  const limit = options.limit ?? 10;

  try {
    const result = await yahooFinance.search(trimmedQuery, {
      quotesCount: limit,
      newsCount: 0,
    });

    const matches: CompanySearchMatch[] = (result.quotes ?? [])
      .filter(
        (quote): quote is typeof quote & { symbol: string } =>
          quote.isYahooFinance === true && typeof quote.symbol === "string",
      )
      .slice(0, limit)
      .map((quote) => ({
        symbol: quote.symbol,
        shortName: firstString(quote.shortname),
        longName: firstString(quote.longname),
        exchange:
          typeof quote.exchange === "string" ? quote.exchange : "UNKNOWN",
        quoteType:
          "quoteType" in quote && typeof quote.quoteType === "string"
            ? quote.quoteType
            : "UNKNOWN",
        sector:
          "sector" in quote && typeof quote.sector === "string"
            ? quote.sector
            : null,
        industry:
          "industry" in quote && typeof quote.industry === "string"
            ? quote.industry
            : null,
      }));

    return {
      query: trimmedQuery,
      matches,
      fetchedAt: nowIso(),
    };
  } catch (error) {
    rethrowYahooError(
      error,
      `Failed to search companies for "${trimmedQuery}".`,
      "SEARCH_FAILED",
    );
  }
}

/**
 * Fetch company profile and business overview.
 *
 * Uses `quoteSummary()` with profile modules to return sector, industry,
 * employee count, business summary, and market cap for agent context.
 */
export async function getCompanySummary(
  ticker: string,
): Promise<CompanySummary> {
  const symbol = normalizeTicker(ticker);

  if (!symbol) {
    throw new YahooFinanceError(
      "Ticker symbol cannot be empty.",
      "INVALID_TICKER",
    );
  }

  try {
    const summary = await yahooFinance.quoteSummary(symbol, {
      modules: ["summaryProfile", "summaryDetail", "price"],
    });

    const profile = summary.summaryProfile;
    const detail = summary.summaryDetail;
    const price = summary.price;

    const companyName =
      firstString(
        profile?.name,
        price?.longName,
        price?.shortName,
        summary.quoteType?.longName,
        summary.quoteType?.shortName,
      ) ?? symbol;

    return {
      symbol,
      companyName,
      sector: firstString(profile?.sector, profile?.sectorDisp),
      industry: firstString(profile?.industry, profile?.industryDisp),
      website: firstString(profile?.website),
      country: firstString(profile?.country),
      employees: toNumber(profile?.fullTimeEmployees),
      businessSummary: firstString(
        profile?.longBusinessSummary,
        profile?.description,
      ),
      marketCap: firstNumber(detail?.marketCap, price?.marketCap),
      fetchedAt: nowIso(),
    };
  } catch (error) {
    rethrowYahooError(
      error,
      `Failed to fetch company summary for "${symbol}".`,
      "SUMMARY_FAILED",
      symbol,
    );
  }
}

/**
 * Fetch and extract key financial statement metrics.
 *
 * Combines `quoteSummary()` (financialData, defaultKeyStatistics, summaryDetail)
 * with `fundamentalsTimeSeries()` fallbacks for revenue, net income, and cash
 * flow when summary modules return incomplete data.
 */
export async function getFinancialStatements(
  ticker: string,
): Promise<FinancialStatements> {
  const symbol = normalizeTicker(ticker);

  if (!symbol) {
    throw new YahooFinanceError(
      "Ticker symbol cannot be empty.",
      "INVALID_TICKER",
    );
  }

  try {
    const [quoteSummaryResult, fundamentalsResult, cashFlowResult] =
      await Promise.all([
        yahooFinance.quoteSummary(symbol, {
          modules: [
            "financialData",
            "defaultKeyStatistics",
            "summaryDetail",
            "price",
          ],
        }),
        yahooFinance
          .fundamentalsTimeSeries(symbol, {
            period1: monthsAgo(24),
            type: "trailing",
            module: "financials",
          })
          .then((rows) => rows as FundamentalsFinancialsRow[])
          .catch((): FundamentalsFinancialsRow[] => []),
        yahooFinance
          .fundamentalsTimeSeries(symbol, {
            period1: monthsAgo(24),
            type: "trailing",
            module: "cash-flow",
          })
          .then((rows) => rows as FundamentalsCashFlowRow[])
          .catch((): FundamentalsCashFlowRow[] => []),
      ]);

    const financialData = quoteSummaryResult.financialData;
    const keyStats = quoteSummaryResult.defaultKeyStatistics;
    const detail = quoteSummaryResult.summaryDetail;
    const price = quoteSummaryResult.price;

    const latestFundamentals = fundamentalsResult.at(
      -1,
    ) as FundamentalsFinancialsRow | undefined;
    const latestCashFlow = cashFlowResult.at(-1) as
      | FundamentalsCashFlowRow
      | undefined;

    const revenue = firstNumber(
      financialData?.totalRevenue,
      latestFundamentals?.totalRevenue,
    );

    const netIncome = firstNumber(
      keyStats?.netIncomeToCommon,
      latestFundamentals?.netIncome,
      latestFundamentals?.netIncomeCommonStockholders,
    );

    const cashFlow = firstNumber(
      financialData?.freeCashflow,
      latestCashFlow?.freeCashFlow,
      financialData?.operatingCashflow,
      latestCashFlow?.operatingCashFlow,
    );

    return {
      symbol,
      currency:
        firstString(
          financialData?.financialCurrency,
          detail?.currency,
          price?.currency,
        ) ?? null,
      revenue,
      netIncome,
      operatingMargin: decimalToPercent(financialData?.operatingMargins),
      profitMargin: firstNumber(
        decimalToPercent(financialData?.profitMargins),
        decimalToPercent(keyStats?.profitMargins),
      ),
      debtToEquity: toNumber(financialData?.debtToEquity),
      currentRatio: toNumber(financialData?.currentRatio),
      peRatio: toNumber(detail?.trailingPE),
      eps: firstNumber(keyStats?.trailingEps, keyStats?.forwardEps),
      cashFlow,
      revenueGrowth: decimalToPercent(financialData?.revenueGrowth),
      marketCap: firstNumber(detail?.marketCap, price?.marketCap),
      dividendYield: firstNumber(
        decimalToPercent(detail?.dividendYield),
        decimalToPercent(detail?.trailingAnnualDividendYield),
        decimalToPercent(detail?.fiveYearAvgDividendYield),
      ),
      fiftyTwoWeekHigh: firstNumber(detail?.fiftyTwoWeekHigh, price?.fiftyTwoWeekHigh),
      fiftyTwoWeekLow: firstNumber(detail?.fiftyTwoWeekLow, price?.fiftyTwoWeekLow),
      fetchedAt: nowIso(),
    };
  } catch (error) {
    rethrowYahooError(
      error,
      `Failed to fetch financial statements for "${symbol}".`,
      "FINANCIALS_FAILED",
      symbol,
    );
  }
}

/**
 * Fetch a live quote snapshot for a ticker.
 *
 * Uses `quote()` for current price, change, volume, valuation ratios, and
 * 52-week range — optimized for real-time display and agent price context.
 */
export async function getQuote(ticker: string): Promise<QuoteData> {
  const symbol = normalizeTicker(ticker);

  if (!symbol) {
    throw new YahooFinanceError(
      "Ticker symbol cannot be empty.",
      "INVALID_TICKER",
    );
  }

  try {
    const quote = await yahooFinance.quote(symbol);

    if (!quote || typeof quote !== "object" || !("symbol" in quote)) {
      throw new YahooFinanceError(
        `No quote data returned for "${symbol}".`,
        "QUOTE_NOT_FOUND",
        symbol,
      );
    }

    const currentPrice = firstNumber(quote.regularMarketPrice, quote.postMarketPrice);

    if (currentPrice === null) {
      throw new YahooFinanceError(
        `Quote for "${symbol}" is missing a market price.`,
        "QUOTE_INCOMPLETE",
        symbol,
      );
    }

    const companyName =
      firstString(quote.longName, quote.shortName, quote.symbol) ?? symbol;

    const previousClose =
      firstNumber(
        quote.regularMarketPreviousClose,
        quote.previousClose,
      ) ?? currentPrice;

    const priceChange =
      firstNumber(quote.regularMarketChange) ??
      currentPrice - previousClose;

    const priceChangePercent =
      firstNumber(quote.regularMarketChangePercent) ??
      (previousClose !== 0
        ? ((currentPrice - previousClose) / previousClose) * 100
        : 0);

    return {
      symbol: quote.symbol ?? symbol,
      companyName,
      currentPrice,
      priceChange,
      priceChangePercent,
      previousClose,
      marketCap: toNumber(quote.marketCap),
      trailingPE: toNumber(quote.trailingPE),
      forwardPE: toNumber(quote.forwardPE),
      dividendYield: firstNumber(
        decimalToPercent(quote.trailingAnnualDividendYield),
        decimalToPercent(quote.dividendYield),
      ),
      fiftyTwoWeekHigh: toNumber(quote.fiftyTwoWeekHigh),
      fiftyTwoWeekLow: toNumber(quote.fiftyTwoWeekLow),
      averageVolume: firstNumber(
        quote.averageDailyVolume3Month,
        quote.averageDailyVolume10Day,
        quote.averageVolume,
      ),
      currency: firstString(quote.currency) ?? "USD",
      marketState:
        typeof quote.marketState === "string" ? quote.marketState : "UNKNOWN",
      fetchedAt: nowIso(),
    };
  } catch (error) {
    rethrowYahooError(
      error,
      `Failed to fetch quote for "${symbol}".`,
      "QUOTE_FAILED",
      symbol,
    );
  }
}

/**
 * Fetch historical daily OHLCV prices for charting and trend analysis.
 *
 * Uses `historical()` with a configurable lookback window and returns a
 * chronologically sorted series mapped to the shared PricePoint type.
 */
export async function getHistoricalPrices(
  ticker: string,
  options: HistoricalPricesOptions = {},
): Promise<HistoricalPricesResult> {
  const symbol = normalizeTicker(ticker);

  if (!symbol) {
    throw new YahooFinanceError(
      "Ticker symbol cannot be empty.",
      "INVALID_TICKER",
    );
  }

  const months = options.months ?? 6;
  const periodStart = monthsAgo(months);
  const periodEnd = formatDate(new Date());

  try {
    const rows = await yahooFinance.historical(symbol, {
      period1: periodStart,
      period2: periodEnd,
      interval: "1d",
    });

    const prices: PricePoint[] = (rows ?? [])
      .map((row) => ({
        date: formatDate(row.date),
        open: toNumber(row.open, 0) ?? 0,
        high: toNumber(row.high, 0) ?? 0,
        low: toNumber(row.low, 0) ?? 0,
        close: toNumber(row.close, 0) ?? 0,
        volume: toNumber(row.volume, 0) ?? 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      symbol,
      periodStart,
      periodEnd,
      prices,
      fetchedAt: nowIso(),
    };
  } catch (error) {
    rethrowYahooError(
      error,
      `Failed to fetch historical prices for "${symbol}".`,
      "HISTORICAL_FAILED",
      symbol,
    );
  }
}

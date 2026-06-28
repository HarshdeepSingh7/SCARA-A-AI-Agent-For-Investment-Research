/**
 * Yahoo Finance data access layer (legacy path).
 * Re-exports from lib/data/yahooFinance.ts.
 */
export {
  YahooFinanceError,
  getCompanySummary,
  getFinancialStatements,
  getHistoricalPrices,
  getQuote,
  searchCompany,
} from "./yahooFinance";

export type {
  HistoricalPricesOptions,
  SearchCompanyOptions,
} from "./yahooFinance";

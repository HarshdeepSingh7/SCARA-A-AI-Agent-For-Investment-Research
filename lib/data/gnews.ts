/**
 * GNews API client.
 *
 * Fetches recent financial news articles for a ticker or company name
 * using the GNews REST API (https://gnews.io) and GNEWS_API_KEY.
 */

export {
  GNewsError,
  getCompanyNews,
  summarizeHeadlines,
  extractSentimentHints,
} from "./newsApi";

export type {
  NewsSentiment,
  HeadlineSummary,
  MappedNewsArticle,
} from "./newsApi";


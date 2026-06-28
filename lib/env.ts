/**
 * Environment variable validation and typed accessors.
 *
 * Centralizes OPENAI_API_KEY and GNEWS_API_KEY reads so API routes and
 * the LangGraph agent fail fast when secrets are missing in production.
 */

// TODO: Validate and export typed env vars from process.env.

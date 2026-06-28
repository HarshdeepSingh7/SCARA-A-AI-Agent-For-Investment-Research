/**
 * POST /api/analyze — Investment Research Analysis Endpoint.
 *
 * Receives a company name or ticker, resolves it to a ticker if necessary,
 * executes the sequential LangGraph agent pipeline (Research -> Analyze -> Decision),
 * and returns the compiled data and verdict.
 */

import { NextRequest, NextResponse } from "next/server";
import { graph } from "@/lib/agent/graph";
import { searchCompany, YahooFinanceError } from "@/lib/data/yahooFinance";

export async function POST(request: NextRequest) {
  try {
    // 1. Parse and validate JSON request body
    let body: { companyName?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Malformed request body. Please provide valid JSON." },
        { status: 400 }
      );
    }

    const { companyName } = body;

    // 2. Validate input presence and type
    if (!companyName || typeof companyName !== "string" || !companyName.trim()) {
      return NextResponse.json(
        { error: "Missing or invalid 'companyName' parameter. A non-empty string is required." },
        { status: 400 }
      );
    }

    const query = companyName.trim();
    let ticker = query.toUpperCase();

    // 3. Resolve Company Name to Ticker Symbol
    // If the input is not in a standard ticker format (e.g. 1-5 alphabetic chars), query Yahoo search.
    const isTickerFormat = /^[A-Z]{1,5}$/.test(ticker);
    if (!isTickerFormat) {
      console.log(`Resolving descriptive name "${query}" to ticker...`);
      try {
        const searchResult = await searchCompany(query);
        if (!searchResult.matches || searchResult.matches.length === 0) {
          return NextResponse.json(
            { error: `Could not resolve company name "${query}" to a valid trading ticker.` },
            { status: 404 }
          );
        }
        // Take the highest ranked ticker match
        ticker = searchResult.matches[0].symbol;
        console.log(`Resolved "${query}" to symbol: ${ticker}`);
      } catch (searchErr: unknown) {
        const err = searchErr as Error;
        const status = searchErr instanceof YahooFinanceError ? 404 : 500;
        return NextResponse.json(
          { error: `Failed to resolve company name: ${err.message || String(searchErr)}` },
          { status }
        );
      }
    }

    // 4. Execute the LangGraph Agent Workflow
    console.log(`Executing LangGraph research pipeline for ticker: ${ticker}`);
    const resultState = await graph.invoke({ ticker });

    // 5. Handle Agent Execution and Data Failure states
    // If financialData is null, the research node failed to load any company data.
    if (!resultState.financialData) {
      return NextResponse.json(
        {
          error: `Failed to fetch financial data for symbol "${ticker}". Please verify the symbol is active.`,
          errors: resultState.errors,
        },
        { status: 404 }
      );
    }

    // 6. Return compiled structured JSON response
    return NextResponse.json({
      success: true,
      ticker: resultState.ticker || ticker,
      companyName: resultState.companyName,
      financialData: resultState.financialData,
      news: resultState.news || [],
      redFlags: resultState.redFlags || [],
      analysis: resultState.analysis,
      verdict: resultState.verdict,
      errors: resultState.errors || [],
    });
  } catch (error: unknown) {
    // 7. Global exception safety handler
    const err = error as Error;
    console.error("Critical error in /api/analyze endpoint:", err);
    return NextResponse.json(
      {
        error: "An unexpected error occurred during analysis execution.",
        details: err.message || String(error),
      },
      { status: 500 }
    );
  }
}

import { graph } from "./graph";
import fs from "fs";
import path from "path";

// Simple manual .env loader to load variables without requiring 'dotenv' dependency
function loadEnv() {
  const rootDir = path.resolve(__dirname, "../../");
  const envPaths = [
    path.resolve(rootDir, ".env.local"),
    path.resolve(rootDir, ".env"),
  ];

  for (const envPath of envPaths) {
    if (fs.existsSync(envPath)) {
      console.log(`Loading environment from: ${path.basename(envPath)}`);
      const content = fs.readFileSync(envPath, "utf-8");
      for (const line of content.split("\n")) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
          const eqIdx = trimmed.indexOf("=");
          const key = trimmed.slice(0, eqIdx).trim();
          let val = trimmed.slice(eqIdx + 1).trim();
          // Strip quotes if present
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          if (!process.env[key]) {
            process.env[key] = val;
          }
        }
      }
    }
  }
}

// Execute environment loader
loadEnv();

async function runTests() {
  console.log("\n==================================================");
  console.log("Running LangGraph AI Agent Workflow Tests");
  console.log("==================================================");
  console.log("GNEWS_API_KEY status:", process.env.GNEWS_API_KEY ? "Present" : "Missing");
  console.log("OPENAI_API_KEY status:", process.env.OPENAI_API_KEY ? "Present" : "Missing");

  const ticker = "AAPL";
  console.log(`\nInvoking graph with ticker: ${ticker}`);

  try {
    const finalState = await graph.invoke({ ticker });

    console.log("\n--------------------------------------------------");
    console.log("Graph Execution Output");
    console.log("--------------------------------------------------");
    console.log(`Resolved Ticker:  ${finalState.ticker}`);
    console.log(`Resolved Company: ${finalState.companyName}`);
    console.log(`Errors Collected: ${finalState.errors.length}`);
    if (finalState.errors.length > 0) {
      console.log("Errors Details:", finalState.errors);
    }

    console.log(`Financial Data Fetched: ${finalState.financialData ? "YES" : "NO"}`);
    if (finalState.financialData) {
      console.log(`  Current Price: $${finalState.financialData.currentPrice}`);
      console.log(`  Price Change:  $${finalState.financialData.priceChange} (${finalState.financialData.priceChangePercent.toFixed(2)}%)`);
      const cap = finalState.financialData.marketCap;
      console.log(`  Market Cap:    $${cap ? (cap / 1e9).toFixed(2) + "B" : "N/A"}`);
      console.log(`  52-Week Range: $${finalState.financialData.fiftyTwoWeekLow} - $${finalState.financialData.fiftyTwoWeekHigh}`);
      console.log(`  Price History: ${finalState.financialData.priceHistory.length} trading days`);
    }

    console.log(`News Articles Fetched: ${finalState.news.length}`);
    console.log(`Red Flags Detected:   ${finalState.redFlags.length}`);
    finalState.redFlags.forEach((rf) => console.log(`  - ${rf}`));

    console.log("\n--------------------------------------------------");
    console.log("Analysis Report Output (AnalyzeNode)");
    console.log("--------------------------------------------------");
    if (finalState.analysis) {
      console.log(`Model Used:  ${finalState.analysis.model}`);
      console.log(`Summary:     ${finalState.analysis.summary}`);
      console.log(`Key Takeaways:`);
      finalState.analysis.keyTakeaways.forEach((t) => console.log(`  - ${t}`));
      console.log(`Strengths:   ${JSON.stringify(finalState.analysis.strengths)}`);
      console.log(`Weaknesses:  ${JSON.stringify(finalState.analysis.weaknesses)}`);
      console.log(`Sections Generated: ${finalState.analysis.sections.length}`);
      finalState.analysis.sections.forEach((sec) => {
        console.log(`  * Section: ${sec.title}`);
        console.log(`    Content Snippet: ${sec.content.slice(0, 100)}...`);
      });
    } else {
      console.log("No analysis report generated!");
    }

    console.log("\n--------------------------------------------------");
    console.log("Final Investment Verdict Output (DecisionNode)");
    console.log("--------------------------------------------------");
    if (finalState.verdict) {
      console.log(`Rating:         ${finalState.verdict.rating.toUpperCase()}`);
      console.log(`Confidence:     ${(finalState.verdict.confidence * 100).toFixed(0)}%`);
      console.log(`Time Horizon:   ${finalState.verdict.timeHorizon}`);
      console.log(`Target Price:   $${finalState.verdict.targetPrice ?? "N/A"}`);
      console.log(`Rationale:      ${finalState.verdict.rationale}`);
      const citations = finalState.verdict.citations;
      if (citations && Array.isArray(citations)) {
        console.log(`Citations Attached: ${citations.length}`);
        citations.forEach((cit) => console.log(`  - ${cit}`));
      }
    } else {
      console.log("No investment verdict generated!");
    }

    console.log("\n==================================================");
    console.log("Graph Tests Completed Successfully!");
    console.log("==================================================");
  } catch (error) {
    console.error("Graph execution failed with error:", error);
  }
}

runTests();

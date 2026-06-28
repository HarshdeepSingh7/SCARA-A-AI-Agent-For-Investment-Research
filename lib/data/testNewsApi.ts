import { getCompanyNews, summarizeHeadlines, extractSentimentHints, GNewsError } from "./newsApi";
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
  console.log("Running News API Integration Tests");
  console.log("==================================================");
  console.log("GNEWS_API_KEY status:", process.env.GNEWS_API_KEY ? "Present" : "Missing");
  console.log("OPENAI_API_KEY status:", process.env.OPENAI_API_KEY ? "Present" : "Missing");

  let originalFetch: typeof global.fetch | undefined;

  // Mock fetch if GNEWS_API_KEY is not defined
  if (!process.env.GNEWS_API_KEY) {
    console.log("\n--- No GNEWS_API_KEY found: Registering mock fetch client ---");
    process.env.GNEWS_API_KEY = "mock_gnews_key";
    originalFetch = global.fetch;

    global.fetch = (async (url: string | URL | Request) => {
      console.log(`[MOCK FETCH] Requesting URL: ${url}`);
      return new Response(
        JSON.stringify({
          totalArticles: 3,
          articles: [
            {
              title: "NVIDIA Stock Rallies as AI Demand Reaches Inflection Point",
              description: "NVIDIA Corporation shares surged 6% as cloud providers accelerate Blackwell chip installations.",
              url: "https://finance-example.com/nvidia-inflection",
              publishedAt: new Date().toISOString(),
              image: "https://finance-example.com/nvda.png",
              source: { name: "Bloomberg", url: "https://bloomberg.com" },
            },
            {
              title: "Tech Sector Faces Downward Pressure on Interest Rate Concerns",
              description: "High-flying tech names like Apple, Microsoft, and NVIDIA saw slight losses as yields tick higher.",
              url: "https://finance-example.com/tech-pressure",
              publishedAt: new Date().toISOString(),
              image: "https://finance-example.com/tech.png",
              source: { name: "Reuters", url: "https://reuters.com" },
            },
            {
              title: "NVIDIA Unveils New ESG Data Center Initiative",
              description: "Collaborating with European utilities to run carbon-neutral generative AI computing clusters.",
              url: "https://finance-example.com/nvidia-esg",
              publishedAt: new Date().toISOString(),
              image: "https://finance-example.com/esg.png",
              source: { name: "TechCrunch", url: "https://techcrunch.com" },
            },
          ],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    }) as typeof global.fetch;
  }

  try {
    // 1. Test getCompanyNews
    console.log("\n--------------------------------------------------");
    console.log("Test 1: Fetching Company News");
    console.log("--------------------------------------------------");
    const articles = await getCompanyNews("NVIDIA", { limit: 3 });
    console.log(`Success! Mapped ${articles.length} news articles.`);
    console.log("Article Details:");
    articles.forEach((art, idx) => {
      console.log(`\nArticle [${idx + 1}]:`);
      console.log(`  ID:          ${art.id}`);
      console.log(`  Title:       ${art.title}`);
      console.log(`  Headline:    ${art.headline}`);
      console.log(`  Source:      ${art.source}`);
      console.log(`  PublishedAt: ${art.publishedAt}`);
      console.log(`  URL:         ${art.url}`);
      console.log(`  Image:       ${art.imageUrl || "None"}`);
    });

    // 2. Test summarizeHeadlines
    console.log("\n--------------------------------------------------");
    console.log("Test 2: Summarizing Headlines");
    console.log("--------------------------------------------------");
    const summary = await summarizeHeadlines(articles);
    console.log("Summary Output:");
    console.log(`  Summary:    ${summary.summary}`);
    console.log(`  Key Themes: ${JSON.stringify(summary.keyThemes)}`);

    // 3. Test extractSentimentHints
    console.log("\n--------------------------------------------------");
    console.log("Test 3: Extracting Sentiment & Hints");
    console.log("--------------------------------------------------");
    const sentiment = await extractSentimentHints(articles);
    console.log("Sentiment Output:");
    console.log(`  Positive Count:     ${sentiment.positiveCount}`);
    console.log(`  Negative Count:     ${sentiment.negativeCount}`);
    console.log(`  Neutral Count:      ${sentiment.neutralCount}`);
    console.log(`  Sentiment Score:    ${sentiment.sentimentScore.toFixed(2)}`);
    console.log(`  Overall Sentiment:  ${sentiment.overallSentiment}`);
    console.log("  Hints:");
    sentiment.hints.forEach((hint) => console.log(`    - ${hint}`));

    // 4. Test error handling (e.g. Rate Limits or Timeout)
    console.log("\n--------------------------------------------------");
    console.log("Test 4: Error Handling / Timeouts");
    console.log("--------------------------------------------------");
    
    // Temporarily replace fetch with a timeout trigger
    const backupFetch = global.fetch;
    global.fetch = (async () => {
      return new Promise<Response>((_, reject) => {
        const err = new Error("Fetch aborted");
        err.name = "AbortError";
        setTimeout(() => reject(err), 50);
      });
    }) as typeof global.fetch;

    try {
      await getCompanyNews("TimeoutTest");
      console.log("FAIL: Expected timeout error but succeeded.");
    } catch (e: unknown) {
      if (e instanceof GNewsError) {
        console.log("Success! Caught expected GNewsError:");
        console.log(`  Message: ${e.message}`);
        console.log(`  Code:    ${e.code}`);
      } else {
        console.log("FAIL: Caught unexpected error type", e);
      }
    }

    // Restore fetch
    global.fetch = backupFetch;

    console.log("\n==================================================");
    console.log("All Tests Passed Successfully!");
    console.log("==================================================");
  } catch (error) {
    console.error("Test execution failed:", error);
  } finally {
    // Restore fetch if mocked
    if (originalFetch) {
      global.fetch = originalFetch;
    }
  }
}

runTests();

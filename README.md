# Scara Research Agent

Scara Research is a production-ready, multi-agent AI investment research assistant designed to automate corporate due diligence. Built using **Next.js 15+ (App Router)** and **LangGraph.js**, the platform orchestrates real-time financial market lookups, news sentiment mining, leverage profiling, and synthesis of structured buy/pass verdicts.

---

## 🗺️ Architecture & Pipeline Flow

The agent models analytical reasoning as a sequential state graph, moving from raw data extraction to deep valuation analysis and finally confidence-adjusted verdicts.

    User([HTTP POST /api/analyze]) -->
    |companyName| Resolution[Ticker Resolution]
    Resolution -->
    |Resolved Ticker| Graph[LangGraph Workflow]
    
    subgraph LangGraph Orchestration
        Graph --> 
        ResearchNode[ResearchNode]
        ResearchNode -->
        |Yahoo Finance & GNews| AnalyzeNode[AnalyzeNode]
        AnalyzeNode -->
        |GPT-4o-mini Report Synthesis| DecisionNode[DecisionNode]
        DecisionNode -->
        |Confidence & Citations| FinalState[Final State]
    end

    FinalState -->
    |Structured JSON| User

1. **Ticker Resolution**: Checks if the user supplied a ticker (e.g. `NVDA`). If not, it performs a search query on Yahoo Finance to resolve company names like `"Apple"` or `"Microsoft"` to their official trading symbol.
2. **Research Node**: Asynchronously pulls time-series prices, key statistics (Trailing/Forward P/E, 52-Week Range), financial health indicators, and optional GNews API coverage.
3. **Analyze Node**: Evaluates metrics against strict investment guidelines (e.g. detecting high debt, operating declines) and invokes GPT-4o-mini using JSON schema validation to produce structured investment theses.
4. **Decision Node**: Translates findings into a final `INVEST` (buy/strong_buy) or `PASS` (hold/sell/strong_sell) recommendation, computes confidence weights, and attaches citations.

---

## 🛠️ Tech Stack

- **Core Framework**: Next.js 15+ (App Router)
- **Language**: TypeScript (Strict mode enabled)
- **Agent Orchestration**: LangGraph.js (StateGraph & Channels)
- **Styling & UI**: Tailwind CSS (Custom glassmorphic system)
- **Data Integrations**: 
  - `yahoo-finance2` (Market quotes and fundamentals)
  - `GNews API` (Sentiment coverage)
- **Chart Visualizations**: Recharts (Responsive Area Chart with dynamic gradients)
- **AI Synthesis**: OpenAI GPT-4o-mini (Structured Outputs)

---

## 📂 Folder Structure

```
├── app/
│   ├── api/
│   │   └── analyze/
│   │       └── route.ts         # Post endpoint orchestrating the LangGraph
│   ├── globals.css              # Custom utility animations (fadeIn, scaleIn)
│   ├── layout.tsx               # Next.js root layout
│   └── page.tsx                 # Scara Research interactive landing page
├── components/
│   ├── CompanyInput.tsx         # Search box with query validation & suggestions
│   ├── PriceChart.tsx           # Recharts area graph tracking price histories
│   ├── ResearchReport.tsx       # Core report dashboard with accordions
│   ├── ScoreCard.tsx            # KPI Scorecards mapping financial health & risk
│   └── VerdictBadge.tsx         # Double-pill recommendation verdict indicator
├── lib/
│   ├── agent/
│   │   ├── graph.ts             # StateGraph workflow compile config
│   │   ├── nodes.ts             # Research, Analyze, and Decision node steps
│   │   ├── state.ts             # LangGraph state interface channels
│   │   └── tools.ts             # Independent metrics math helper functions
│   └── data/
│       └── newsApi.ts           # GNews API client fetching sentiment signals
├── types/
│   └── index.ts                 # Full TypeScript typings for AgentState
├── .env.example                 # Environment variables config template
├── next.config.ts               # Next.js config
├── tsconfig.json                # Strict TypeScript configuration
└── package.json                 # Core dependencies and scripts
```

---

## 🚀 Installation & Local Setup

### Prerequisites
Ensure you have **Node.js 18+** installed.

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd assignment
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Copy `.env.example` to `.env` and fill in your keys:
   ```bash
   cp .env.example .env
   ```

4. **Running Locally**:
   Start the Next.js development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

5. **Type Checking & Linting**:
   ```bash
   npm run typecheck
   # and
   npm run lint
   ```

---

## ⚙️ Environment Variables

Configure these keys in your `.env` or cloud deployment settings:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `OPENAI_API_KEY` | **Yes** | OpenAI API token for GPT-4o-mini analysis. |
| `GNEWS_API_KEY` | No (Fallback active) | GNews API token for media headlines tracking. |

---

## 📡 API Usage

### Post Analysis Query
- **Endpoint**: `/api/analyze`
- **Method**: `POST`
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "companyName": "NVIDIA"
  }
  ```

- **Example Response (200 OK)**:
  ```json
  {
    "success": true,
    "ticker": "NVDA",
    "companyName": "NVIDIA Corporation",
    "financialData": {
      "symbol": "NVDA",
      "currentPrice": 127.4,
      "priceChangePercent": 2.4,
      "priceHistory": [
        { "date": "2026-06-26", "close": 127.4 }
      ]
    },
    "news": [],
    "redFlags": [],
    "analysis": {
      "summary": "Excellent",
      "sections": [
        { "title": "Valuation Summary", "content": "NVIDIA trades at a high P/E ratio but demonstrates strong margins." }
      ],
      "strengths": [ "Industry leadership in AI", "High operating margin" ],
      "weaknesses": [ "High valuation multiples" ]
    },
    "verdict": {
      "rating": "buy",
      "confidence": 0.85,
      "targetPrice": 145.0,
      "rationale": "Strong financial position offset slightly by high multiples. Decisive Buy recommendation.",
      "citations": [ "Yahoo Finance fundamentals", "GPT-4o margins review" ]
    },
    "errors": []
  }
  ```

---

## 📈 Future Improvements

- **Vector Database RAG**: Feed SEC filings (10-K, 10-Q) into a vector database (e.g. Pinecone) to parse balance sheets with precision.
- **WebSocket Streaming**: Stream LangGraph node executions progressively to display granular intermediate log outputs to the client.
- **Portfolio Tracking**: Add authentication and permit users to bookmark target analysis results in active watchlists.

---

## ☁️ Deployment to Vercel

This repository is optimized for one-click deployment to **Vercel**:

1. Push your code repository to GitHub, GitLab, or Bitbucket.
2. Link the repository to your Vercel Dashboard.
3. Configure the `OPENAI_API_KEY` and `GNEWS_API_KEY` Environment Variables.
4. Vercel will automatically detect Next.js settings, build the application (`npm run build`), and deploy the edge routes.

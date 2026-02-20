# CrossLister - AI-Powered Cross-Border E-Commerce Listing Optimization

## Project Overview

CrossLister is an AI agent application that generates optimized product listings for e-commerce marketplaces (Amazon US/UK/DE/JP, Shopify). Users input product information, and a ReAct (Reasoning + Acting) agent orchestrates keyword research and listing validation to produce SEO-optimized titles, bullet points, and descriptions.

**Current Status: Phase 1 MVP** — keyword research uses simulated data; listing validation is real.

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript 5
- **UI**: Tailwind CSS v4 + shadcn/ui (Radix UI) + Lucide icons
- **LLM**: OpenAI-compatible API (via `openai` SDK), tool definitions use Anthropic format and convert at runtime
- **Build**: PostCSS, ESLint 9

## Commands

```bash
npm run dev      # Start dev server at localhost:3000
npm run build    # Production build
npm start        # Start production server
npm run lint     # Run ESLint
```

No test suite configured yet.

## Project Structure

```
src/
├── app/
│   ├── layout.tsx                    # Root layout with metadata
│   ├── page.tsx                      # Main page — left: form, right: results (client component)
│   ├── globals.css                   # Tailwind + theme CSS variables
│   └── api/agent/generate/route.ts   # POST → SSE stream, each agent step pushed as event
├── components/
│   ├── ListingForm.tsx               # Product input form (title, desc, category, market, features, price)
│   ├── ListingPreview.tsx            # Tab-based result display (formatted preview + raw JSON)
│   ├── AgentThinking.tsx             # Real-time agent step visualization (thinking/tool_call/tool_result/output)
│   └── ui/                           # shadcn/ui components (button, input, textarea, select, card, label, badge, tabs, separator)
├── lib/
│   ├── agents/copywriter.ts          # Agent config, system prompt, user message builder, JSON output parser
│   ├── llm/claude.ts                 # ReAct agent loop — LLM call → tool dispatch → iterate until text-only response
│   ├── tools/
│   │   ├── searchKeywords.ts         # search_keywords tool — simulated keyword DB by category (Phase 1)
│   │   └── checkLimits.ts            # check_listing_limits tool — real validation (char limits, prohibited content, scoring)
│   └── utils.ts                      # cn() utility (clsx + tailwind-merge)
└── types/
    ├── listing.ts                    # ProductInput, GeneratedListing, ListingResult, AgentStep
    └── agent.ts                      # ToolDefinition, AgentConfig, ToolHandler
```

## Architecture

### Data Flow

```
ListingForm (client) → POST /api/agent/generate → SSE stream
  ← event: step (AgentStep)     # real-time per-step push
  ← event: step (AgentStep)     # ...repeated for each step
  ← event: done (ListingResult) # final result with listing + metadata
  ← event: error (if failed)
```

Frontend uses `fetch` + `ReadableStream` reader to parse SSE events incrementally and update `steps` state on each `step` event.

### ReAct Agent Loop (`src/lib/llm/claude.ts`)

1. Send system prompt + user message + tool definitions to LLM
2. If LLM returns tool_calls → execute via toolHandlers Map → append results → loop
3. If LLM returns text only (no tool calls) → extract JSON listing from text → done
4. Max 6 iterations, then timeout

### Agent Workflow (defined in system prompt, `src/lib/agents/copywriter.ts`)

1. Call `search_keywords` — research relevant keywords by category/marketplace
2. Generate listing — title (3-5 keywords), 5 bullets (each starts with CAPITALIZED phrase), description
3. Call `check_listing_limits` — validate against marketplace rules
4. If validation fails → fix issues → re-validate
5. Output final JSON: `{ title, bullets[], description, keywords[], score, suggestions[] }`

### Tool System

Tool definitions use **Anthropic format** (`name`, `description`, `input_schema`) and convert to OpenAI function calling format at runtime via `toOpenAITools()`. This makes the tool layer provider-agnostic — can switch LLM providers by changing only `src/lib/llm/claude.ts`.

Tool handlers are registered in a `Map<string, ToolHandler>` for decoupled dispatch.

### Available Tools

| Tool | File | Status | Purpose |
|------|------|--------|---------|
| `search_keywords` | `src/lib/tools/searchKeywords.ts` | Simulated (Phase 1) | Returns keywords with volume/competition by category. Uses hardcoded DB for kitchen/electronics/beauty + default fallback |
| `check_listing_limits` | `src/lib/tools/checkLimits.ts` | Real | Validates title/bullet/description against marketplace char limits, checks prohibited patterns, computes 0-100 score |

### Marketplace Limits (from `checkLimits.ts`)

| Marketplace | Title Max | Bullet Max | Bullet Count | Desc Max |
|-------------|-----------|------------|--------------|----------|
| Amazon US/UK/DE | 200 chars | 500 chars | 5 | 2000 chars |
| Amazon JP | 500 chars | 500 chars | 5 | 2000 chars |
| Shopify | 255 chars | 1000 chars | 10 | 5000 chars |

## Key Types

```typescript
// Input from user
interface ProductInput {
  title: string; description: string; category: string; targetMarket: string;
  keyFeatures?: string; priceRange?: string;
}

// Agent output (parsed from LLM JSON)
interface GeneratedListing {
  title: string; bullets: string[]; description: string;
  keywords: string[]; score: number; suggestions: string[];
}

// Full API response
interface ListingResult {
  listing: GeneratedListing;
  agentSteps: AgentStep[];
  metadata: { model: string; totalTokens: number; durationMs: number; };
}

// Agent step for process visualization
interface AgentStep {
  type: "thinking" | "tool_call" | "tool_result" | "output";
  content: string; toolName?: string; toolInput?: Record<string, unknown>;
  toolResult?: unknown; timestamp: number;
}
```

## Environment Variables

```env
OPENAI_API_KEY=<required>          # OpenAI-compatible API key
OPENAI_BASE_URL=<optional>         # Custom endpoint (for proxies/compatible APIs)
AGENT_MODEL=<optional>             # Model name, defaults to "gpt-4o-mini"
```

All API calls are server-side only. Keys are not exposed to the frontend.

## Code Conventions

- Path alias: `@/*` maps to `./src/*`
- shadcn/ui style: "new-york" variant, "neutral" base color
- Client components are marked with `"use client"` directive
- API routes use Next.js App Router convention (`route.ts` with exported HTTP method functions)
- Tool definitions and handlers are co-located in the same file, exported separately

## Phase 1 Limitations / Phase 2 TODO

- **Keyword research is simulated** — `searchKeywords.ts` uses a hardcoded JSON database. Phase 2 should integrate real APIs (Amazon SP-API, DataForSEO, etc.)
- **No persistence** — stateless, no database. Phase 2 may need to save listings, user history
- **No authentication** — no user system. Phase 2 needs auth for multi-user support
- **No test suite** — no unit/integration tests configured
- **No CI/CD pipeline**
- **Single agent** — only Copywriter Agent exists. Phase 2 could add SEO Analyst, Image Optimizer, etc.
- **Error recovery** — agent loop is single-shot, no retry on partial failure
- **Limited categories** — keyword DB only covers kitchen/electronics/beauty + generic fallback

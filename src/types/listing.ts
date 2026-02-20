export interface ProductInput {
  title: string;
  description: string;
  category: string;
  targetMarket: string;
  keyFeatures?: string;
  priceRange?: string;
}

export interface GeneratedListing {
  title: string;
  bullets: string[];
  description: string;
  keywords: string[];
  score: number;
  suggestions: string[];
}

export interface ListingResult {
  listing: GeneratedListing;
  agentSteps: AgentStep[];
  metadata: {
    model: string;
    totalTokens: number;
    durationMs: number;
  };
}

export interface AgentStep {
  type: "thinking" | "tool_call" | "tool_result" | "output";
  content: string;
  toolName?: string;
  toolInput?: Record<string, unknown>;
  toolResult?: unknown;
  timestamp: number;
}

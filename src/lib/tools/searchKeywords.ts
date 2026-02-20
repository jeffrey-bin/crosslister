import type { ToolHandler, ToolDefinition } from "@/types/agent";

/**
 * Tool: search_keywords
 * Searches for relevant high-volume keywords for a product category.
 * Phase 1: Returns simulated keyword data.
 * Phase 2+: Will integrate with real keyword APIs (e.g., Amazon SP-API, DataForSEO).
 */

export const searchKeywordsToolDef: ToolDefinition = {
  name: "search_keywords",
  description:
    "Search for relevant high-volume keywords for a product on the target marketplace. " +
    "Returns a list of keywords with estimated search volume and competition level. " +
    "Use this to find the best keywords to include in the listing title and bullets.",
  input_schema: {
    type: "object" as const,
    properties: {
      product_category: {
        type: "string",
        description: "The product category (e.g., 'kitchen tools', 'electronics', 'beauty')",
      },
      product_name: {
        type: "string",
        description: "The main product name or type",
      },
      marketplace: {
        type: "string",
        enum: ["amazon_us", "amazon_uk", "amazon_de", "amazon_jp", "shopify"],
        description: "Target marketplace for keyword research",
      },
    },
    required: ["product_category", "product_name", "marketplace"],
  },
};

// Simulated keyword database for Phase 1 MVP
const KEYWORD_DB: Record<string, Array<{ keyword: string; volume: number; competition: string }>> = {
  kitchen: [
    { keyword: "kitchen gadgets", volume: 74000, competition: "high" },
    { keyword: "cooking utensils", volume: 49500, competition: "medium" },
    { keyword: "kitchen accessories", volume: 40500, competition: "high" },
    { keyword: "kitchen tools set", volume: 22200, competition: "medium" },
    { keyword: "home cooking essentials", volume: 12100, competition: "low" },
    { keyword: "professional kitchen tools", volume: 8100, competition: "medium" },
    { keyword: "BPA free kitchen", volume: 6600, competition: "low" },
    { keyword: "dishwasher safe", volume: 33100, competition: "low" },
  ],
  electronics: [
    { keyword: "wireless", volume: 165000, competition: "high" },
    { keyword: "bluetooth", volume: 135000, competition: "high" },
    { keyword: "USB-C", volume: 90500, competition: "medium" },
    { keyword: "portable charger", volume: 74000, competition: "high" },
    { keyword: "fast charging", volume: 60500, competition: "medium" },
    { keyword: "noise cancelling", volume: 49500, competition: "high" },
    { keyword: "waterproof", volume: 40500, competition: "medium" },
    { keyword: "long battery life", volume: 27100, competition: "low" },
  ],
  beauty: [
    { keyword: "organic skincare", volume: 90500, competition: "high" },
    { keyword: "natural ingredients", volume: 60500, competition: "medium" },
    { keyword: "anti aging", volume: 74000, competition: "high" },
    { keyword: "moisturizer", volume: 110000, competition: "high" },
    { keyword: "cruelty free", volume: 49500, competition: "medium" },
    { keyword: "sensitive skin", volume: 40500, competition: "medium" },
    { keyword: "daily skincare routine", volume: 22200, competition: "low" },
    { keyword: "hydrating formula", volume: 14800, competition: "low" },
  ],
  default: [
    { keyword: "best seller", volume: 90500, competition: "high" },
    { keyword: "premium quality", volume: 33100, competition: "medium" },
    { keyword: "top rated", volume: 27100, competition: "medium" },
    { keyword: "durable", volume: 22200, competition: "low" },
    { keyword: "gift idea", volume: 60500, competition: "medium" },
    { keyword: "value pack", volume: 18100, competition: "low" },
    { keyword: "easy to use", volume: 14800, competition: "low" },
    { keyword: "free shipping", volume: 40500, competition: "high" },
  ],
};

function findKeywords(category: string): typeof KEYWORD_DB["default"] {
  const lowerCat = category.toLowerCase();
  for (const [key, keywords] of Object.entries(KEYWORD_DB)) {
    if (lowerCat.includes(key)) return keywords;
  }
  return KEYWORD_DB.default;
}

export const searchKeywordsHandler: ToolHandler = {
  name: "search_keywords",
  execute: async (input) => {
    const { product_category, product_name, marketplace } = input as {
      product_category: string;
      product_name: string;
      marketplace: string;
    };

    const keywords = findKeywords(product_category);

    return JSON.stringify({
      marketplace,
      product: product_name,
      category: product_category,
      keywords: keywords.map((k) => ({
        keyword: k.keyword,
        monthly_search_volume: k.volume,
        competition: k.competition,
        relevance_score: Math.round(Math.random() * 30 + 70) / 100,
      })),
      note: "Phase 1 simulated data. Real API integration in Phase 2.",
    });
  },
};

import { runAgentLoop } from "@/lib/llm/claude";
import {
  searchKeywordsToolDef,
  searchKeywordsHandler,
} from "@/lib/tools/searchKeywords";
import {
  checkLimitsToolDef,
  checkLimitsHandler,
} from "@/lib/tools/checkLimits";
import type { AgentConfig, ToolHandler } from "@/types/agent";
import type { ProductInput, GeneratedListing, AgentStep } from "@/types/listing";

const SYSTEM_PROMPT = `You are CrossLister's Copywriter Agent — an expert at creating high-converting product listings for e-commerce marketplaces.

Your job is to generate an optimized product listing based on the user's product information.

## Workflow
1. First, use the search_keywords tool to research relevant keywords for the product
2. Then, create a listing that naturally incorporates the best keywords
3. Finally, use check_listing_limits to validate your listing meets platform requirements
4. If validation fails, fix the issues and re-validate

## Listing Quality Guidelines
- Title: Start with brand (if provided), include 3-5 high-volume keywords, be descriptive but concise
- Bullets: Each bullet should highlight ONE key benefit/feature, start with a CAPITALIZED key phrase
- Description: Tell a story, address pain points, include remaining keywords
- Always write in the language appropriate for the target market

## Output Format
After completing keyword research and validation, output the final listing in this EXACT JSON format:
\`\`\`json
{
  "title": "Your optimized product title here",
  "bullets": [
    "BENEFIT ONE - Description of first key feature or benefit",
    "BENEFIT TWO - Description of second key feature or benefit",
    "BENEFIT THREE - Description of third key feature or benefit",
    "BENEFIT FOUR - Description of fourth key feature or benefit",
    "BENEFIT FIVE - Description of fifth key feature or benefit"
  ],
  "description": "Full product description paragraph here",
  "keywords": ["keyword1", "keyword2", "keyword3"],
  "score": 85,
  "suggestions": ["suggestion1", "suggestion2"]
}
\`\`\`

Important: You MUST call search_keywords first, then generate the listing, then call check_listing_limits to validate. Only output the final JSON after all tools have been used and the listing passes validation.`;

const agentConfig: AgentConfig = {
  model: process.env.AGENT_MODEL || "gpt-4o-mini",
  maxTokens: 4096,
  systemPrompt: SYSTEM_PROMPT,
  tools: [searchKeywordsToolDef, checkLimitsToolDef],
  maxIterations: 6,
};

const toolHandlers = new Map<string, ToolHandler>([
  [searchKeywordsHandler.name, searchKeywordsHandler],
  [checkLimitsHandler.name, checkLimitsHandler],
]);

function buildUserMessage(input: ProductInput): string {
  let message = `Please create an optimized product listing for the following product:\n\n`;
  message += `**Product Title:** ${input.title}\n`;
  message += `**Description:** ${input.description}\n`;
  message += `**Category:** ${input.category}\n`;
  message += `**Target Market:** ${input.targetMarket}\n`;

  if (input.keyFeatures) {
    message += `**Key Features:** ${input.keyFeatures}\n`;
  }
  if (input.priceRange) {
    message += `**Price Range:** ${input.priceRange}\n`;
  }

  message += `\nPlease research keywords, generate the listing, and validate it.`;
  return message;
}

function extractListingFromText(text: string): GeneratedListing | null {
  // Try to find JSON block in the text
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[1]) as GeneratedListing;
    } catch {
      // Fall through
    }
  }

  // Try to parse the whole text as JSON
  try {
    return JSON.parse(text) as GeneratedListing;
  } catch {
    // Fall through
  }

  // Try to find any JSON object in the text
  const objectMatch = text.match(/\{[\s\S]*"title"[\s\S]*"bullets"[\s\S]*\}/);
  if (objectMatch) {
    try {
      return JSON.parse(objectMatch[0]) as GeneratedListing;
    } catch {
      // Fall through
    }
  }

  return null;
}

export async function generateListing(
  input: ProductInput,
  onStep?: (step: AgentStep) => void
): Promise<{
  listing: GeneratedListing;
  steps: AgentStep[];
  totalTokens: number;
}> {
  const startTime = Date.now();
  const userMessage = buildUserMessage(input);

  const { text, steps, totalTokens } = await runAgentLoop(
    agentConfig,
    userMessage,
    toolHandlers,
    onStep
  );

  const listing = extractListingFromText(text);

  if (!listing) {
    // If we can't parse structured output, create a basic listing from the text
    const outputStep: AgentStep = {
      type: "output",
      content: "Failed to parse structured listing. Using raw output.",
      timestamp: Date.now(),
    };
    steps.push(outputStep);
    onStep?.(outputStep);

    return {
      listing: {
        title: input.title,
        bullets: [text.slice(0, 200)],
        description: text,
        keywords: [],
        score: 0,
        suggestions: ["Agent output could not be parsed. Please try again."],
      },
      steps,
      totalTokens,
    };
  }

  const outputStep: AgentStep = {
    type: "output",
    content: `Listing generated successfully in ${Date.now() - startTime}ms`,
    timestamp: Date.now(),
  };
  steps.push(outputStep);
  onStep?.(outputStep);

  return { listing, steps, totalTokens };
}

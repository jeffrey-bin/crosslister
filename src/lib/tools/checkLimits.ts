import type { ToolHandler, ToolDefinition } from "@/types/agent";

/**
 * Tool: check_listing_limits
 * Validates that a listing meets Amazon's character/format requirements.
 * This is a real validation tool — not simulated.
 */

export const checkLimitsToolDef: ToolDefinition = {
  name: "check_listing_limits",
  description:
    "Check if a product listing meets the marketplace's character limits and format requirements. " +
    "Returns validation results with specific issues and suggestions. " +
    "Always call this AFTER generating a listing to ensure compliance.",
  input_schema: {
    type: "object" as const,
    properties: {
      title: {
        type: "string",
        description: "The product listing title to validate",
      },
      bullets: {
        type: "array",
        items: { type: "string" },
        description: "Array of bullet point strings to validate",
      },
      description: {
        type: "string",
        description: "The product description to validate",
      },
      marketplace: {
        type: "string",
        enum: ["amazon_us", "amazon_uk", "amazon_de", "amazon_jp", "shopify"],
        description: "Target marketplace for validation",
      },
    },
    required: ["title", "bullets", "marketplace"],
  },
};

// Amazon listing limits by marketplace
const MARKETPLACE_LIMITS: Record<string, { titleMax: number; bulletMax: number; bulletCount: number; descMax: number }> = {
  amazon_us: { titleMax: 200, bulletMax: 500, bulletCount: 5, descMax: 2000 },
  amazon_uk: { titleMax: 200, bulletMax: 500, bulletCount: 5, descMax: 2000 },
  amazon_de: { titleMax: 200, bulletMax: 500, bulletCount: 5, descMax: 2000 },
  amazon_jp: { titleMax: 500, bulletMax: 500, bulletCount: 5, descMax: 2000 },
  shopify: { titleMax: 255, bulletMax: 1000, bulletCount: 10, descMax: 5000 },
};

// Amazon prohibited words/patterns in titles
const PROHIBITED_PATTERNS = [
  /best\s+seller/i,
  /\#\s*1/i,
  /free\s+shipping/i,
  /limited\s+time/i,
  /sale|discount|deal/i,
  /guaranteed/i,
  /!+/,
  /\$\d+/,
];

interface ValidationIssue {
  field: string;
  severity: "error" | "warning";
  message: string;
}

export const checkLimitsHandler: ToolHandler = {
  name: "check_listing_limits",
  execute: async (input) => {
    const { title, bullets, description, marketplace } = input as {
      title: string;
      bullets: string[];
      description?: string;
      marketplace: string;
    };

    const limits = MARKETPLACE_LIMITS[marketplace] || MARKETPLACE_LIMITS.amazon_us;
    const issues: ValidationIssue[] = [];
    let score = 100;

    // Title checks
    if (title.length > limits.titleMax) {
      issues.push({
        field: "title",
        severity: "error",
        message: `Title exceeds ${limits.titleMax} characters (current: ${title.length})`,
      });
      score -= 20;
    }
    if (title.length < 80) {
      issues.push({
        field: "title",
        severity: "warning",
        message: `Title is short (${title.length} chars). Aim for 80-${limits.titleMax} chars for better SEO.`,
      });
      score -= 5;
    }

    // Check prohibited patterns in title
    for (const pattern of PROHIBITED_PATTERNS) {
      if (pattern.test(title)) {
        issues.push({
          field: "title",
          severity: "error",
          message: `Title contains prohibited content matching: ${pattern.source}`,
        });
        score -= 15;
      }
    }

    // Title should start with brand or main keyword
    if (/^[a-z]/.test(title)) {
      issues.push({
        field: "title",
        severity: "warning",
        message: "Title should start with a capitalized word (brand or main keyword)",
      });
      score -= 3;
    }

    // Bullet checks
    if (bullets.length !== limits.bulletCount) {
      issues.push({
        field: "bullets",
        severity: bullets.length < limits.bulletCount ? "warning" : "error",
        message: `Expected ${limits.bulletCount} bullets, got ${bullets.length}`,
      });
      score -= 10;
    }

    for (let i = 0; i < bullets.length; i++) {
      if (bullets[i].length > limits.bulletMax) {
        issues.push({
          field: `bullet_${i + 1}`,
          severity: "error",
          message: `Bullet ${i + 1} exceeds ${limits.bulletMax} chars (current: ${bullets[i].length})`,
        });
        score -= 10;
      }
      if (bullets[i].length < 50) {
        issues.push({
          field: `bullet_${i + 1}`,
          severity: "warning",
          message: `Bullet ${i + 1} is too short (${bullets[i].length} chars). Add more detail.`,
        });
        score -= 3;
      }
    }

    // Description checks
    if (description) {
      if (description.length > limits.descMax) {
        issues.push({
          field: "description",
          severity: "error",
          message: `Description exceeds ${limits.descMax} chars (current: ${description.length})`,
        });
        score -= 10;
      }
    }

    score = Math.max(0, Math.min(100, score));
    const passed = !issues.some((i) => i.severity === "error");

    return JSON.stringify({
      passed,
      score,
      marketplace,
      limits,
      issues,
      summary: passed
        ? `Listing passes all ${marketplace} requirements. Score: ${score}/100.`
        : `Listing has ${issues.filter((i) => i.severity === "error").length} errors that must be fixed.`,
    });
  },
};

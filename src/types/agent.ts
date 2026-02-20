/**
 * Provider-agnostic Agent types.
 * Tool definitions use Anthropic's format (name + description + input_schema)
 * which is converted to OpenAI format in the LLM client layer.
 */

export interface ToolDefinition {
  name: string;
  description: string;
  input_schema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export interface AgentConfig {
  model: string;
  maxTokens: number;
  systemPrompt: string;
  tools: ToolDefinition[];
  maxIterations: number;
}

export interface ToolHandler {
  name: string;
  execute: (input: Record<string, unknown>) => Promise<string>;
}

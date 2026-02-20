import OpenAI from "openai";
import type { AgentConfig, ToolHandler } from "@/types/agent";
import type { AgentStep } from "@/types/listing";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
  baseURL: process.env.OPENAI_BASE_URL || undefined,
});

/**
 * Convert Anthropic-style tool definitions to OpenAI function calling format.
 * This lets us keep the same tool definition format in the codebase
 * and easily switch to Anthropic later.
 */
function toOpenAITools(
  tools: AgentConfig["tools"]
): OpenAI.ChatCompletionTool[] {
  return tools.map((tool) => ({
    type: "function" as const,
    function: {
      name: tool.name,
      description: tool.description || "",
      parameters: tool.input_schema as Record<string, unknown>,
    },
  }));
}

/**
 * Run a ReAct agent loop using OpenAI-compatible API:
 * 1. Send messages + tools to LLM
 * 2. If LLM responds with tool_calls → execute tools → send results back
 * 3. Repeat until LLM responds with text only (no more tool calls)
 *
 * Architecture note: This implements the same ReAct pattern as Anthropic's
 * tool_use. The interface is designed to be swappable — change the client
 * and message format to switch between providers.
 */
export async function runAgentLoop(
  config: AgentConfig,
  userMessage: string,
  toolHandlers: Map<string, ToolHandler>,
  onStep?: (step: AgentStep) => void
): Promise<{ text: string; steps: AgentStep[]; totalTokens: number }> {
  const steps: AgentStep[] = [];
  let totalTokens = 0;

  const messages: OpenAI.ChatCompletionMessageParam[] = [
    { role: "system", content: config.systemPrompt },
    { role: "user", content: userMessage },
  ];

  const openaiTools = toOpenAITools(config.tools);

  for (let iteration = 0; iteration < config.maxIterations; iteration++) {
    const response = await client.chat.completions.create({
      model: config.model,
      max_tokens: config.maxTokens,
      messages,
      tools: openaiTools,
    });

    const choice = response.choices[0];
    const message = choice.message;

    totalTokens +=
      (response.usage?.prompt_tokens || 0) +
      (response.usage?.completion_tokens || 0);

    // Record any text content
    if (message.content) {
      const step: AgentStep = {
        type: "thinking",
        content: message.content,
        timestamp: Date.now(),
      };
      steps.push(step);
      onStep?.(step);
    }

    // If no tool calls, we're done
    if (!message.tool_calls || message.tool_calls.length === 0) {
      return { text: message.content || "", steps, totalTokens };
    }

    // Filter for function-type tool calls
    const functionCalls = message.tool_calls.filter(
      (tc): tc is OpenAI.ChatCompletionMessageToolCall & { type: "function" } =>
        tc.type === "function"
    );

    // Record tool calls
    for (const toolCall of functionCalls) {
      const step: AgentStep = {
        type: "tool_call",
        content: `Calling tool: ${toolCall.function.name}`,
        toolName: toolCall.function.name,
        toolInput: JSON.parse(toolCall.function.arguments || "{}"),
        timestamp: Date.now(),
      };
      steps.push(step);
      onStep?.(step);
    }

    // Add assistant message (with tool_calls) to conversation
    messages.push(message);

    // Execute each tool and add results
    for (const toolCall of functionCalls) {
      const handler = toolHandlers.get(toolCall.function.name);
      let result: string;

      if (handler) {
        try {
          const input = JSON.parse(toolCall.function.arguments || "{}");
          result = await handler.execute(input);
        } catch (err) {
          result = `Error executing tool: ${err instanceof Error ? err.message : String(err)}`;
        }
      } else {
        result = `Unknown tool: ${toolCall.function.name}`;
      }

      const step: AgentStep = {
        type: "tool_result",
        content: result,
        toolName: toolCall.function.name,
        toolResult: result,
        timestamp: Date.now(),
      };
      steps.push(step);
      onStep?.(step);

      // Add tool result to conversation
      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: result,
      });
    }
  }

  // Max iterations reached
  return {
    text: "Agent reached maximum iterations without completing.",
    steps,
    totalTokens,
  };
}

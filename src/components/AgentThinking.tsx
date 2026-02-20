"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AgentStep } from "@/types/listing";

interface AgentThinkingProps {
  steps: AgentStep[];
  isRunning: boolean;
}

function StepIcon({ type }: { type: AgentStep["type"] }) {
  switch (type) {
    case "thinking":
      return <span className="text-blue-500">&#x1f4ad;</span>;
    case "tool_call":
      return <span className="text-orange-500">&#x1f527;</span>;
    case "tool_result":
      return <span className="text-green-500">&#x2705;</span>;
    case "output":
      return <span className="text-purple-500">&#x2728;</span>;
    default:
      return null;
  }
}

function StepBadge({ type }: { type: AgentStep["type"] }) {
  const variants: Record<string, string> = {
    thinking: "bg-blue-100 text-blue-800",
    tool_call: "bg-orange-100 text-orange-800",
    tool_result: "bg-green-100 text-green-800",
    output: "bg-purple-100 text-purple-800",
  };

  const labels: Record<string, string> = {
    thinking: "Thinking",
    tool_call: "Tool Call",
    tool_result: "Tool Result",
    output: "Output",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${variants[type] || ""}`}
    >
      {labels[type] || type}
    </span>
  );
}

function truncateContent(content: string, maxLength = 300): string {
  if (content.length <= maxLength) return content;
  return content.slice(0, maxLength) + "...";
}

export function AgentThinking({ steps, isRunning }: AgentThinkingProps) {
  if (steps.length === 0 && !isRunning) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          Agent Process
          {isRunning && (
            <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {steps.map((step, i) => (
            <div
              key={i}
              className="flex gap-3 text-sm border-l-2 border-muted pl-3 pb-2"
            >
              <div className="flex-shrink-0 pt-0.5">
                <StepIcon type={step.type} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <StepBadge type={step.type} />
                  {step.toolName && (
                    <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                      {step.toolName}
                    </code>
                  )}
                </div>
                <p className="text-muted-foreground whitespace-pre-wrap break-words">
                  {truncateContent(step.content)}
                </p>
                {step.toolInput && (
                  <details className="mt-1">
                    <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                      View input
                    </summary>
                    <pre className="mt-1 text-xs bg-muted p-2 rounded overflow-auto max-h-32">
                      {JSON.stringify(step.toolInput, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            </div>
          ))}
          {isRunning && (
            <div className="flex gap-3 text-sm border-l-2 border-green-300 pl-3">
              <div className="flex-shrink-0">
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
              </div>
              <span className="text-muted-foreground">Processing...</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import { useState } from "react";
import { ListingForm } from "@/components/ListingForm";
import { ListingPreview } from "@/components/ListingPreview";
import { AgentThinking } from "@/components/AgentThinking";
import type { ProductInput, ListingResult, AgentStep } from "@/types/listing";

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ListingResult | null>(null);
  const [steps, setSteps] = useState<AgentStep[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (input: ProductInput) => {
    setIsLoading(true);
    setResult(null);
    setSteps([]);
    setError(null);

    try {
      const response = await fetch("/api/agent/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse SSE events from buffer
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        let eventType = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            eventType = line.slice(7);
          } else if (line.startsWith("data: ") && eventType) {
            const data = JSON.parse(line.slice(6));
            if (eventType === "step") {
              setSteps((prev) => [...prev, data as AgentStep]);
            } else if (eventType === "done") {
              setResult(data as ListingResult);
            } else if (eventType === "error") {
              setError(data.error);
            }
            eventType = "";
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">CrossLister</h1>
            <p className="text-sm text-muted-foreground">
              AI-powered listing optimization for cross-border e-commerce
            </p>
          </div>
          <span className="text-xs bg-muted px-2 py-1 rounded-full text-muted-foreground">
            Phase 1 MVP
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Input Form */}
          <div className="space-y-6">
            <ListingForm onSubmit={handleSubmit} isLoading={isLoading} />
          </div>

          {/* Right: Results */}
          <div className="space-y-6">
            {/* Agent Process */}
            <AgentThinking steps={steps} isRunning={isLoading} />

            {/* Error */}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                <h3 className="text-sm font-medium text-red-800">Error</h3>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            )}

            {/* Generated Listing */}
            {result && <ListingPreview result={result} />}

            {/* Empty State */}
            {!isLoading && !result && !error && (
              <div className="rounded-lg border border-dashed p-12 text-center">
                <div className="text-4xl mb-4">&#x1f4e6;</div>
                <h3 className="text-lg font-medium">No listing yet</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Fill in your product details and click &quot;Generate&quot; to
                  get an AI-optimized listing.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

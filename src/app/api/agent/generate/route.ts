import { NextRequest, NextResponse } from "next/server";
import { generateListing } from "@/lib/agents/copywriter";
import type { ProductInput, AgentStep, ListingResult } from "@/types/listing";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = body as ProductInput;

    if (!input.title || !input.description || !input.category || !input.targetMarket) {
      return NextResponse.json(
        { error: "Missing required fields: title, description, category, targetMarket" },
        { status: 400 }
      );
    }

    const startTime = Date.now();
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        function sendEvent(event: string, data: unknown) {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        }

        try {
          const { listing, steps, totalTokens } = await generateListing(
            input,
            (step: AgentStep) => {
              sendEvent("step", step);
            }
          );

          const result: ListingResult = {
            listing,
            agentSteps: steps,
            metadata: {
              model: process.env.AGENT_MODEL || "gpt-4o-mini",
              totalTokens,
              durationMs: Date.now() - startTime,
            },
          };

          sendEvent("done", result);
        } catch (error) {
          sendEvent("error", {
            error: error instanceof Error ? error.message : "Unknown error occurred",
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Agent generation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error occurred" },
      { status: 500 }
    );
  }
}

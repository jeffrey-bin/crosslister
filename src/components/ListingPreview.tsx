"use client";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ListingResult } from "@/types/listing";

interface ListingPreviewProps {
  result: ListingResult;
}

function ScoreBadge({ score }: { score: number }) {
  let color = "bg-red-100 text-red-800";
  if (score >= 80) color = "bg-green-100 text-green-800";
  else if (score >= 60) color = "bg-yellow-100 text-yellow-800";

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${color}`}
    >
      Score: {score}/100
    </span>
  );
}

export function ListingPreview({ result }: ListingPreviewProps) {
  const { listing, metadata } = result;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Generated Listing</CardTitle>
            <CardDescription>
              {metadata.model} | {metadata.totalTokens} tokens |{" "}
              {(metadata.durationMs / 1000).toFixed(1)}s
            </CardDescription>
          </div>
          <ScoreBadge score={listing.score} />
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="preview">
          <TabsList className="mb-4">
            <TabsTrigger value="preview">Preview</TabsTrigger>
            <TabsTrigger value="raw">Raw Data</TabsTrigger>
          </TabsList>

          <TabsContent value="preview" className="space-y-6">
            {/* Title */}
            <div>
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                Title
              </h3>
              <p className="text-lg font-semibold leading-tight">
                {listing.title}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {listing.title.length} characters
              </p>
            </div>

            <Separator />

            {/* Bullet Points */}
            <div>
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                Bullet Points
              </h3>
              <ul className="space-y-2">
                {listing.bullets.map((bullet, i) => (
                  <li key={i} className="flex gap-2 text-sm">
                    <span className="text-muted-foreground flex-shrink-0">
                      {i + 1}.
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Separator />

            {/* Description */}
            {listing.description && (
              <>
                <div>
                  <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                    Description
                  </h3>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {listing.description}
                  </p>
                </div>
                <Separator />
              </>
            )}

            {/* Keywords */}
            {listing.keywords && listing.keywords.length > 0 && (
              <div>
                <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                  Keywords
                </h3>
                <div className="flex flex-wrap gap-2">
                  {listing.keywords.map((kw, i) => (
                    <Badge key={i} variant="secondary">
                      {kw}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Suggestions */}
            {listing.suggestions && listing.suggestions.length > 0 && (
              <>
                <Separator />
                <div>
                  <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                    Improvement Suggestions
                  </h3>
                  <ul className="space-y-1">
                    {listing.suggestions.map((s, i) => (
                      <li
                        key={i}
                        className="text-sm text-muted-foreground flex gap-2"
                      >
                        <span>-</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="raw">
            <pre className="text-xs bg-muted p-4 rounded-lg overflow-auto max-h-96">
              {JSON.stringify(listing, null, 2)}
            </pre>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

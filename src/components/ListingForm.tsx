"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ProductInput } from "@/types/listing";

interface ListingFormProps {
  onSubmit: (input: ProductInput) => void;
  isLoading: boolean;
}

const CATEGORIES = [
  "Electronics",
  "Kitchen & Dining",
  "Beauty & Personal Care",
  "Home & Garden",
  "Sports & Outdoors",
  "Toys & Games",
  "Clothing & Accessories",
  "Health & Household",
  "Office Products",
  "Pet Supplies",
  "Other",
];

const MARKETS = [
  { value: "amazon_us", label: "Amazon US" },
  { value: "amazon_uk", label: "Amazon UK" },
  { value: "amazon_de", label: "Amazon DE" },
  { value: "amazon_jp", label: "Amazon JP" },
  { value: "shopify", label: "Shopify" },
];

export function ListingForm({ onSubmit, isLoading }: ListingFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [targetMarket, setTargetMarket] = useState("amazon_us");
  const [keyFeatures, setKeyFeatures] = useState("");
  const [priceRange, setPriceRange] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      title,
      description,
      category,
      targetMarket,
      keyFeatures: keyFeatures || undefined,
      priceRange: priceRange || undefined,
    });
  };

  const canSubmit = title && description && category && targetMarket && !isLoading;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Product Information</CardTitle>
        <CardDescription>
          Enter your product details and let AI generate an optimized listing.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Product Name *</Label>
            <Input
              id="title"
              placeholder="e.g., Stainless Steel Water Bottle"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Product Description *</Label>
            <Textarea
              id="description"
              placeholder="Describe your product in detail — materials, size, use cases, what makes it special..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="market">Target Market *</Label>
              <Select value={targetMarket} onValueChange={setTargetMarket}>
                <SelectTrigger>
                  <SelectValue placeholder="Select market" />
                </SelectTrigger>
                <SelectContent>
                  {MARKETS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="features">
              Key Features <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="features"
              placeholder="List key features separated by commas: BPA-free, 24-hour insulation, leak-proof lid..."
              value={keyFeatures}
              onChange={(e) => setKeyFeatures(e.target.value)}
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="price">
              Price Range <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="price"
              placeholder="e.g., $15-25"
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
            />
          </div>

          <Button type="submit" className="w-full" disabled={!canSubmit}>
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Agent is working...
              </span>
            ) : (
              "Generate Optimized Listing"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// app/page.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Sparkles, Zap, Rocket, Shield, AlertCircle, CheckCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const url = formData.get("url") as string;

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        
        // Show user-friendly error message with appropriate styling
        setError(errorText);
        toast.error("Failed to generate tool", {
          description: errorText,
          duration: 6000,
        });
        
        setIsLoading(false);
        return;
      }

      const data = await response.json();
      if (data.redirectUrl) {
        toast.success("Tool generated successfully!", {
          description: "Redirecting to your new MCP tool...",
          duration: 2000,
        });
        
        // Small delay to show success message before redirect
        setTimeout(() => {
          window.location.href = data.redirectUrl;
        }, 500);
      } else {
        const errorMsg = "Tool generated but redirect URL missing. Check console.";
        setError(errorMsg);
        toast.error("Generation Error", {
          description: errorMsg,
        });
        console.log("Response data:", data);
        setIsLoading(false);
      }
    } catch (error) {
      console.error(error);
      const errorMsg = "An unexpected error occurred. Please check your connection and try again.";
      setError(errorMsg);
      toast.error("Network Error", {
        description: errorMsg,
      });
      setIsLoading(false);
    }
  };

  return (
    <>
      <main className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:to-black">
        <div className="container mx-auto px-4 py-16 max-w-4xl">
          <div className="text-center mb-12">
            <h1 className="inline-flex items-center gap-3 text-6xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
              <Sparkles className="w-16 h-16" />
              MCP.tools
            </h1>
            <p className="mt-6 text-xl text-gray-600 dark:text-gray-300">
              Turn <span className="font-bold">any website</span> into an AI tool for Cursor, Claude, or Grok<br />
              in seconds. No code. No API keys. No JSON.
            </p>
          </div>

          <Card className="p-10 shadow-2xl">
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-4">
                <label className="text-lg font-medium">Website URL</label>
                <Input
                  name="url"
                  type="url"
                  required
                  placeholder="https://calendly.com/elonmusk"
                  className="text-lg h-14"
                  autoFocus
                />
                <p className="text-sm text-gray-500">
                  Works on Shopify, Calendly, Airbnb, LinkedIn, Notion, etc.
                </p>
              </div>

              {/* Error message display */}
              {error && (
                <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-red-900 dark:text-red-200">
                      {error}
                    </p>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={isLoading}
                className="w-full h-16 text-xl font-semibold bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                <Zap className="mr-3" />
                {isLoading ? "Generating..." : "Generate AI Tool Instantly"}
              </Button>
            </form>

            <div className="mt-12 grid grid-cols-3 gap-6 text-center">
              <div>
                <Rocket className="w-10 h-10 mx-auto text-blue-600" />
                <p className="mt-2 font-medium">8–15 seconds</p>
              </div>
              <div>
                <Sparkles className="w-10 h-10 mx-auto text-purple-600" />
                <p className="mt-2 font-medium">One-click import</p>
              </div>
              <div>
                <Shield className="w-10 h-10 mx-auto text-green-600" />
                <p className="mt-2 font-medium">No login needed</p>
              </div>
            </div>
          </Card>

          <p className="text-center mt-12 text-gray-500">
            Built by <Link href="https://x.com/yourhandle" className="underline">@yourhandle</Link> · Powered by Apify + Playwright
          </p>
        </div>
      </main>
    </>
  );
}

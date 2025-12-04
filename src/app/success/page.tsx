// app/success/page.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Copy, Check, ExternalLink, Home, Sparkles } from "lucide-react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

export default function Success() {
  const params = useSearchParams();
  const mcpUrl = params.get("mcp");
  const previewUrl = params.get("preview");
  const [copied, setCopied] = useState(false);

  if (!mcpUrl) return <div>Invalid link</div>;

  const cursorUrl = `cursor://import-tool?url=${encodeURIComponent(mcpUrl)}`;
  const claudeUrl = `claude://tools/import?url=${encodeURIComponent(mcpUrl)}`;
  const grokUrl = `grok://import-tool?url=${encodeURIComponent(mcpUrl)}`;
  const googleAiUrl = `google-ai://import-tool?url=${encodeURIComponent(mcpUrl)}`;

  return (
    <main className="min-h-screen bg-gradient-to-b from-purple-50 to-blue-50 dark:from-slate-900 py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <Card className="p-12 shadow-2xl">
          <div className="text-center mb-10">
            <h1 className="text-5xl font-black mb-4 bg-clip-text text-transparent bg-gradient-to-r from-green-600 to-blue-600">
              ✨ Your AI Tool is Ready!
            </h1>
            <p className="text-xl text-gray-600 mb-2">
              Click any button below to add it instantly
            </p>
            <p className="text-sm text-gray-500">
              The MCP JSON is publicly hosted — share this page with anyone!
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4 mb-8">
            <a href={cursorUrl}>
              <Button size="lg" className="w-full h-16 text-lg font-bold bg-black hover:bg-gray-800">
                Add to Cursor
              </Button>
            </a>

            <a href={claudeUrl}>
              <Button size="lg" className="w-full h-16 text-lg font-bold bg-orange-600 hover:bg-orange-700">
                Add to Claude Desktop
              </Button>
            </a>

            <a href={grokUrl}>
              <Button size="lg" className="w-full h-16 text-lg font-bold bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
                Add to Grok
              </Button>
            </a>

            <a href={googleAiUrl}>
              <Button size="lg" className="w-full h-16 text-lg font-bold bg-gradient-to-r from-blue-600 to-green-500 hover:from-blue-700 hover:to-green-600">
                Add to Google AI Studio
              </Button>
            </a>

            <Button
              size="lg"
              variant="outline"
              className="h-16 text-lg"
              onClick={async () => {
                try {
                  if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(mcpUrl);
                  } else {
                    // Fallback for browsers without clipboard API
                    const textarea = document.createElement('textarea');
                    textarea.value = mcpUrl;
                    textarea.style.position = 'fixed';
                    textarea.style.opacity = '0';
                    document.body.appendChild(textarea);
                    textarea.select();
                    document.execCommand('copy');
                    document.body.removeChild(textarea);
                  }
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch (err) {
                  console.error('Failed to copy:', err);
                  alert('Failed to copy to clipboard. Please copy the URL manually.');
                }
              }}
            >
              {copied ? <Check className="mr-2" /> : <Copy className="mr-2" />}
              {copied ? "Copied!" : "Copy Raw JSON URL"}
            </Button>

            {previewUrl && (
              <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                <Button size="lg" variant="secondary" className="w-full h-16 text-lg">
                  Preview in Browser <ExternalLink className="ml-2" />
                </Button>
              </a>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-gray-200 my-8"></div>

          {/* Return to Homepage Section */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-center mb-4">Generate More Tools</h2>
            <p className="text-center text-gray-600 mb-6">
              💡 <strong>Pro tip:</strong> Save this URL for later! The MCP JSON is permanently hosted.<br />
              You can bookmark this page or share it with your team.
            </p>
            
            <Link href="/">
              <Button size="lg" className="w-full h-16 text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                <Sparkles className="mr-3 w-6 h-6" />
                Generate Another AI Tool
              </Button>
            </Link>
          </div>

          {/* Footer Info */}
          <div className="mt-8 p-6 bg-blue-50 dark:bg-slate-800 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-300 text-center">
              <strong>What to do with this data:</strong><br />
              • <strong>Save the URL</strong> - It's permanent and public<br />
              • <strong>Share with your team</strong> - Anyone can import using the same link<br />
              • <strong>Use in any MCP client</strong> - Works with OpenAI Assistants, LangGraph, CrewAI, etc.<br />
              • <strong>Integrate via API</strong> - Fetch the JSON directly for custom implementations
            </p>
          </div>
        </Card>
      </div>
    </main>
  );
}


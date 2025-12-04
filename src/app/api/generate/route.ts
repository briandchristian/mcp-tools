// app/api/generate/route.ts
/**
 * API route that generates MCP tools from website URLs using Apify actor.
 * 
 * Error Handling Requirements:
 * 1. Validate URL format before sending to actor
 * 2. Check actor run status for failures (FAILED, ABORTED, TIMED_OUT)
 * 3. Provide user-friendly error messages for common issues:
 *    - Invalid/misspelled URLs
 *    - Navigation/redirect errors
 *    - Timeout errors
 *    - Missing output data
 * 4. Log detailed errors for debugging
 */
import { NextRequest } from "next/server";

const ACTOR_ID = "clever_fashion~mcp-website-tool"; // ← CHANGE THIS
const APIFY_TOKEN = process.env.APIFY_TOKEN!;   // ← Add to Vercel env vars

/**
 * Common URL typos and their corrections
 */
const COMMON_TYPOS: Record<string, string> = {
  'ticktok': 'tiktok',
  'youtubee': 'youtube',
  'gooogle': 'google',
  'facebok': 'facebook',
  'facbook': 'facebook',
  'instgram': 'instagram',
  'instagra': 'instagram',
  'linkdin': 'linkedin',
  'linkedn': 'linkedin',
  'twiter': 'twitter',
  'twtter': 'twitter',
  'amazom': 'amazon',
  'netflic': 'netflix',
  'spotfy': 'spotify',
  'redddit': 'reddit',
  'pinterst': 'pinterest',
  'github': 'github',  // correct spelling for reference
  'githb': 'github',
};

/**
 * Detects common URL typos and suggests corrections
 */
function detectUrlTypo(url: string): { isTypo: boolean; suggestion?: string } {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    
    // Extract the main domain name without TLD
    const domainParts = hostname.split('.');
    const mainDomain = domainParts.length > 1 
      ? domainParts[domainParts.length - 2] 
      : domainParts[0];
    
    // Check if it matches a known typo
    if (COMMON_TYPOS[mainDomain] && COMMON_TYPOS[mainDomain] !== mainDomain) {
      return {
        isTypo: true,
        suggestion: COMMON_TYPOS[mainDomain],
      };
    }
    
    return { isTypo: false };
  } catch {
    return { isTypo: false };
  }
}

export async function POST(req: NextRequest) {
  const { url } = await req.json();

  if (!url || !url.startsWith("http")) {
    return new Response("Invalid URL", { status: 400 });
  }
  
  // Check for common typos
  const typoCheck = detectUrlTypo(url);
  if (typoCheck.isTypo && typoCheck.suggestion) {
    return new Response(
      `Invalid URL. Did you mean "${typoCheck.suggestion}"? Please check the spelling and try again.`,
      { status: 400 }
    );
  }

  // Debug logging
  console.log("ACTOR_ID:", ACTOR_ID);
  console.log("Token exists:", !!APIFY_TOKEN);
  console.log("Token length:", APIFY_TOKEN?.length);
  console.log("Token starts with:", APIFY_TOKEN?.substring(0, 15));

  // Start the actor run (use latest build)
  const runResponse = await fetch(`https://api.apify.com/v2/acts/${ACTOR_ID}/runs?token=${APIFY_TOKEN}&waitForFinish=120&build=latest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  
  if (!runResponse.ok) {
    const error = await runResponse.text();
    console.error("Apify run error:", error);
    return new Response("Failed to start actor. Try again.", { status: 500 });
  }
  
  const runData = await runResponse.json();
  console.log("Run data:", JSON.stringify(runData, null, 2));
  
  const runId = runData.data.id;
  const runStatus = runData.data.status;
  const statusMessage = runData.data.statusMessage;
  const defaultKeyValueStoreId = runData.data.defaultKeyValueStoreId;
  
  // Check if actor run failed
  if (runStatus === 'FAILED') {
    console.error("Actor failed:", statusMessage);
    
    // Provide user-friendly error message for common issues
    if (statusMessage?.includes('Execution context was destroyed') || 
        statusMessage?.includes('navigation')) {
      return new Response(
        "Actor failed to parse the website. The page may have redirected or the URL might be incorrect. Please check the URL and try again.",
        { status: 500 }
      );
    }
    
    return new Response(
      `Actor failed with error: ${statusMessage || 'Unknown error'}. Please try again or check the logs.`,
      { status: 500 }
    );
  }
  
  if (runStatus === 'TIMED_OUT') {
    console.error("Actor timed out:", statusMessage);
    return new Response(
      "The website took too long to process and timed out. Please try again with a simpler page or contact support.",
      { status: 500 }
    );
  }
  
  if (runStatus === 'ABORTED') {
    console.error("Actor was aborted:", statusMessage);
    return new Response(
      "Actor was aborted. Please try again.",
      { status: 500 }
    );
  }
  
  // Try to get OUTPUT from key-value store
  const run = await fetch(`https://api.apify.com/v2/key-value-stores/${defaultKeyValueStoreId}/records/OUTPUT?token=${APIFY_TOKEN}`);

  let result;
  if (run.ok) {
    // Try OUTPUT from key-value store first
    result = await run.json();
    console.log("OUTPUT from key-value store:", JSON.stringify(result, null, 2));
  } else {
    // Fallback to dataset
    const datasetResponse = await fetch(`https://api.apify.com/v2/datasets/${runData.data.defaultDatasetId}/items?token=${APIFY_TOKEN}`);
    const datasetItems = await datasetResponse.json();
    console.log("Dataset items:", JSON.stringify(datasetItems, null, 2));
    result = datasetItems[0];
  }

  // result has: mcpJsonUrl, previewHtmlUrl, etc.
  const mcpUrl = result?.mcpJsonUrl || result?.mcpUrl;
  const previewUrl = result?.previewHtmlUrl || result?.previewUrl;
  
  console.log("mcpUrl:", mcpUrl);
  console.log("previewUrl:", previewUrl);
  
  if (!mcpUrl) {
    console.error("No MCP URL found in response. Full result:", JSON.stringify(result, null, 2));
    return new Response("Actor completed but didn't return MCP URL. Check actor output.", { status: 500 });
  }

  // Return JSON with URLs (client will handle redirect)
  return Response.json({
    success: true,
    mcpUrl,
    previewUrl,
    redirectUrl: `/success?mcp=${encodeURIComponent(mcpUrl)}&preview=${encodeURIComponent(previewUrl || "")}`,
  });
}


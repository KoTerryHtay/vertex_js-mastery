import "server-only";

import { dataset, projectId } from "../sanity/env";

const MCP_API_VERSION = "v2026-03-03";

// Cached initial-context — server restart required to pick up instruction changes (§12)
let cachedInitialContext: string | null = null;
let cachedMcpUrl: string | null = null;

function getMcpBaseUrl(): string {
  const slug = process.env.SANITY_CONTEXT_SLUG?.trim();
  const base = `https://api.sanity.io/${MCP_API_VERSION}/context/mcp/${projectId}/${dataset}`;
  return slug ? `${base}/${slug}` : base;
}

export function getMcpUrl(): string {
  if (cachedMcpUrl) return cachedMcpUrl;
  cachedMcpUrl = getMcpBaseUrl();
  return cachedMcpUrl;
}

function getToken(): string {
  const t = process.env.SANITY_API_READ_TOKEN;
  if (!t) throw new Error("Missing SANITY_API_READ_TOKEN");
  return t;
}

export async function getInitialContext(): Promise<string> {
  if (cachedInitialContext) return cachedInitialContext;

  const url = `${getMcpUrl()}/initial-context`;
  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${getToken()}`,
        "Content-Type": "application/json",
      },
      // Cache via memory only — MCP requires deployed Studio (§12)
      cache: "no-store",
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`initial-context ${res.status}: ${body.slice(0, 500)}`);
    }
    const data: unknown = await res.json().catch(() => null);
    // API returns { context: string } or { initialContext: string } — normalize
    let ctx = "";
    if (typeof data === "string") ctx = data;
    else if (data && typeof data === "object") {
      const o = data as Record<string, unknown>;
      ctx = (o["context"] as string) ?? (o["initialContext"] as string) ?? (o["initial_context"] as string) ?? JSON.stringify(data).slice(0, 12000);
    }
    cachedInitialContext = ctx;
    return ctx;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Fallback: return minimal schema hint so search still works without MCP
    return `Sanity dataset ${dataset} project ${projectId}. Types: course, lesson (title, slug, videoUrl, thumbnail, durationSeconds, keyPoints, notes Portable Text via pt::text(notes), resources), video (url, chapters{startSeconds,label}, chunks{startSeconds,text}), instructor, category. Modules are embedded in course.modules[].lessons->lesson. Lesson numbers derived. Error fetching initial-context: ${msg}`;
  }
}

// Simple MCP JSON-RPC caller for groq_query (useful when LLM writes GROQ)
export async function callMcpTool(
  tool: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const url = getMcpUrl();
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getToken()}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: tool, arguments: args },
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`MCP tools/call ${tool} ${res.status}: ${body.slice(0, 1000)}`);
  }
  const json = (await res.json()) as { result?: unknown; error?: unknown };
  if (json.error) throw new Error(`MCP error: ${JSON.stringify(json.error).slice(0, 1000)}`);
  return json.result;
}

export function clearInitialContextCache(): void {
  cachedInitialContext = null;
  cachedMcpUrl = null;
}

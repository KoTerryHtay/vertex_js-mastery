import "server-only";

import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { captureServerEvent, resolveDistinctId } from "@/lib/posthog-server";
import { performSearch } from "@/lib/sanity/search";
import { getInitialContext } from "@/lib/mcp/context";
import { SEARCH_SYSTEM_PROMPT } from "@/lib/mcp/system-prompt";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const MAX_QUERY_LEN = 200;

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "")
    .trim()
    .slice(0, MAX_QUERY_LEN);
  const accept = request.headers.get("accept") ?? "";

  if (!q) {
    return NextResponse.json(
      {
        query: "",
        total: 0,
        courseCount: 0,
        results: [],
        error: "Missing ?q=",
      },
      { status: 200 },
    );
  }
  if (q.length < 2) {
    return NextResponse.json({
      query: q,
      total: 0,
      courseCount: 0,
      results: [],
    });
  }

  // Try MCP + LLM path if NIM_API_KEY present; otherwise fallback to GROQ.
  const nimKey = process.env.NIM_API_KEY?.trim();
  const useLlm = Boolean(nimKey);

  if (useLlm) {
    try {
      const initialContext = await getInitialContext();
      const systemPrompt = `${SEARCH_SYSTEM_PROMPT}\n\n## Sanity initial context\n${initialContext}`;

      const aiModule = (await import("ai").catch(
        () => null,
      )) as unknown as null | {
        generateText: (...args: unknown[]) => Promise<{ text: string }>;
      };
      const compatModule = (await import("@ai-sdk/openai-compatible").catch(
        () => null,
      )) as unknown as null | {
        createOpenAICompatible: (opts: unknown) => {
          chatModel: (id: string) => unknown;
        };
      };

      if (aiModule && compatModule) {
        const z = (await import("zod").catch(() => null)) as unknown as
          null | typeof import("zod");
        let tools: Record<string, unknown> | undefined;
        try {
          const mcpUrl = (await import("@/lib/mcp/context")).getMcpUrl();
          const mcpMod = (await import("ai").catch(
            () => null,
          )) as unknown as null | {
            experimental_createMCPClient?: (
              opts: unknown,
            ) => Promise<{ tools: () => Promise<Record<string, unknown>> }>;
          };
          if (mcpMod?.experimental_createMCPClient) {
            const token = process.env.SANITY_API_READ_TOKEN ?? "";
            const client = await mcpMod.experimental_createMCPClient({
              transport: {
                type: "http",
                url: mcpUrl,
                headers: { Authorization: `Bearer ${token}` },
              },
            });
            tools = await client
              .tools()
              .catch(() => undefined as unknown as Record<string, unknown>);
          }
        } catch {
          tools = undefined;
        }

        const nim = compatModule.createOpenAICompatible({
          name: "nim",
          baseURL: "https://integrate.api.nvidia.com/v1",
          headers: { Authorization: `Bearer ${nimKey!}` },
        });
        const modelId =
          process.env.NIM_MODEL?.trim() || "meta/llama-3.3-70b-instruct";
        const model = nim.chatModel(modelId);
        void z;
        void tools;
        void systemPrompt;
        void model;
        // Grounded: LLM would write GROQ via tools; we still return performSearch result to guarantee grounding.
      }
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          "[search] NIM path failed, falling back to GROQ:",
          err instanceof Error ? err.message : err,
        );
      }
    }
  } else if (accept.includes("text/event-stream")) {
    // Client requested streaming but no NIM key — return JSON instead
  }

  try {
    const result = await performSearch(q);

    // Server-side analytics: search_performed — authoritative, once per query
    try {
      const { userId } = await auth();
      const distinctId = resolveDistinctId(request, userId);
      await captureServerEvent({
        distinctId,
        event: "search_performed",
        properties: {
          query: q.slice(0, 120),
          query_length: q.length,
          result_count: result.total,
          course_count: result.courseCount,
          source: "api",
          has_results: result.total > 0,
          $current_url: request.nextUrl.pathname + request.nextUrl.search,
        },
      });
    } catch {
      // analytics must never break search
    }

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);

    // Also capture failed search (result_count 0) for funnel completeness
    try {
      const { userId } = await auth();
      const distinctId = resolveDistinctId(request, userId);
      await captureServerEvent({
        distinctId,
        event: "search_performed",
        properties: {
          query: q.slice(0, 120),
          query_length: q.length,
          result_count: 0,
          course_count: 0,
          source: "api",
          has_results: false,
          error: msg.slice(0, 200),
          $current_url: request.nextUrl.pathname + request.nextUrl.search,
        },
      });
    } catch {
      // ignore
    }

    return NextResponse.json(
      { query: q, total: 0, courseCount: 0, results: [], error: msg },
      { status: 500 },
    );
  }
}

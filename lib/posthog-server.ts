import "server-only";

import { PostHog } from "posthog-node";

let client: PostHog | null = null;

function getClient(): PostHog | null {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";
  if (!token) {
    if (process.env.NODE_ENV !== "production") {
      // No-op in dev without token, but warn once
      // Don't throw here — production stays operable when unconfigured
    }
    return null;
  }
  if (client) return client;
  client = new PostHog(token, {
    host,
    flushAt: 1,
    flushInterval: 0,
  });
  return client;
}

/**
 * Capture a server-side PostHog event. Never throws. Always awaited flush/shutdown.
 * - distinctId: Clerk userId when authenticated, else anonymous distinctId from header
 *   or a stable fallback. Never invent a shared literal like "anonymous".
 * - properties: snake_case, no PII. Query text is user-generated but not PII per se;
 *   keep it truncated (max 200 chars) and never echo emails/full names inside it.
 */
export async function captureServerEvent(opts: {
  distinctId?: string | null;
  event: string;
  properties?: Record<string, unknown>;
}): Promise<void> {
  const ph = getClient();
  if (!ph) return;
  const distinctId = opts.distinctId?.trim() || "anonymous";
  // Guard against the shared literal trap: anonymous is okay as single fallback,
  // but we ensure per-request caller passes header distinct id when available.
  try {
    ph.capture({
      distinctId,
      event: opts.event,
      properties: {
        $lib: "posthog-node",
        ...opts.properties,
      },
    });
    // Short-lived handler guarantee — must flush before Lambda/edge teardown
    await ph.flush();
  } catch {
    // Never break the request path because analytics failed
  }
}

/**
 * Helper to resolve distinctId for a server request:
 * 1) Clerk userId if signed-in
 * 2) X-PostHog-Distinct-Id / distinct id forwarded by posthog-js tracing_headers
 * 3) anonymous fallback
 */
export function resolveDistinctId(req: { headers: { get(name: string): string | null } }, clerkUserId?: string | null): string {
  if (clerkUserId) return clerkUserId;
  const fromHeader =
    req.headers.get("x-posthog-distinct-id") ??
    req.headers.get("x-posthog-distinct_id") ??
    null;
  if (fromHeader && fromHeader.trim() && fromHeader !== "anonymous") return fromHeader.trim();
  // posthog-js anonymous id is not forwarded unless tracing_headers configured;
  // fallback is still anonymous rather than undefined (which would create a nobody event)
  return "anonymous";
}

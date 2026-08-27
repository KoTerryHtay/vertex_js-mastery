import { headers } from "next/headers";
import { Bell } from "lucide-react";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { AuthControls } from "@/components/auth-controls";
import { SearchResults } from "@/components/search/search-results";
import { SearchInput } from "@/components/search/search-input";
import { SiteHeader } from "@/components/site-header";
import { captureServerEvent } from "@/lib/posthog-server";
import { performSearch } from "@/lib/sanity/search";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type SearchParams = { q?: string | string[]; sort?: string | string[] };

function getParam(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v[0] ?? "";
  return v ?? "";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const q = getParam(sp.q);
  if (q)
    return {
      title: `Results for "${q}" — Vertex`,
      description: `Search results for ${q}`,
    };
  return { title: "Search — Vertex", description: "Search your learning" };
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const rawQ = getParam(sp.q);
  const q = rawQ.trim();
  const sort = getParam(sp.sort) || "relevance";

  const data = q ? await performSearch(q) : { query: "", total: 0, courseCount: 0, results: [] as unknown as Awaited<ReturnType<typeof performSearch>>["results"] };

  // Server-side authoritative search_performed (api route does its own; this covers SSR path)
  if (q) {
    try {
      const { userId } = await auth();
      const h = await headers();
      const distinctId =
        userId ??
        h.get("x-posthog-distinct-id") ??
        h.get("x-posthog-distinct_id") ??
        "anonymous";
      const isEmailLike = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q);
      await captureServerEvent({
        distinctId,
        event: "search_performed",
        properties: {
          query: isEmailLike ? undefined : q.slice(0, 120),
          query_length: q.length,
          result_count: data.total,
          course_count: data.courseCount,
          source: "search_page",
          has_results: data.total > 0,
          has_email_like: isEmailLike || undefined,
          sort,
          $current_url: `/search?q=${encodeURIComponent(q)}&sort=${encodeURIComponent(sort)}`,
        },
      });
    } catch {
      // never break search
    }
  }

  const results = data.results ?? [];

  return (
    <div className="flex min-h-dvh flex-col bg-canvas-stripes">
      <SiteHeader
        actions={
          <>
            <button
              type="button"
              aria-label="Notifications"
              className="grid size-10 cursor-pointer place-items-center rounded-sm text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
            >
              <Bell strokeWidth={2} className="size-5" />
            </button>
            <AuthControls />
          </>
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 sm:px-6">
        {/* Header */}
        <div className="pt-8 text-center">
          <span className="inline-flex rounded-full bg-[#ffeee5] px-3 py-1 text-caption font-semibold tracking-[0.12em] text-primary-500 uppercase">
            SEARCH RESULTS
          </span>
          {q ? (
            <h1 className="mx-auto mt-4 max-w-3xl font-display text-display-2 font-bold tracking-tight text-neutral-900">
              Results for <span className="text-primary-500">“{q}”</span>
            </h1>
          ) : (
            <h1 className="mx-auto mt-4 max-w-3xl font-display text-display-2 font-bold tracking-tight text-neutral-900">
              Search your learning
            </h1>
          )}
          {q && data && typeof (data as { total: number }).total === "number" ? (
            <p className="mt-2 text-body-sm text-neutral-500">
              Found {data.total} results across {data.courseCount} courses
            </p>
          ) : q ? null : (
            <p className="mt-2 text-body-sm text-neutral-500">Type a topic to find lessons and video moments.</p>
          )}
        </div>

        {/* Search input */}
        <div className="mx-auto mt-6 max-w-2xl">
          <SearchInput initialQ={q} />
        </div>

        {/* Results */}
        <div className="mx-auto mt-8 max-w-4xl">
          {!q ? (
            <div className="rounded-lg border border-dashed border-neutral-200 bg-white p-10 text-center">
              <p className="text-body-sm text-neutral-500">Try searching for “data fetching”, “react memo”, or “typescript generics”.</p>
              <Link
                href="/courses"
                className="mt-4 inline-flex h-9 items-center justify-center rounded-md border border-neutral-200 bg-white px-4 text-body-sm font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Browse all courses
              </Link>
            </div>
          ) : (
            <SearchResults results={results as never} sort={sort} query={q} />
          )}
        </div>
      </main>
    </div>
  );
}

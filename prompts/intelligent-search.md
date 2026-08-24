# Implementation Prompt — Intelligent Search (Sanity Context MCP + Server Search API + Results Page)

## Goal
Implement the intelligent search on Vertex: connect the Sanity Context MCP (initial-context + GROQ tool), the server-side search API, and the full results page that renders two kinds of grounded, ranked result cards (video moments and lessons) over courses and lessons, per AGENTS.md §7/§8/§9/§10/§11. Reproduce `design/vertex-search.png`.

## Skills read
- `AGENTS.md` — loop (prompt-before-code), boundaries (pages read-only, browser holds no token/MCP/LLM, writes via server route), search is MCP + LLM surfaced as result cards not chatbox, grounded, video intelligence in dedicated `video` docs (one per URL, chapters + chunked transcript, never whole transcript to model), two-stage timestamp resolve (chapters first then transcript), playback on-site via provider embed with `?t=` start param, token-based wildcard OR text match, never phrase match, `pt::text(notes)` for Portable Text, critical rules in both system prompt and Context doc, private dataset, server-only token.
- `create-agent-with-sanity-context/SKILL.md` — MCP URL formats (`/context/mcp/:projectId/:dataset` base vs `/:slug` doc), `/initial-context` endpoint, `initial_context` / `groq_query` / `schema_explorer` tools, Bearer token, initial-context injection + prompt caching, content filter `groqFilter`, instructions.
- `dial-your-context/SKILL.md` — instructions are pure deltas, keep short, don't duplicate schema.
- `shape-your-agent/SKILL.md` — system prompt tone/guardrails (grounded, no invention).
- `sanity-best-practices` (schema, GROQ, TypeGen, Portable Text) — `defineType/defineField/defineArrayMember`, hotspot, slug source title, `pt::text()`, `match` wildcards, `score()` fallback.
- `node_modules/next/dist/docs` (App Router) — `app/search/page.tsx` searchParams Promise, server vs client boundaries, `route.ts` GET handler, `generateMetadata`, streaming/searchParams handling.

## Code inspected
- `app/page.tsx:8` `HeroSearch` posts `GET /search?q=`; `components/home/hero-search.tsx:41` native form action `/search` + PostHog `search_submitted`.
- `lib/sanity/client.ts:9` server-only client with `SANITY_API_READ_TOKEN`, `useCdn:false`, `perspective:'published'`.
- `lib/sanity/env.ts:4` asserts `NEXT_PUBLIC_SANITY_PROJECT_ID/DATASET`, `lib/sanity/data.ts:137` `getAllCourses`, `getLessonBySlug` (reverse course skeleton), `lib/sanity/queries.ts:25` projections.
- `lib/video.ts:49` `parseVideoUrl/buildEmbedUrl` (YouTube/Vimeo/Bunny) and `formatClock`.
- `studio/schemaTypes/{index.ts, documents/{course,lesson,category,instructor}, objects/module}` — course with embedded `module->{lessons[]->lesson}`, lesson `videoUrl/thumbnail/durationSeconds/notes/keyPoints/resources`, module numbers derived from order.
- `studio/data/{seed.ndjson,videos.json}` — 10 courses, 120 lessons, videoUrl is `https://www.youtube.com/watch?v=ID`, videos.json maps slug->ID; no `video` docs yet.
- `studio/sanity.config.ts:8` standalone Studio, `studio/schema.json` — confirms current schema has no `video` type, no `sanity.agentContext`.
- `.env.local:10` `NEXT_PUBLIC_SANITY_PROJECT_ID=d6vra092`, dataset `production`, read token present; no `NIM_API_KEY`, no MCP slug (uses NVIDIA NIM via OpenAI-compatible API at `https://integrate.api.nvidia.com/v1`).
- `components/ui/{cards/*,input.tsx,badge.tsx,button.tsx,card.tsx}` and `app/globals.css` tokens (primary-500 #f97316, canvas, font-display Playfair).
- `design/vertex-search.png` — header "Results for “data fetching”", count "Found 28 results across 8 courses", centered search input, `28 results` + `Most Relevant` sort, video cards (left thumbnail with play+duration 12:45, right course icon+name, title, description, `Lesson 5.1 · Data Fetching & Caching` + `Watch from 12:45`), lesson cards (left keyPoints bullets, right course icon+name, title, description, `Module 5` + `View lesson`), bottom CTA "Can't find… Browse all courses".
- `check.mjs` probe — `count(*[_type=="video"])=0`, `count(*[_type=="lesson"])=120`, `count(*[_type=="course"])=10`.
- Existing routes: `app/courses/*` exist; `app/search` does not yet.

## Decisions & assumptions
1. **Studio — video document**: add `studio/schemaTypes/documents/video.ts` (`video` document: `videoId` string*, `url` url*, optional `title`, `chapters: {startSeconds number*, label string*}[]`, `chunks: {startSeconds number*, text text*}[]`, preview subtitle chapters count). Keep `_id` derived from sanitized videoUrl (pipeline strips illegal chars). Update `schemaTypes/index.ts` and `structure.ts` (Videos list). Deploying schema is sufficient for MCP to see new type; dataset stays private.
2. **Offline ingestion (tooling, not request path)**: new script `studio/scripts/ingest-videos.mjs` (or lib) that iterates `videos.json` + lessons by `videoUrl` to create `video.*` docs: `videoId` = YouTube ID, `url` = `https://www.youtube.com/watch?v=ID`, `chapters` synthesized from lesson keyPoints/notes or single chapter from lesson title, `chunks` from `pt::text(notes)` split into ~60s pieces. Never stores whole transcript in one field. Script is idempotent (`createOrReplace`). Not run automatically; search has fallback when video count is 0 (see 4).
3. **Search config document**: per §10/§12, Context doc is `sanity.agentContext` with `slug`, `instructions`, `groqFilter`. Since `@sanity/context` plugin may lag Sanity major, don't install it; instead document via import: provide `studio/data/agent-context.ndjson` seed `{_id:"agentContext.vertex-search",_type:"sanity.agentContext", slug:{current:"vertex-search"}, groqFilter:'_type in ["course","lesson","video","instructor","category"]', instructions: <deltas>}` and note edits via Vision/MCP. MCP URL with slug `https://api.sanity.io/v2026-03-03/context/mcp/:projectId/:dataset/vertex-search` applies config; base URL works without doc. Both system prompt and Context doc carry critical rules because model follows system prompt more reliably (§12).
4. **Library — `lib/sanity/search.ts` (server-only)**: pure GROQ fallback that survives without video docs, embeddings, or LLM.
   - Tokenize `q` → 2-6 lowercased tokens (strip punctuation, len ≥2); wildcard `t*`; OR across `title match $t0 || pt::text(notes) match $t0 || keyPoints[] match $t0`.
   - Lesson GROQ: `*[_type=="lesson" && (OR)]{ _id,title,"slug":slug.current,videoUrl,thumbnail,durationSeconds,keyPoints,notes,"plainNotes":pt::text(notes),"courses": *[_type=="course" && references(^._id)]{_id,title,"slug":slug.current,icon,modules[]{_key,title,lessons[]->{_id,title,"slug":slug.current}}}}[0...120]`.
   - Video GROQ (when video docs exist): chapters-first scoring; filter `count(chapters[label match $t||...])>0 || count(chunks[text match $t||...])>0`; projection `{_id,url,chapters,chunks}[0...40]`; never return whole transcript — slice to top 2 matched chapters or top 2 chunks per video in JS.
   - Grounded mapping: video result always tied to lesson(s) that use `video.url` (lookup `videoUrlToLessons`); if video docs empty, synthesize up to 10 video results from lesson matches where title contains token (startSeconds 0, watchHref `/courses/{course.slug}/{lesson.slug}?t=0`).
   - Placement derived from course `modules` order (`moduleNumber=mi+1`, `lessonLabel=Lesson ${mi+1}.${li+1}`); skips orphan lessons (no course).
   - Ranking by specificity: exact phrase in title +50, multiple tokens in title bonus, title token +12, notes +4, keyPoints +6; chapter exact +45, chunk lower; sort all results `relevance desc`; deduplicate by id; compute `courseCount` via Set.
5. **MCP wiring — `lib/mcp/context.ts` (server-only)**: fetches `GET {MCP_BASE}/initial-context` with `Authorization: Bearer SANITY_API_READ_TOKEN`, caches result module-singleton (invalidation on server restart per §12). Exposes `getInitialContext()` and `getMcpUrl()` (reads `SANITY_CONTEXT_SLUG || vertex-search`, falls back to base). Also helper `callMcpTool(name,args)` via JSON-RPC POST for `groq_query` if needed.
6. **System prompt**: stored in `lib/mcp/system-prompt.ts` as template literal (escape backticks). Includes all critical rules duplicated from Context doc: return all ranked matches with count+sort, default Most Relevant, no cap, empty state → catalog; two kinds (video with course name+icon, Lesson X.Y in Module, thumbnail, clip length, matched second, watch from that second on lesson page; lesson with course, label, keyPoints); search both ways merge, rank by specificity (title exact beats broad), ground every result, video docs internal lookup never shown alone, token-based wildcard OR, never phrase match, `pt::text(notes)` for Portable Text, never return whole chunks. Instruction that LLM writes GROQ over schema via MCP and UI renders structured cards not chat.
7. **API — `app/api/search/route.ts` (server route, `export const dynamic='force-dynamic'`)**:
   - Reads `?q=`; validates length 1-200, else 400.
   - Attempts MCP+LLM path if `NIM_API_KEY` and `SANITY_API_READ_TOKEN` present: fetches initial-context, builds system prompt (initial-context + prompt), gets MCP tools via `mcpClient.tools()`, calls `generateText`/`streamText` with NVIDIA NIM via `createOpenAICompatible({baseURL:'https://integrate.api.nvidia.com/v1', headers:{Authorization:`Bearer ${NIM_API_KEY}`}}).chatModel('meta/llama-3.3-70b-instruct')` (OpenAI-compatible per `C:\Users\acer\Desktop\ai-sdk_nvidia nim.md`), zod-validated structured output `{results:[{kind:"video"|"lesson", lessonId, courseSlug, startSeconds?, relevance}]}` (never invents ids). Preferred path streams but for cards we return JSON (follow spec "streams results back" → support `Accept: text/event-stream` optionally).
   - If LLM unavailable or `text::semanticSimilarity` path would need embeddings, fallback to `performSearch(q)` from lib (keyword wildcard per §12). Also handles `groq_query` directly if LLM writes GROQ.
   - Caches initial-context; instruction changes need server restart (documented). Returns `{query,total,courseCount,results}` JSON. No token leakage, no browser MCP/LLM calls.
8. **Web — results page `app/search/page.tsx`** (server component, `searchParams: Promise<{q?:string,sort?:string}>`):
   - Reads `q`, `sort` (default `relevance`); calls `performSearch(q)` server-side (or fetches `/api/search?q=` if LLM path is primary; choose direct lib call for SSR to avoid double fetch, but keep API for client revalidation).
   - Renders per PNG: sticky `SiteHeader` with Bell+AuthControls, centered "SEARCH RESULTS" pill + `Results for “{q}”` with orange query, `Found {total} results across {courseCount} courses`, search input prefilled (reusing `HeroSearch` style but inline GET form), meta row ` {total} results` left + `Most Relevant` select right.
   - Results list: map `results` to two card components. Order is relevance; sort control currently only `Most Relevant` (future: `duration`); selecting re-sorts client-side.
   - Card specs:
     - Video: left 272×152 thumb with centered play circle + duration badge bottom-right, right column `icon|Course Title` + `VIDEO` orange pill, title `text-heading-3`, description 2 lines `text-body-sm text-neutral-500`, footer `Lesson 5.1 · Data Fetching & Caching` (FileText+Folder) + `Watch from 12:45 →` orange link (`watchHref`). Click goes to lesson page with `?t=startSeconds` → embed starts there.
     - Lesson: left 120px panel with bullets from `keyPoints` + checkmark, right similar but `LESSON` violet pill, footer `Module 5` + `View lesson ↗` orange.
   - Empty state: when `total===0` or `q` missing, shows illustration + "Can't find what you're looking for? Try different keywords or browse our full course catalog." + `Browse all courses →` button to `/courses`. Never shows mock data.
9. **Components**: `components/search/search-input.tsx` (client, controlled, syncs `?q` via router.push), `components/search/video-search-card.tsx`, `components/search/lesson-search-card.tsx`, `components/search/search-results.tsx` (client sort/filter), `components/search/empty-state.tsx`. Reuse `Badge` variants `video` (orange-50), `lesson` (violet-100), `Card`, `Button`, `Input`, `SiteHeader`, `urlFor` for thumbs/icons.
10. **Analytics**: `SearchResults` client tracks `search_performed` via PostHog (`query_length`, `result_count`) on mount; video card `Watch from` click tracks `video_play_clicked`; lesson card `View lesson` tracks `lesson_placement_clicked`. Browser uses `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` only.
11. **Env**: add to `.env.example` `NIM_API_KEY=` (server-only, NVIDIA NIM at `https://integrate.api.nvidia.com/v1`, model `meta/llama-3.3-70b-instruct` recommended — see `ai-sdk_nvidia nim.md`), `SANITY_CONTEXT_SLUG=vertex-search` optional; document that `SANITY_API_READ_TOKEN` is server-only, `NEXT_PUBLIC_SANITY_*` are public. Provider is `@ai-sdk/openai-compatible` via `createOpenAICompatible` (OpenAI-compatible), not `@ai-sdk/openai`.
12. **Responsiveness**: desktop is exact PNG (max-w-6xl, 12col spacing, rounded-lg border-neutral-100, shadow-xs). Mobile ≤375px stacks: header wraps, search input full-width, result cards stack thumbnail on top, meta row wraps.

## Files to touch
| File | Action |
|---|---|
| `studio/schemaTypes/documents/video.ts` | New — video doc type per §8/§9. |
| `studio/schemaTypes/index.ts` | Edit — import and register `video`. |
| `studio/structure.ts` | Edit — add Videos list item. |
| `studio/data/agent-context.ndjson` | New — seed Context doc `vertex-search`. |
| `studio/scripts/ingest-videos.mjs` | New — offline ingestion: map `videoUrl` → `video` docs with chapters/chunks (never whole transcript). |
| `lib/sanity/search.ts` | New — token-based GROQ search, chapter-first then transcript fallback, grounding, ranking (server-only). |
| `lib/mcp/context.ts` | New — MCP base/slug URL builder, initial-context fetch+cached, `callMcpTool`. |
| `lib/mcp/system-prompt.ts` | New — template literal system prompt with all critical §11 rules (escaped backticks). |
| `app/api/search/route.ts` | New — GET server route: validates `q`, tries MCP+LLM (if OPENAI_API_KEY) else `performSearch`, returns grounded JSON. |
| `app/search/page.tsx` | New — server page for `GET /search?q=` results per PNG (search header, count, sort, result lists, empty state). |
| `components/search/search-input.tsx` | New — client search input (prefilled, ⌘K, submit → /search). |
| `components/search/video-search-card.tsx` | New — matches PNG video card (thumb+play+duration, course icon/name, title, desc, lesson label+watch link). |
| `components/search/lesson-search-card.tsx` | New — matches PNG lesson card (keyPoints bullets + view lesson). |
| `components/search/search-results.tsx` | New — client wrapper for sort control + result rendering. |
| `components/search/empty-state.tsx` | New — bottom CTA card. |
| `sanity.types.ts` | Regenerate — TypeGen picks up `video` type. |
| `.env.example` | Edit — add `OPENAI_API_KEY` (server-only) and `SANITY_CONTEXT_SLUG`; keep token server-only note. |
| `package.json` | Edit — add `ai`, `@ai-sdk/openai-compatible` (for NIM `createOpenAICompatible`), `zod` (and `react-markdown` only for search reply if streaming), verify `next-sanity` stays. |
| `prompts/intelligent-search.md` | This file. |

## Requirements
- Search is full results page, not widget/chatbox; returns all ranked matches (no handful cap) with count `Found {n} results across {m} courses` and `Most Relevant` sort defaulting to relevance.
- Two grounded kinds: video result (course name+icon, `Lesson 5.1 in Data Fetching & Caching`, thumbnail, clip length, description, matched second, `Watch from 12:45` → `/courses/{course}/{lesson}?t={s}`) and lesson result (course, label, keyPoints, description, `View lesson` → lesson page).
- For query `data fetching`, both `*[_type=="lesson"]` title/`pt::text(notes)` matches and video `chapters` (then `chunks`) matches are searched and merged; title exact beats broad keyword.
- Never invent course/lesson/price/duration/timestamp; video docs are internal lookup; each video result tied to real lesson via `videoUrl`; no whole transcript/chunks array returned to model (few per video).
- Text match is token-based wildcard OR (`match "data*"` ORed, never phrase `"data fetching"`); Portable Text matched via `pt::text(notes)`.
- Critical query/ranking rules live in both inline system prompt and Context doc instructions.
- Browser never calls MCP/LLM, holds no read token; reads via server route only.
- Reproduce PNG: layout, spacing (max-w-6xl, gap-4 cards, rounded-lg borders), typography (Playfair for results title, Inter for body), color (primary-500 #f97316 orange for VIDEO pill/link, violet for LESSON), states (hover, focus-visible).
- Plays on site via provider embed; deep link `?t=` uses `lib/video.ts` provider start param (YouTube `start`, Vimeo `#t=Ns`, Bunny `start`).
- Responsive to 375px (cards stack, header collapses).

## Security considerations
- `SANITY_API_READ_TOKEN` server-only (`import "server-only"` in `lib/sanity/*` and `lib/mcp/*` and `app/api/search/route.ts`); never `NEXT_PUBLIC_` nor sent to browser. Web dataset is private; all fetches server-side.
- `NIM_API_KEY` server-only (NVIDIA NIM, `https://integrate.api.nvidia.com/v1`); only publishable is `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`. Get key at https://build.nvidia.com/explore/discover.
- MCP Bearer token is the Sanity read token; URL is constructed server-side.
- Video ingestion never exposes raw caption fetch keys to client.
- Validate `q` length ≤200, strip control chars; GROQ uses parameterized `$t` bindings, no string interpolation of raw user input into query string (except safe token wildcards as params).

## Acceptance criteria
- [ ] `npm run typecheck` and `npm run lint` pass; `npm run build` passes (route is dynamic).
- [ ] Visiting `GET /search?q=data%20fetching` shows header `Results for “data fetching”` + `Found {n} results across {m} courses` (n>0, m≥1) and input prefilled `data fetching`.
- [ ] Response contains ≥1 `VIDEO` card with real thumbnail, correct course icon/name, `Lesson X.Y` label, description from notes, `Watch from mm:ss` link; clicking goes to `/courses/{slug}/{lessonSlug}?t={s}` and lesson page video iframe src contains `start={s}` (YouTube) and plays inline.
- [ ] Response contains ≥1 `LESSON` card with real course, keyPoints bullets, `View lesson` → lesson page.
- [ ] Empty query `/search?q=` or no matches shows empty state card "Can't find…" + `Browse all courses` → `/courses`.
- [ ] `curl /api/search?q=data%20fetching` returns JSON `{query,total,courseCount,results:[{kind,...}]}` grounded (every id/slug resolves via Vision `*[_type=="lesson"&&slug.current==$slug]` and course reverse reference check).
- [ ] `count(*[_type=="video"])` may be 0; search still returns video results (synthetic) when lesson titles match; when video docs seeded, chapter match appears before chunk fallback.
- [ ] Token handling verified: browser `window.__ENV` or view-source never contains `SANITY_API_READ_TOKEN` or `NIM_API_KEY`.
- [ ] Mobile 375px: no horizontal scroll, cards stack, sort select remains usable.

## Checks to run
1. `npm run typecheck` (web) + `npx tsc --noEmit` parity.
2. `npm run lint`
3. `npm run build` (verify `/search` and `/api/search` routes, no client token leak)
4. Studio: `npm run typegen` from `studio/` (regenerates `sanity.types.ts` with video), `npx sanity deploy` (or `sanity schema deploy`) if credentials allow; else `npm run build` there.
5. `npm run dev` manual:
   - Open `/` → ⌘K focuses HeroSearch → type `data fetching` Enter → lands on `/search?q=data%20fetching` side-by-side PNG.
   - `curl "http://localhost:3000/api/search?q=data%20fetching"` JSON shape.
   - Click a video card Watch → lesson page with `?t=` and embed starts there.

## Manual test steps
1. `npm install` (adds `ai`, `@ai-sdk/openai-compatible`, `zod`) then `npm run dev`. NIM uses `createOpenAICompatible({name:'nim', baseURL:'https://integrate.api.nvidia.com/v1', headers:{Authorization:`Bearer ${NIM_API_KEY}`}})` and `nim.chatModel('meta/llama-3.3-70b-instruct')` per `ai-sdk_nvidia nim.md`.
2. Open `http://localhost:3000/` and `http://localhost:3000/search?q=data%20fetching` split-screen with `design/vertex-search.png`.
3. Verify hero/header typography (SEARCH RESULTS pill #ffeee5, results title Playfair 36px, count text-sm #64748b), search input height h-14 prefilled, trailing ⌘K kbd.
4. Count line left `28 results`-equivalent real count vs right `Most Relevant` select.
5. Inspect first VIDEO card: 272×152 rounded thumb with white play circle, black 12:45 badge, right side orange VIDEO pill `bg-primary-100`, title 18px semibold, desc 14px #64748b, footer icons + orange Watch link → new tab `?t=` present.
6. Inspect first LESSON card: left bullet panel (`· Fetching strategies`...), check icon, right LESSON violet pill, `View lesson ↗` link.
7. Empty test: `http://localhost:3000/search?q=zzzzz_no_match` shows peach CTA + `Browse all courses` button.
8. Network tab: `__NEXT_DATA__` / page source contains no `skas` token.
9. Studio: `http://localhost:3333` shows Videos type; Vision run `*[_type=="video"][0]{chapters,chunks}` never returns >2 matched snippets (search API trims).
10. Run `npm run build` → no type errors; commit.

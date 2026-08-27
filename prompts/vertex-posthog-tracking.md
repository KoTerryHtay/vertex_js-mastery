# Implementation Prompt — PostHog Tracking for Search, Video, and Progress

## Goal
Add PostHog product analytics for features built since the basic setup: `search_performed` (with query), `search_result_opened` (with result type), `video_played`, `video_progress` / `video_watch_depth`, `resume_used`, `lesson_completed`, plus the remaining engagement moments AGENTS.md §7/§11 requires (catalog/lesson views, module/lesson clicks). Keep browsing public, gate only what a feature marks protected, and never expose private keys to the browser.

## Skills read
- `AGENTS.md` — §5 boundaries (pages read-only, server-only Sanity client with private dataset/token, search API is server route via Context MCP + LLM, search UI is client component, analytics is PostHog with public project key in browser / private key server-only, browser never writes progress, writes go via server route with write token), §6 tech stack (Next App Router, Clerk, PostHog, `instrumentation-client.ts` pattern, `posthog-js` client vs `posthog-node` server), §7 decisions (analytics moments: catalog + lesson views, search performed, video play + watch depth, lesson completed; also progress is per-Clerk-user `completed + resume position` surfaced as marks/resume affordance), §11 search behavior (full results page, two kinds: video moments + lessons, count + sort), §12 traps (private dataset, token on server only, env handling, PostHog public key ok in browser).
- `integration-nextjs-app-router` skill — `references/next-js.md` client setup via `instrumentation-client.ts` (`posthog.init` with `api_host: "/ingest"`, `defaults: "2026-01-30"`, `capture_exceptions`), reverse-proxy rewrites (`/ingest/*` → `us.i.posthog.com`), `PostHogIdentifier` pattern (`useUser` → `posthog.identify(user.id,{email,name})` + `reset` on sign-out), `references/COMMANDMENTS.md` rules (env vars optional — never hardcode, minimal changes, never PII in `capture` properties, PII only in `identify`, `tracing_headers` for linking client/server, `posthog-js` browser-only / `posthog-node` server-only with `flushAt:1 flushInterval:0` + `await flush/shutdown` per request handler), server client `lib/posthog-server.ts` singleton pattern from docs.
- `node_modules/next/dist/docs` — App Router `app/search/page.tsx` has `searchParams: Promise<>` server component, `app/api/search/route.ts` is `export const dynamic="force-dynamic"` server route, `lib/sanity/search.ts` is `import "server-only"` + tokenized GROQ wildcard OR, `components/search/*` are `"use client"` cards, lesson page is server component with client `LessonVideoPlayer`.

## Code inspected
- `instrumentation-client.ts:1` — `posthog.init(token,{api_host:"/ingest", ui_host:"https://us.posthog.com", defaults:"2026-01-30", capture_exceptions:true, debug:dev})` with loud missing-token error in dev, no-op in prod; comment says never combine with `PostHogProvider`.
- `next.config.ts:5` — rewrites `/ingest/static/*` + `/ingest/array/*` → `us-assets.i.posthog.com`, `/ingest/*` → `us.i.posthog.com`, `skipTrailingSlashRedirect:true` — matches skill proxy requirement.
- `components/posthog-identifier.tsx:12` — `"use client"` `PostHogIdentifier` mounted in `app/layout.tsx:34` inside `ClerkProvider`; `useUser` → `posthog.identify(user.id,{email,name,username})` else `reset()`.
- `app/layout.tsx:34` — `PostHogIdentifier` already wired; no `PostHogProvider`.
- `components/home/hero-search.tsx:5` — client `HeroSearch` form `action="/search"` already captures `posthog.capture("search_submitted",{query_length})` on submit (no query value, length only — to be replaced by `search_performed` with query).
- `components/search/search-input.tsx:1` — client `SearchInput` with `router.push(/search?q=)` — currently no PostHog call.
- `components/search/search-results.tsx:1` — client wrapper, `useState(sort)`, sorts by relevance, maps `results` to `VideoSearchCard` / `LessonSearchCard`; currently no capture on open or sort.
- `components/search/video-search-card.tsx:32` + `lesson-search-card.tsx:27` — pure presentational client cards with `Link` to `watchHref` / `href`; no capture.
- `components/course/course-view-tracker.tsx:19` — `"use client"` `CourseViewTracker` fires `posthog.capture("course_viewed",{course_slug,course_title,level,module_count,lesson_count})` on mount (eslint-disable deps so once).
- `components/course/course-cta.tsx:19` — `CourseCta` captures `course_started` + `course_bookmarked`; `components/course/module-accordion.tsx:53` captures `module_expanded` + `lesson_clicked` — establishes existing event namespace is snake_case.
- `app/search/page.tsx:34` — server `SearchPage` `performSearch(q)` direct (not via `/api/search`); shows count `Found {total} across {courseCount}`; no server capture yet.
- `app/api/search/route.ts:13` — `GET ?q=` handler: validates 200-char max, tries MCP+LLM if `NIM_API_KEY` then falls back to `performSearch`; currently no PostHog.
- `lib/sanity/search.ts:281` — `performSearch` is `import "server-only"`; tokenization → wildcard OR GROQ, chapter-first then transcript fallback, never whole chunks to model — analytics must not leak full transcript either.
- `app/courses/[slug]/page.tsx:167` — mounts `CourseViewTracker`; `app/courses/[slug]/[lessonSlug]/page.tsx:56` parses `?t=` → `startSeconds`, renders `LessonVideoPlayer` iframe via `lib/video.ts:62` `buildEmbedUrl(url,start)` (YouTube `start`, Vimeo `#t=Ns`, Bunny `start`); `LessonSidebar` + `LessonTabs` presentational (sidebar 35% placeholder, not tracked yet).
- `components/lesson/video-player.tsx:5` — client iframe with `key={embedUrl}` — needs companion tracker for play / watch depth / resume (iframe is YouTube/Vimeo/Bunny embed, no custom player).
- `lib/sanity/queries.ts` + `data.ts:137` — `getAllCourses`, `getLessonBySlug` (reverse skeleton) already used for `lesson_viewed` derivation.
- `package.json:22` — `posthog-js` present, `posthog-node` not yet (needs install); env in `.env.example:29` has `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` + `NEXT_PUBLIC_POSTHOG_HOST`, no server private key annotation yet.

## Decisions & assumptions
1. **Taxonomy (snake_case events, snake_case properties, no PII in properties)** — centralize in `lib/posthog-events.ts` constants:
   - `search_performed` — when a query is executed. Props: `query` (truncated ≤120 chars, `query_length`, `result_count`, `course_count`, `source` (`api`|`search_page`|`hero`|`search_input`), `has_results` bool, `sort` if applicable, `$current_url`). Server-captured where search runs server-side (API route + search page) is authoritative; client `HeroSearch`/`SearchInput` also send a lightweight `search_performed` on submit for immediate funnel but server event is deduped by `source`.
   - `search_result_opened` — click on a result card. Props: `query`, `result_type` (`video`|`lesson`), `course_slug`, `lesson_slug`, `start_seconds` (video only), `position` (rank index 0-based), `relevance_score`, `module_number`, `lesson_label`, `$current_url`. Fired in card click handlers.
   - `search_sort_changed` — sort select change. Props: `query`, `sort_from`, `sort_to`.
   - `video_played` — user starts playback (iframe becomes interactive / container click / mount with auto-resume). Props: `course_slug`, `lesson_slug`, `provider` (`youtube`|`vimeo`|`bunny`|`unknown`), `start_seconds`, `has_resume` bool, `course_title` (optional short). Fired from new `VideoProgressTracker` wrapping `LessonVideoPlayer`.
   - `video_progress` + `video_watch_depth` — watch depth thresholds. Single event `video_progress` with `progress_percent` (25/50/75/100) plus `current_seconds`, `duration_seconds`, `percent` alias; also alias `video_watch_depth` if product prefers distinct. Fired via timer based on `durationSeconds` (lesson duration) since provider embed has no player API — polling `setInterval` after `video_played`, debounced to fire each threshold at most once per mount/session. Never sends transcript text.
   - `resume_used` — deep link resume consumed. Props: `course_slug`, `lesson_slug`, `resume_seconds`, `source` (`search_result`|`continue_learning`|`progress_dock`|`url_param`), `provider`. Fired when `startSeconds>0` present on lesson mount and when Continue Learning is clicked with a stored/derived position.
   - `lesson_viewed` — `catalog_viewed`-style engagement for lesson. Props: `course_slug`, `lesson_slug`, `lesson_title` (short), `module_number`, `lesson_label`, `duration_seconds`, `$current_url`. Fired once on lesson page mount.
   - `lesson_completed` — user marks complete. Props: `course_slug`, `lesson_slug`, `module_number`, `duration_seconds`, `completion_source` (`button`|`auto_threshold` if watch ≥90%). Button lives in `LessonCompleteButton` / `LessonTabs`.
   - Keep existing `course_viewed`, `course_started`, `lesson_clicked`, `module_expanded` (already correct snake_case) — add `catalog_viewed` for `/courses` list.
2. **Server vs client boundary** — Per AGENTS.md §5 never cross: server route `/api/search` and server component `app/search/page.tsx` are server-side actions, so their `search_performed` must use `posthog-node` (`lib/posthog-server.ts`). All UI clicks (result opened, video play, progress, resume, lesson completed) are browser — use `posthog-js` `posthog.capture` in `"use client"` handlers. Lesson/catalog views are browser mounts (`useEffect` once) — also client. No token in browser beyond `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`; read/write Sanity tokens stay server-only.
3. **Server client shape** — New `lib/posthog-server.ts` (`import "server-only"`) singleton: `getPostHogClient()` reads `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`/`NEXT_PUBLIC_POSTHOG_HOST` (same token the wizard created — PostHog Cloud uses same project token for node), options `flushAt:1, flushInterval:0`, helper `captureServerEvent({distinctId,event,properties})` that no-ops if token missing (dev throws already handled in instrumentation-client, server stays silent but returns), guards PII (never puts email/name/query PII beyond truncated query), and `await client.flush()` before return (handlers are short-lived — skill rule: `await flush` for shared client, `await shutdown` for per-request). `resolveDistinctId(req, clerkUserId)` prefers Clerk `userId` (`auth()`), else `x-posthog-distinct-id` forwarded by `tracing_headers`, else `"anonymous"` — never shared literal invent. For dev without token, no-op.
4. **Client identification linkage** — Update `instrumentation-client.ts` to add `tracing_headers: ["localhost", "127.0.0.1"]` is not needed for same-origin, but keep `api_host:"/ingest"`; optionally add `capture_pageview:false` keep autocapture on (skill: leave on unless asked). Server will read Clerk `userId` directly, so `X-POSTHOG-DISTINCT-ID` is secondary. `PostHogIdentifier` stays the source of truth for client `distinct_id`; server reads `auth()` as canonical.
5. **No PII beyond Clerk userId** — Skill commandment: never send email/name/phone/address/IP or user-generated PII in `capture` properties. `identify` already sends `email/name` as person props — `capture` must strip them. For `search_performed`, query is user-generated content; treat as non-PII but truncate to 120 chars and never echo full email-like strings (if query matches email regex, send only `query_length` + `has_email_like:true` instead of value). All events include only slugs/titles truncated, counts, seconds, enums. `distinctId` is Clerk `userId` (stable, not email) per PostHog guide.
6. **Watch depth implementation without custom player** — AGENTS.md §7 says do not build custom player, use provider embed. So `VideoProgressTracker` cannot hook provider events; instead: on `video_played` start a `setInterval(1000)` that increments a local `elapsed` counter while page is visible (`document.visibilityState`), computes `percent = elapsed/durationSeconds*100`, fires `video_progress` at 25/50/75/100 thresholds once. If `durationSeconds` unknown, fire `video_progress` with `time_watched_seconds` buckets (30s,60s,120s). Also listen for `visibilitychange` pause. This satisfies "how far it is watched" without needing player API. For YouTube we could enhance later with `postMessage` but not now.
7. **Resume affordance** — Lesson page already parses `?t=` via `parseStart(sp)`; add `ResumeTracker` that on mount if `startSeconds>0` captures `resume_used` with `resume_seconds:startSeconds, source:"url_param"`. Also `CourseCta` Continue Learning + progress dock Continue + search result `Watch from` all set `source` accordingly.
8. **Existing capture de-duplication** — `HeroSearch` currently `search_submitted` → rename/alias to `search_performed` with `query` + `query_length` + `source:"hero"`; keep legacy name as extra if analytics expects but primary is `search_performed`. Same for `SearchInput`. `CourseViewTracker` stays; add `CatalogViewTracker` + `LessonViewTracker`.
9. **Env** — Update `.env.example` comments: `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` is public project key (ok in browser), `NEXT_PUBLIC_POSTHOG_HOST` optional, server uses same token via `posthog-node` (no separate private key needed for capture). Note: any future private PostHog API key stays server-only.

## Files to touch
| File | Action |
|---|---|
| `lib/posthog-server.ts` | New — `import "server-only"`, singleton `PostHog` (`posthog-node`, `flushAt:1,flushInterval:0`), `captureServerEvent` + `resolveDistinctId` helpers, no-op if token missing. |
| `lib/posthog-events.ts` | New — constants `POSTHOG_EVENTS` (snake_case) + `sanitizeQueryForCapture(q)` (truncate 120, email-like guard) — shared by client + server without importing node. |
| `instrumentation-client.ts` | Edit — keep `posthog.init` but ensure `api_host:"/ingest"`, `defaults:"2026-01-30"`, `capture_exceptions:true`; optionally add `tracing_headers` if cross-origin needed; keep dev loud missing-token throw. |
| `app/api/search/route.ts` | Edit — after `performSearch(q)` (success + error branch) call `captureServerEvent({distinctId:resolveDistinctId(req, (await auth()).userId), event:"search_performed", properties:{query:sanitize(q),query_length, result_count,course_count, source:"api", has_results, $current_url}})` with `await flush`; validate `q` length already done. |
| `app/search/page.tsx` | Edit — server `SearchPage`: after `performSearch` (or empty fallback) do same server capture with `source:"search_page"` using `headers()` + `auth()` to resolve distinctId; also render new `SearchSortTracker` wiring. |
| `components/home/hero-search.tsx` | Edit — replace `search_submitted` with `posthog.capture(POSTHOG_EVENTS.SEARCH_PERFORMED,{query:sanitize,query_length,source:"hero",$current_url})` in `handleSubmit` before native submit. |
| `components/search/search-input.tsx` | Edit — add `posthog.capture` in `onSubmit` before `router.push`, props `query,query_length,source:"search_input"`. |
| `components/search/search-results.tsx` | Edit — add `onSortChange` handler that fires `search_sort_changed`; pass `query` prop down; thread `onResultOpen` callback to cards that fires `search_result_opened`. |
| `components/search/video-search-card.tsx` | Edit — add `onClick` on both thumbnail + title Links that fires `search_result_opened` with `result_type:"video", position, start_seconds, course_slug, lesson_slug, query`. |
| `components/search/lesson-search-card.tsx` | Edit — same for `result_type:"lesson"` (no start_seconds). |
| `components/lesson/video-player.tsx` | Edit — wrap with `VideoProgressTracker` or enhance to accept `courseSlug/lessonSlug/durationSeconds/provider` props and report `video_played` on mount/interaction. |
| `components/lesson/video-progress-tracker.tsx` | New — `"use client"` timer-based watch depth: `video_played` on mount/click, then 25/50/75/100 `video_progress` via interval; handles `resume_used` if `startSeconds>0`. |
| `components/lesson/lesson-view-tracker.tsx` | New — `"use client"` fires `lesson_viewed` once on mount (course/lesson slugs, moduleNumber, duration). |
| `components/lesson/lesson-complete-button.tsx` | New — `"use client"` button (or enhance `LessonTabs`) that fires `lesson_completed` with course/lesson slugs, moduleNumber. |
| `components/course/catalog-view-tracker.tsx` | New — `"use client"` fires `catalog_viewed` once on `/courses` mount with `course_count`. |
| `app/courses/page.tsx` | Edit — mount `CatalogViewTracker`. |
| `app/courses/[slug]/[lessonSlug]/page.tsx` | Edit — mount `LessonViewTracker` + `VideoProgressTracker` (+ `LessonCompleteButton` placement) and `ResumeTracker` logic; pass `startSeconds`, `durationSeconds`, `provider` via `parseVideoUrl`. |
| `components/course/course-cta.tsx` | Edit — Continue Learning click also fires `resume_used` (source `continue_learning`) if resume position implied. |
| `package.json` | Edit — add `posthog-node` (server capture, `npm install posthog-node --save`). |
| `.env.example` | Edit — clarify PostHog token is public project key, server uses same token via `posthog-node`; keep `NEXT_PUBLIC_POSTHOG_HOST`. |
| `prompts/vertex-posthog-tracking.md` | This file. |

## Requirements
- Events are snake_case, properties snake_case, no PII in properties. Only `identify` carries `email/name`; captures carry `query` truncated + `query_length`, slugs, counts, seconds, enums. Truncate query to ≤120 chars; email-like query sends length only + flag.
- `search_performed` includes `query` (truncated) and is captured server-side where search runs (API route + search page); client hero/input also emit for funnel but server is authoritative.
- `search_result_opened` includes `result_type` (`video`|`lesson`) + `position` + `start_seconds` for video.
- `video_played` fires when playback starts; `video_progress`/`video_watch_depth` fire at 25/50/75/100% thresholds (or time buckets if duration unknown) — at most once per threshold per mount.
- `resume_used` fires when a deep link `?t=` is consumed (lesson mount with `startSeconds>0`) and when Continue Learning / progress dock resume is clicked.
- `lesson_completed` fires from explicit Complete action (and optionally auto at ≥90% watched) with course/lesson slugs + module.
- Also track `catalog_viewed` (`course_count`), `lesson_viewed`, and keep existing `course_viewed`/`module_expanded`/`lesson_clicked` — all with clear prop shapes.
- Browser never holds Sanity read token nor calls MCP/LLM; server never leaks token to client; `posthog-js` only in browser, `posthog-node` only on server with `flushAt:1,flushInterval:0` + `await flush/shutdown`.
- Reverse proxy `/ingest/*` stays (both `/static/*` + `/array/*` → assets) so events bypass blockers.

## Security considerations
- `SANITY_API_READ_TOKEN` and `NIM_API_KEY` remain `import "server-only"` — never `NEXT_PUBLIC_`, never in client bundle. PostHog token is `NEXT_PUBLIC_` by design (public project key) — ok in browser per skill; no private PostHog API key in client.
- `instrumentation-client.ts` throws in dev if `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` missing (loud), no-ops in prod — satisfies skill missing-config rule.
- PII: `identify` sends `email/name/username` as person props once; `capture` sends only truncated `query`/slugs/counts/seconds — never email/phone/IP. Queries containing personal data are truncated and email-like detection prevents leaking full address. `distinctId` is Clerk `userId` (stable, not email) per PostHog "Identifying users" guide; anonymous fallback is per-visitor id, never shared literal.
- GROQ already uses parameterized `$t` wildcards — not string interpolation — so analytics changes don't affect injection surface. `q` validated ≤200 chars in route + page.
- `tracing_headers` only forwards distinctId/sessionId to same-origin server; no cross-origin leak.

## Acceptance criteria
- [ ] `npm run typecheck` + `npm run lint` pass; `npm run build` passes with no client token leak.
- [ ] With `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` set and PostHog debug (`?__posthog_debug=true` or `debug:true` in dev), Network shows POST to `/ingest/e/?...` on: hero search submit, search input submit, result card click, video play, progress thresholds, lesson view, lesson complete, catalog view.
- [ ] `GET /api/search?q=data%20fetching` (with `CLERK` session or anon) captures server `search_performed` with `query:"data fetching", query_length:13, result_count>0, course_count≥1, source:"api"` — visible in PostHog Live Events (or mocked via `posthog-node` flush).
- [ ] Visiting `/search?q=data%20fetching` captures server `search_performed` with `source:"search_page"` + `result_count` matching JSON; client also captures `search_performed` on hero/input submit (deduped by `source`).
- [ ] Clicking a VIDEO result captures `search_result_opened` with `result_type:"video", start_seconds:number, position:number, course_slug, lesson_slug`.
- [ ] Clicking a LESSON result captures `search_result_opened` with `result_type:"lesson"` (no `start_seconds`).
- [ ] Changing sort (when `sort` param present) captures `search_sort_changed`.
- [ ] Opening `/courses/[slug]/[lessonSlug]` fires `lesson_viewed` once; if `?t=45` present fires `resume_used` with `resume_seconds:45, source:"url_param"`.
- [ ] Interacting with the video fires `video_played` then `video_progress` at 25/50/75/100% (or time buckets) — at most once each per mount.
- [ ] Clicking Lesson Complete fires `lesson_completed` with `course_slug, lesson_slug, module_number`.
- [ ] `/courses` mount fires `catalog_viewed` with `course_count`; existing `course_viewed`, `module_expanded`, `lesson_clicked` still fire.
- [ ] View-source / bundle contains no `SANITY_API_READ_TOKEN` or `NIM_API_KEY`; only `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` is visible.
- [ ] Truncation verified: query of 200 chars captured as ≤120; email-like query (`foo@bar.com`) does not echo full address.

## Checks to run
1. `npm run typecheck` (web) — post write of `lib/posthog-server.ts` + trackers.
2. `npm run lint`
3. `npm run build` — verify `/search`, `/api/search`, `/courses/[slug]/[lessonSlug]` are dynamic and no `SANITY_API_READ_TOKEN` in client chunks (`grep -r "SANITY_API_READ_TOKEN" .next/static` empty).
4. `npm run dev` manual — see steps below.

## Manual test steps
1. `npm install` (adds `posthog-node`) then `npm run dev`; ensure `.env.local` has `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=phc_...`, `NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com`, `SANITY_API_READ_TOKEN`, `NEXT_PUBLIC_SANITY_*`.
2. Open `http://localhost:3000/?__posthog_debug=true` DevTools Network filter `ingest`. Observe `posthog-js` `config` + `decide` loads via `/ingest/static/` and `/ingest/array/`.
3. On home, type "data fetching" in HeroSearch Enter → check Network `e` payload `event:"search_performed", properties:{query:"data fetching",query_length:13,source:"hero"}` before navigation.
4. Land on `/search?q=data%20fetching` → verify server log (or PostHog Live) has `search_performed source:"search_page" result_count N course_count M`; page shows count. Change sort select → `search_sort_changed`.
5. Click first VIDEO card Watch from → Network `search_result_opened` with `result_type:"video", start_seconds, position`; URL is `/courses/{slug}/{lessonSlug}?t={s}`.
6. Back, click first LESSON card View lesson → `search_result_opened` with `result_type:"lesson"`.
7. Go to `/courses` → `catalog_viewed {course_count}`; click any course → existing `course_viewed`.
8. Open `/courses/[slug]/[lessonSlug]?t=60` → `lesson_viewed` + `resume_used {resume_seconds:60,source:"url_param"}` on mount; click play area on video → `video_played {provider,start_seconds,has_resume:true}`; keep tab visible  → after ~25%/50%/75%/100% of `durationSeconds` (short lesson ~400s, so wait or set `durationSeconds` small for test) see `video_progress {progress_percent:25}` etc, each once.
9. In Lesson Content, click Complete Lesson → `lesson_completed {course_slug,lesson_slug,module_number}`.
10. Sign in with Clerk test user (pk_test_...), repeat search → verify `identify` still maps events to that `userId` (PostHog Live shows same distinctId as Clerk id, not anonymous); sign out → `reset` stops mapping.
11. Run `npm run build` → no type/lint errors; `grep -R "skas" .next/static` returns no hits.

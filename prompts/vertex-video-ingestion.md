# Implementation Prompt — Offline Video Ingestion Pipeline

## Goal
Harden the offline video ingestion pipeline that builds `video` documents with timestamped transcript chunks and chapter markers per AGENTS.md §7/§8/§9. One `video` doc per unique `videoUrl`, keyed by a sanitized `videoId` derived from the URL, with `chapters: {startSeconds,label}[]` (table of contents, clean) and `chunks: {startSeconds,text}[]` (short transcript pieces). Never store the whole transcript in one field, never return whole arrays to the model. Pipeline runs offline (not in request path), is idempotent, handles YouTube/Vimeo/Bunny, and ties each video doc to the lesson(s) that use that URL.

## Skills read
- `AGENTS.md` — offline pipeline is dedicated tooling (`studio/scripts/...`), never in request path; one doc per unique video URL; id from URL stripped of chars Sanity rejects; transcript as many short `chunks`, chapters as `chapters`; whole transcript never in a single field; `lib/video.ts` provider parsing + embed start param; YouTube/Vimeo/Bunny require both ingestion and playback (§9) to count as supported; private dataset token server-only.
- `sanity-best-practices` — `video` doc shape, `defineType/defineField` already in `studio/schemaTypes/documents/video.ts:4`; `_id` constraints `[a-zA-Z0-9._-]`, transactions, `createOrReplace`, `Vision` verification.
- `lib/video.ts:9` — `parseVideoUrl`, `extractYouTubeId`, `extractVimeoId`, `buildEmbedUrl` (YouTube `start`, Vimeo `#t=Ns`, Bunny `start`).

## Code inspected
- `studio/schemaTypes/documents/video.ts:4` — exists: `videoId` string*, `url` url*, optional `title`, `chapters[]` `{startSeconds number*, label string*}`, `chunks[]` `{startSeconds number*, text text*}`.
- `sanity.types.ts:66` — generated `Video` type (`videoId`, `url`, `title?`, `chapters`, `chunks` with `_key`).
- `studio/schemaTypes/documents/lesson.ts:22` — `videoUrl` url*, `durationSeconds`, `notes` Portable Text, `keyPoints` string[], `thumbnail`.
- `lib/video.ts:9` — provider parsers (YouTube youtu.be / youtube.com / embed, Vimeo `/(\d+)`, Bunny mediadelivery/bunny.net); `formatClock`.
- `lib/sanity/search.ts:192` — chapter-first then chunk fallback, `buildVideoGroq` filters `count(chapters[label match])` / `count(chunks[text match])`, synthesizes up to 10 video hits at `t=0` when `videoDocs` empty; expects `video.url` ↔ `lesson.videoUrl` join for grounding.
- `studio/data/seed.ndjson:12+` — 120 lessons, each `videoUrl: https://www.youtube.com/watch?v=ID`, `duration` number, `notes` Portable Text, `keyPoints` absent from seed shape (later added); no `video` docs yet (`count(*[_type=="video"])=0` in check.mjs).
- `studio/data/videos.json:1` — map `slug → {id, title, duration, query}` used to enrich titles/durations; IDs match `videoUrl` YouTube IDs.
- `studio/scripts/ingest-videos.mjs:1` — current placeholder: iterates `*[_type=="lesson"]`, groups by `videoUrl`, derives `vid` via `URL.searchParams.get("v")` fallback, `sanitizeId` (`[^a-zA-Z0-9._-]` → `-`), `ptToPlain`, `buildChapters` from `keyPoints` or title, `splitIntoChunks` (20 words, interval = duration/chunks, capped 12). Weaknesses: no provider branching, no real caption fetch attempt, fixed 20-word chunks, capped 12, no videos.json enrichment, no --dry-run, error handling minimal, token reads missing `SANITY_API_WRITE_TOKEN` fallback doc, no logging of skipped orphans.
- `studio/scripts/conform-provided-seed.mjs:1` — uses `SANITY_AUTH_TOKEN`; shows preferred token name varies.
- `lib/sanity/client.ts:9` — server-only read client with `SANITY_API_READ_TOKEN`.
- `studio/env.ts:1` / `studio/package.json:6` / `studio/sanity.cli.ts:1` — env is `SANITY_STUDIO_PROJECT_ID/DATASET`, `SANITY_STUDIO_API_VERSION`.
- `app/search/page.tsx:44` + `lib/mcp/*` — pipeline not in request path, search handles empty video docs via synthetic fallback, but real ingestion should make that fallback rarely needed.

## Decisions & assumptions
1. **Keep existing `video` schema as-is** — no schema changes needed; verify `studio/schema.json` already includes it and TypeGen is current. If not, note regeneration.
2. **Rewrite `studio/scripts/ingest-videos.mjs` as hardened offline tool**:
   - **Id derivation**: reuse `lib/video.ts` logic in JS: `parseVideoUrl` equivalent — YouTube → `extractYouTubeId` else fallback to `v` param/last segment; Vimeo → numeric ID prefixed `vimeo-`; Bunny → sanitized full URL hash/slug; generic → sanitized URL. `sanitizeId` ensures `^[A-Za-z0-9._-]+$`, strip leading/trailing `-`, max 80 chars, fallback `video`. Build `_id = video.${vid}` and `videoId = vid`.
   - **Provider branching**: detect `youtube|vimeo|bunny|unknown` per URL. YouTube path attempts real transcript/chapter ingestion first, with graceful fallback; Vimeo/Bunny paths use synthetic generation (documented as “supported via authored chapters + notes-derived chunks; ingestion degrades to synthetic when provider captions unavailable”).
   - **YouTube real ingestion attempts (best-effort offline)**:
     - Fetch transcript: try `https://www.youtube.com/api/timedtext?v=ID&lang=en` and `&lang=en` timedtext JSON3 (`&fmt=json3`) with `fetch` + 5s timeout; parse `<text start=".." dur="..">` or JSON3 `events[]`. On success, normalize to `[{startSeconds, text}]`, merge adjacent cues to ~40-60 chars before chunking, keep per-cue timestamp. On failure (403 / no captions / network), fall back to synthetic from `ptToPlain(notes)` + `title`.
     - Fetch chapters: try `https://noembed.com/embed?url=` oEmbed or YouTube data via `videos.json` duration + lesson `keyPoints` as authoritative; if timedtext fetch included chapter-like cues, prefer `keyPoints`-derived chapters (clean labels per §9) as table of contents. Real chapters are never hallucinated — fallback is `keyPoints` → chapters spaced `duration / kps.length`, else two chapters (0, duration/2).
     - No API key required; failures are expected offline and degrade silently — never throw.
   - **Chunk building**: `splitIntoChunks` improvement — 24 words per chunk ≈ 150-180 chars, interval = `durationSeconds / totalChunks` rounded, each chunk gets `_key: chunk-{i}` with stable startSeconds (`floor(i * interval)`), max 40 chunks per video (still small enough for search to trim to 2 per query, but not whole-transcript). Prefer real cue timestamps when from timedtext (use cue start, not synthetic interval).
   - **Enrichment via `videos.json`**: load JSON if present, map YouTube ID → `{title, duration}`; use for `title` and `durationSeconds` fallback when lesson duration missing; log enrichment.
   - **Deduplication**: group lessons by `videoUrl`, pick primary lesson (first or longest notes) for `title/notes/duration` source; `video.url` is original URL, not embed.
   - **Write path**: `createClient({projectId,dataset,apiVersion,token,useCdn:false})` reading `SANITY_STUDIO_PROJECT_ID||NEXT_PUBLIC_SANITY_PROJECT_ID`, dataset similarly, token `SANITY_API_WRITE_TOKEN||SANITY_AUTH_TOKEN||SANITY_API_READ_TOKEN`. `createOrReplace(doc)` per video with mutation batch or sequential with delay to avoid rate limits. `doc` includes `_type:"video"`, `videoId`, `url`, `title`, `chapters`, `chunks`. Log per-doc chapter/chunk counts, provider, source (real vs synthetic), dry-run mode when `process.argv.includes("--dry-run")`.
   - **CLI flags**: `--dry-run` (no writes, log what would be upserted), `--limit N`, `--url <url>` filter, `--force` (recreate even if exists). All optional.
   - **Error handling**: validate env, exit 1 with actionable message if missing; catch per-video errors, continue; final summary `Created/updated N, skipped M, failed K`.
   - **Never request-path**: `package.json` script `ingest:videos` runs `node studio/scripts/ingest-videos.mjs`; no import from `app/` or `lib/` at runtime, no Next.js bundling.
3. **Add `studio/scripts/lib/video-helpers.mjs`** (optional small module) exporting `sanitizeId`, `parseProvider`, `splitIntoChunks`, `buildChapters`, `ptToPlain`, `fetchYouTubeTranscript` to keep main script readable and testable; or keep inline if single-file preferred (choose inline to avoid extra file churn, but extract helpers as pure functions inside script).
4. **Documentation**: add header comment with usage: `SANITY_API_WRITE_TOKEN=... SANITY_STUDIO_PROJECT_ID=... SANITY_STUDIO_DATASET=... node studio/scripts/ingest-videos.mjs [--dry-run] [--limit 5]` and note that YouTube timedtext may be blocked without cookies — fallback is expected. Update `README.md` or `studio/README` ingestion section if present? Keep minimal — script header is sufficient per AGENTS.md “Keep it small.”
5. **Env**: document write token needs `create+update` on `video` type; add to `.env.example` entry `SANITY_API_WRITE_TOKEN=` (server-only) commented, don’t overwrite existing `SANITY_API_READ_TOKEN` line. Keep `NEXT_PUBLIC_SANITY_*` unchanged.
6. **Verification**: Studio Vision `count(*[_type=="video"])` and `*[_type=="video"][0]{videoId,url,title,chapters,chunks[0...2]}` should show per-video docs; search still passes fallback check when 0 but now real.

## Files to touch
| File | Action |
|---|---|
| `studio/scripts/ingest-videos.mjs` | Rewrite — hardened pipeline per above (provider detection, real timedtext attempt + synthetic fallback, sanitized id, 24-word chunks up to 40, videos.json enrichment, CLI flags, robust logging, idempotency). |
| `studio/package.json` | Edit — add script `"ingest:videos": "node ./scripts/ingest-videos.mjs"` (also root `package.json` alias if desired). |
| `.env.example` | Edit — add `# Sanity write token for ingestion (server only, create+update on video)` `SANITY_API_WRITE_TOKEN=` and keep read token. |
| `prompts/vertex-video-ingestion.md` | This file. |

Optionally (not required, do if clean): `studio/scripts/lib/...` helper module — skip to keep change minimal.

## Requirements
- One `video` doc per unique `videoUrl`; `_id` = `video.<sanitized id>`; `videoId` is sanitized, `url` is original videoUrl.
- `chapters` is `{startSeconds number, label string}[]` table of contents; `chunks` is `{startSeconds number, text string}[]` short pieces, never whole transcript in one field.
- Timestamped correctly: chapters spaced over `durationSeconds`, chunks spaced or from cue `start`; both `startSeconds >=0` integers/floors, labels/text non-empty, `_key` stable.
- Offline only: script uses `@sanity/client` with write token, never imported by Next.js, never runs in request handler.
- Idempotent: re-running produces same `_id`s, `createOrReplace` updates, no duplicates, skips lessons with falsy `videoUrl`.
- Supports YouTube (timedtext attempt + fallback), Vimeo/Bunny via synthetic (documented), playback deep-link already via `lib/video.ts:62` (`start`, `#t=`, `start`).
- Caps: chunks not unbounded; capped; never return whole array — search only returns 2 per video (already in `lib/sanity/search.ts:469`).
- Handles private dataset: token server-only, no `NEXT_PUBLIC_` write token, error message directs to sanity.io/manage.

## Security considerations
- Write token `SANITY_API_WRITE_TOKEN`/`SANITY_AUTH_TOKEN` is server-only, never `NEXT_PUBLIC_`, never committed, never logged, only read in Node script via `process.env`.
- Fetch of YouTube timedtext is server-side in offline script, not browser, no credential leakage.
- `sanitizeId` prevents illegal `_id` injection (only `[a-zA-Z0-9._-]`).
- Validation: require `projectId/dataset/token`, else exit 1; sanitize `url` via `new URL()` before id extraction.
- No mutation of lesson/course docs, only `video` type.

## Acceptance criteria
- [ ] `node studio/scripts/ingest-videos.mjs --dry-run` runs, groups `Found N lessons / Unique videoUrls: M`, logs each `would upsert video.<id> (provider Y, X chapters, Y chunks, source real|synthetic)` without writing, exits 0.
- [ ] With valid `SANITY_API_WRITE_TOKEN`, `SANITY_STUDIO_PROJECT_ID`, `SANITY_STUDIO_DATASET`, `node studio/scripts/ingest-videos.mjs` upserts `M` video docs; re-running is idempotent (same counts, no duplicates).
- [ ] Vision: `count(*[_type=="video"]) == M` (≈ unique videoUrls, ~100 for seed), `*[_type=="video"][0]{_id,videoId,url,title,chapters,chunks}` shows expected shape, `_id` matches `video.<sanitized>`, `chapters[].startSeconds` sorted asc, `chunks[].text` length 60-200 chars, no doc has whole transcript single field.
- [ ] Search behavior: before ingestion search synthesizes video hits (already verified); after ingestion `performSearch("data fetching")` still returns grounded video+lesson results, but `videoDocs` path now populates from real docs (chapters matched first).
- [ ] `npm run typecheck` and `npm run lint` pass; no new client bundle imports.
- [ ] `SANITY_API_WRITE_TOKEN` not in `.env.example` committed history or build output, only placeholder.

## Checks to run
1. `npm run typecheck` (root) + `npm --prefix studio run typegen` if possible (verify `sanity.types.ts` unchanged).
2. `npm run lint`
3. Script checks: `node studio/scripts/ingest-videos.mjs --dry-run --limit 3` and `node studio/scripts/ingest-videos.mjs --dry-run` (full) — log shape.
4. Live (if token present): `SANITY_API_WRITE_TOKEN=... node studio/scripts/ingest-videos.mjs` then Vision `count(*[_type=="video"])` and sample doc.
5. Optional: `npm run build` ensures no regression.

## Manual test steps
1. `node -e "console.log(process.env.SANITY_STUDIO_PROJECT_ID)"` confirm env.
2. `node studio/scripts/ingest-videos.mjs --dry-run 2>&1 | head -n 40` — see grouped counts, sanitized IDs, chapter/chunk counts, source.
3. `SANITY_API_WRITE_TOKEN=<write> SANITY_STUDIO_PROJECT_ID=d6vra092 SANITY_STUDIO_DATASET=production node studio/scripts/ingest-videos.mjs --limit 2` — verify 2 docs written.
4. In Vision: `count(*[_type=="video"])` and `*[_type=="video"][0]{_id,videoId,url,title,chapters,chunks[0...2]}`.
5. Remove limit, run full: `node studio/scripts/ingest-videos.mjs` — final `Done: N video docs`.
6. `npm run typecheck; npm run lint` — both pass.


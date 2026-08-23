# Seed Sanity from the provided files

## Goal

Load the Vertex content into the existing Sanity project (`d6vra092`, dataset `production`) using the two files the user provided, without generating any new content and without modifying those files. Verify the resulting document counts afterwards.

## Skills read

- `.agents/skills/sanity-migration/SKILL.md` and its `references/general.md`: confirms NDJSON + `sanity datasets import` is the right bulk-load path and that `_sanityAsset: image@https://...` directives are downloaded and uploaded as real assets during import.

## Code/config inspected

- `studio/sanity.config.ts`, `studio/env.ts`, `studio/.env.local`: project `d6vra092`, dataset `production`.
- `studio/schemaTypes/`: document types are exactly `category`, `instructor`, `course`, `lesson` — all four appear in `seed.ndjson`; field names line up (title/slug/description, photo/expertise/bio, videoUrl/thumbnail/duration/freePreview/studentCount/notes/keyPoints/proTip/resources, modules/learningOutcomes/etc.). There is **no** `video` document type in the schema yet.
- CLI state: `@sanity/cli 6.7.2` via `studio/node_modules`; auth already works on this machine (`sanity documents query` succeeded).
- Dataset is empty of content today: 0 categories, 0 instructors, 0 lessons, 0 courses, 0 assets (only 12 built-in `system.*` docs). Clean import, no collision flags needed.
- Provided files (read-only):
  - `C:\Users\acer\Downloads\Compressed\21 — Sanity LMS Vertex-20260822T033914Z-1-001\26-08-21 — Sanity LMS Vertex\seed.ndjson`
  - same folder `videos.json`
- Expected totals inside `seed.ndjson`: 6 categories, 5 instructors, 120 lessons, 10 courses = **141 documents**, plus ~135 external images referenced via `_sanityAsset` (randomuser.me portraits, i.ytimg.com thumbnails, picsum.photos covers).
- `videos.json` is a JSON object (not NDJSON) keyed by lesson slug with `{id,title,channel,duration,query}` metadata. It cannot go through `sanity datasets import`, and there is no `video` document type to receive it yet. Per AGENTS.md §8–9, video documents are produced later by the offline ingestion pipeline; this file is its input.

## Decisions and assumptions

1. Import only `seed.ndjson` via the Sanity CLI (`sanity datasets import`) into `production`. Default mode (create-or-fail on collisions) is safe because the dataset is empty.
2. `videos.json` is kept untouched as input for the future video-ingestion task; nothing is generated from it now.
3. Both provided files are copied byte-for-byte into the repo at `studio/data/` (new folder) so they survive outside Downloads and can be reused verbatim by later tasks. Copies are not modified and nothing is committed unless asked.
4. No schema, config, or app code changes — this is an operations-only task.

## Files touched

- New: `studio/data/seed.ndjson`, `studio/data/videos.json` (verbatim copies of the provided files).
- Sanity project `d6vra092` dataset `production`: new documents + uploaded image assets.

## Steps

1. Copy the two files unmodified into `studio/data/`.
2. From `studio/`: `npx.cmd sanity datasets import "<path>\seed.ndjson" production` (path quoted because of spaces/em dashes). Allow several minutes for asset downloads/uploads; capture the CLI's own summary output.
3. Verify counts with `sanity documents query` grouped by `_type`; expect category 6, instructor 5, lesson 120, course 10, total content 141.
4. Spot-check integrity: one course resolves its instructor/category refs, one lesson resolves through a module reference; run `npx sanity documents validate` against the studio schema.

## Security considerations

- No tokens introduced; CLI uses the locally authenticated session. No secrets added to env or repo. Dataset stays private; nothing client-facing changes.

## Acceptance criteria

- Import completes without errors and reports 141 documents imported.
- Post-import query shows 6 / 5 / 120 / 10 by type.
- `sanity documents validate` reports no validation errors for the imported docs.
- The two source files in Downloads remain byte-identical (never written); repo copies identical to them.

## Checks

- Real CLI output for the import, the count query, and `documents validate` (run from `studio/`). No build/lint/typecheck needed since no code changes.

## Manual test steps

1. Open the deployed/local Studio for project `d6vra092` → courses, lessons, instructors, categories are listed with cover images and photos rendering.
2. Open one course → 4 modules × 3 lessons resolve; open one lesson → video URL and notes render.

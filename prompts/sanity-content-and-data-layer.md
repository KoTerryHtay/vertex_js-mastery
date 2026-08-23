# Prompt: Sanity content model, standalone Studio, and server-side data layer

## Goal

Restructure Sanity into a standalone `studio/` workspace and implement Vertex's
content model — course (with embedded modules), lesson, instructor, category —
plus the server-only read client and typed data layer the web app will use.
Deploy the Studio so it is ready for authoring. No pages consume the data layer
yet; pages come later.

## Skills read

- `sanity-best-practices` (`references/schema.md`, `references/project-structure.md`,
  `references/typegen.md`, `references/groq.md`) — drives schema shape, monorepo
  layout, TypeGen config, query conventions.
- `content-modeling-best-practices` — reference vs embedding decisions.

## Code inspected

- Single Next.js **16.3.2** App Router app at repo root (npm), Clerk wired via
  `proxy.ts`, sign-in/up routes present.
- Embedded Studio from the next-sanity template: `app/studio/[[...tool]]/page.tsx`
  mounts `NextStudio`; root `sanity.config.ts` (basePath `/studio`) and
  `sanity.cli.ts` (reads `NEXT_PUBLIC_SANITY_*`); `sanity/` folder has `env.ts`
  (apiVersion `2026-08-22`, asserts dataset/projectId), `structure.ts` (default
  list), `lib/client.ts` (useCdn true, no token), `lib/image.ts` (urlFor),
  unused `lib/live.ts`, empty `schemaTypes/index.ts`.
- Grep verified: nothing in `app/`, `components/`, or `lib/` imports
  `sanity/lib/*` or renders `<SanityLive />`; only the embedded studio page uses
  root `sanity.config`. Moving/deleting these files breaks nothing.
- `.env.local`: `NEXT_PUBLIC_SANITY_PROJECT_ID` + `NEXT_PUBLIC_SANITY_DATASET`
  are set; no Sanity API token yet.
- Root deps: `sanity ^5.31.2`, `@sanity/vision ^5.31.2`, `next-sanity ^13.3.3`,
  `@sanity/image-url ^2.1.1`; `@sanity/icons@3.8.0` present transitively and its
  package exports map exposes a root entry (plain named imports work).
- Designs (`design/*.png`) confirm needed shapes: course meta row shows level,
  derived duration ("18h 24m"), module count, students; "What you'll learn"
  cards have icon + title + description; module rows are numbered by order with
  derived durations; lesson page has key points ("In this lesson you will"),
  resources list with typed icons; search result cards carry course name + icon
  and labels like "Lesson 5.1".

## Decisions and assumptions

1. **Layout B (user-selected)**: new standalone `studio/` workspace with its own
   `package.json` / deps; the Next.js app stays at the repo root as the web
   workspace. No npm workspaces tooling.
2. **Embedded Studio removed**: delete `app/studio/`, move `sanity.config.ts`,
   `sanity.cli.ts`, `env.ts`, `structure.ts`, `schemaTypes/` into `studio/`.
   Root `package.json` keeps `next-sanity` + `@sanity/image-url`;
   `sanity`, `@sanity/vision`, `styled-components` move to `studio/package.json`.
3. **Studio env**: standalone Studio reads `SANITY_STUDIO_*` vars loaded by the
   Sanity CLI from `studio/.env.local` (git-ignored). Copy the existing
   projectId/dataset values there. Web keeps `NEXT_PUBLIC_SANITY_*` in root
   `.env.local`.
4. **TypeGen**: enabled in `studio/sanity.cli.ts`, scanning web code
   (`../app/**`, `../components/**`, `../lib/**`) and generating
   `../sanity.types.ts`. Generated file is committed.
5. **Schema exactly per AGENTS.md §8**, names: documents `course`, `lesson`,
   `instructor`, `category`; embedded object `module`; supporting objects
   `learningOutcome`, `lessonResource`.
   - course: title*, slug*, summary*, coverImage* (hotspot on), optional icon
     image (small mark used by home/search cards later), level* (radio list:
     beginner | intermediate | advanced), price (number ≥ 0), popular (boolean,
     default false), studentCount (number ≥ 0), learningOutcomes[] {iconKey?
     string from fixed list, title*, description} min 1, instructor →ref*,
     category →ref*, modules[] ordered.
   - module: title*, summary text, lessons[] = ordered refs to lesson.
   - lesson: title*, slug*, videoUrl* (embed URL), thumbnail image optional,
     durationSeconds* number ≥ 1, freePreview boolean default false,
     studentCount number ≥ 0, notes = Portable Text array, keyPoints[] strings
     (max ~8), proTip text optional, resources[] {type* radio: article|code|
     download|link, title*, description text, url*}.
   - instructor: name*, slug*, photo image, expertise[] strings, bio text.
   - category: title*, slug*, description text.
6. Nothing presentation-derived is stored. Module numbers ("Module 5"),
   lesson labels ("Lesson 5.1"), course duration totals, and lesson counts are
   computed in the data layer from array order + durationSeconds.
7. Outcome icons are an `iconKey` string chosen from a fixed list (the web app
   maps keys to lucide icons later) — avoids per-outcome asset uploads and
   matches the line-icon style in the designs.
8. **Read client**: new server-only client (`lib/sanity/client.ts`) marked with
   `server-only`, using `SANITY_API_READ_TOKEN` (required), `useCdn: false`,
   `perspective: 'published'`. Unused `sanity/lib/live.ts` is dropped.
9. Data layer lives in `lib/sanity/`: `queries.ts` holds named `defineQuery`
   constants; `data.ts` exports typed async helpers — `getAllCourses()`,
   `getCourseBySlug()`, `getLessonBySlug()` (incl. reverse-resolved course +
   module context), `getInstructorBySlug()`, `getCategories()` — plus
   presentation helpers `formatDuration(seconds)` → "18h 24m" and label
   derivation. Existing `sanity/lib/image.ts` urlFor moves to
   `lib/sanity/image.ts`.

## Files expected to change

| File | Change |
| --- | --- |
| `studio/` | New workspace: package.json, sanity.config.ts, sanity.cli.ts, env.ts, structure.ts, schemaTypes/{index,documents/course,documents/lesson,documents/instructor,documents/category,objects/module,objects/learning-outcome,objects/lesson-resource}.ts |
| `studio/.env.local` | New (git-ignored): SANITY_STUDIO_* values copied from existing env |
| `app/studio/**` | Deleted (embedded route) |
| `sanity.config.ts`, `sanity.cli.ts`, `sanity/` | Deleted from root (moved into studio/) |
| `package.json` | Drop sanity/@sanity/vision/styled-components; keep next-sanity, @sanity/image-url; add `typecheck` script |
| `lib/sanity/client.ts` | New: server-only read client with token |
| `lib/sanity/queries.ts` | New: named GROQ queries (defineQuery) |
| `lib/sanity/data.ts` | New: typed fetch functions + derived-label/duration helpers |
| `lib/sanity/image.ts` | New location of urlFor helper |
| `sanity.types.ts` | Generated by TypeGen (committed) |
| `.env.example` | Add SANITY_API_READ_TOKEN (web, server-only) + SANITY_STUDIO_* section |

## Requirements

1. Create the standalone Studio workspace exactly as laid out above; it builds
   and runs with its own deps (`npm install && npm run dev` inside `studio/`).
2. Implement all five schema types with `defineType` / `defineField` /
   `defineArrayMember`, icons from `@sanity/icons` (root imports), required
   validations per the field lists, slug source title.
3. Custom desk structure groups: Courses, Lessons, Instructors, Categories
   (ordered); no other types exposed.
4. Configure TypeGen and run extraction + generation so `sanity.types.ts`
   exists at repo root and type-checks against the data layer.
5. Data layer functions fetch with projections only (no full-document fetches),
   expand references (instructor, category, lessons), reverse-resolve a
   lesson's parent course/modules, and return plain typed objects ready for UI
   consumption.
6. Deploy the Studio application (`sanity deploy`) so the dataset is servable
   by the Context MCP later, and deploy the schema.
7. Do not create any page/route that renders content yet; do not model video,
   agent-context, or progress documents (later tasks).

## Security considerations

- `SANITY_API_READ_TOKEN` is server-only: read in `lib/sanity/client.ts` behind
  `import 'server-only'`; never referenced in client components; not prefixed
  NEXT_PUBLIC_.
- Studio env values (projectId/dataset) are non-secret but stay in git-ignored
  `studio/.env.local`; `.env.example` carries placeholders only.
- Dataset remains private; all web reads go through the server-only client.

## Acceptance criteria

- [ ] `npm run dev` in `studio/` serves the Studio at localhost:3333 with the
      four document types in grouped structure; embedded `/studio` route is gone.
- [ ] Authoring works end to end: create category, instructor, lessons, then a
      course with modules referencing those lessons; publish.
- [ ] `npx sanity schemas extract --force && npx sanity typegen generate` (from
      studio/) produces `sanity.types.ts` at repo root without errors.
- [ ] Web type check + lint pass; production build passes (routes/config
      changed).
- [ ] Studio deployed (hostname reported); schema deployed.
- [ ] A quick node script or Vision check confirms `data.ts` functions return
      published content through the tokened client.

## Checks to run

From repo root (web):
1. `npm run lint`
2. `npx tsc --noEmit`
3. `npm run build`

From `studio/`:
4. `npm install`
5. `npx sanity schemas extract --force && npx sanity typegen generate`
6. `npx sanity deploy` and schema deploy (pause for any browser auth)
7. `npm run dev` for manual authoring verification

## Manual test steps

1. Open the deployed Studio URL — confirm grouped structure (Courses, Lessons,
   Instructors, Categories) and no leftover default items.
2. Create one category, one instructor (photo + expertise + bio), three lessons
   (videoUrl, durationSeconds, key points, resources), then one course with two
   modules referencing them; set level/price/popular/outcomes; publish.
3. Edit a module — reorder lessons, add/remove references — verify ordering
   persists and numbers will derive from order (inspect via Vision:
   `*[_type=="course"][0]{modules}`).
4. Run `npx tsc --noEmit` at root — confirms generated types align with
   `lib/sanity/data.ts` return shapes.
5. Temporarily log one `getCourseBySlug('<your-slug>')` result via a scratch
   script run with `node --experimental-strip-types` or Vision equivalent —
   confirm expanded instructor/category/lessons and derived labels resolve;
   remove the scratch afterwards.

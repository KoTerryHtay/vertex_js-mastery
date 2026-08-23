# Implementation Prompt — Vertex Course Detail Page

## Goal

Implement the course detail page at `app/courses/[slug]/page.tsx` exactly as shown in `design/vertex-course.png`, wired to seeded Sanity content via the existing server-only data layer (`getCourseBySlug`). The page reproduces the reference layout top-to-bottom: header + breadcrumb, hero with cover + metadata + CTAs, "What you'll learn" outcome grid, "Course Content" accordion of modules/lessons, and the bottom progress dock.

## Skills read

- AGENTS.md — workflow (prompt-before-code, approval gate), structure (two workspaces, server-only Sanity client, read-only pages), data shape §8, UI responsiveness rule, progress presentational-only note.
- sanity-best-practices (`references/groq.md`, `references/project-structure.md`) — GROQ projections, `defineQuery`, server-only fetch helper conventions already in use.
- `node_modules/next/dist/docs/` (App Router) — dynamic route `app/courses/[slug]/page.tsx`, `generateStaticParams`/`generateMetadata`, `notFound()`, server vs client boundary, `next/font` (Playfair Display for display titles, Inter for sans).
- Existing prompts: `sanity-content-and-data-layer.md`, `sanity-seed-import.md`, `home-page.md`, `design-system.md` — schema names, derived labels/durations, token set, component reuse pattern.

## Code inspected

- `lib/sanity/queries.ts:29` — `COURSE_BY_SLUG_QUERY` already projects `{learningOutcomes[]{_key,iconKey,title,description}, instructor->{...}, category->{...}, modules[]{_key,title,summary, lessons[]->{_id,title,slug.current,videoUrl,thumbnail,durationSeconds,freePreview,studentCount}}}`. No extra query needed.
- `lib/sanity/data.ts` — helpers `formatDuration(seconds)`, `formatStudentCount(n)`, `OUTCOME_ICONS` map (keys match `studio/schemaTypes/objects/learning-outcome.ts`), `moduleNumber()`/`lessonLabel()`, types `CourseDetail`, `getCourseBySlug(slug)`, `getAllCourses()` for static params. `client.ts:14` is `server-only` with `SANITY_API_READ_TOKEN`.
- `sanity.types.ts:394` — `COURSE_BY_SLUG_QUERY_RESULT` nullable, confirms shape above.
- `studio/data/seed.ndjson` — 10 courses seeded; example `course.nextjs-app-router-in-depth` has 4 modules × 3 lessons, `popular:true`, `studentCount:18240`, `level:intermediate`, `price:89`, 4 learning outcomes with icons `layers/workflow/gauge/rocket`. Cover images are `_sanityAsset` urls (picsum + yt thumbs). Production seed title is `Next.js App Router in Depth` (reference image shows `Next.js for Production` — treat image as layout source, copy as seeded value; header text, counts, descriptions all derive from fetched doc, not hardcoded).
- `app/layout.tsx` — root `ClerkProvider` + `Inter`/`Playfair_Display` variables (`--font-inter`, `--font-playfair-display`), light-only background.
- `app/globals.css` — tokens: `primary-100..600`, `neutral-*`, `canvas`/`canvas-line`, lesson badge, `text-display-1/2`, `text-body*`, radius `xs..xl`, shadows; utility `bg-canvas-stripes` already present.
- `components/site-header.tsx:22` — `SiteHeader({actions})` with `usePathname` active state; home shows passing `<Bell/>` + `<AuthControls/>` as actions. Course page reuses with same header.
- `components/ui/badge.tsx:6` — `variant: "popular"` is `border-dashed border-primary-300 bg-white text-primary-500` — matches "POPULAR" pill.
- `components/ui/button.tsx:7` — variants `primary` (orange fill) and `secondary`/`tertiary` (outline); both used for "Continue Learning" and "Bookmark".
- `components/ui/card.tsx:4` — base `rounded-lg border-neutral-100 shadow-xs` used for outcome cards and module list container.
- `components/ui/navigation.tsx:9` — `Breadcrumbs({items})` already handles `All Courses > {course title}` with chevron.
- `components/ui/progress-bar.tsx:3` — `ProgressBar({value,label})` renders thin bar + label; used in bottom dock.
- `components/auth-controls.tsx` — signed-out/in switch, not needed to change.
- `lib/sanity/image.ts:7` — `urlFor(source).width().height().url()` for cover rendering.
- `.env.local` — `NEXT_PUBLIC_SANITY_PROJECT_ID=d6vra092`, dataset `production`, `SANITY_API_READ_TOKEN` present (server-only).
- No `app/courses` route exists yet (`app/**/page.tsx` glob shows only `/`, `/design-system`, `/sign-in|up`). Design-system page confirms visual canon; no new tokens needed.

## Decisions & assumptions

1. **Route**: `app/courses/[slug]/page.tsx` (server component) + `app/courses/page.tsx` redirect or catalog placeholder is out of scope — only detail page is built per this task. `generateStaticParams()` calls `getAllCourses()` to pre-render known slugs; `generateMetadata()` returns course `title` + `summary`; `dynamicParams=true` fallback fetches unknown slugs at request time then `notFound()`.
2. **Data fetch**: single `getCourseBySlug(params.slug)` call server-side. Null → `notFound()` (`app/courses/[slug]/not-found.tsx` minimal). Derive `moduleCount = modules.length`, `lessonCount = sum(lessons.length)`, `durationSeconds = sum(lessons.durationSeconds)`, then `formatDuration(durationSeconds)` and `formatStudentCount(studentCount)`. Level label is `level[0].toUpperCase()+slice(1)` (e.g. "Intermediate").
3. **Cover**: `coverImage` rendered via `urlFor(coverImage).width(640).height(640).fit("crop").url()` inside a `rounded-xl overflow-hidden bg-neutral-900` square (≈ 320px desktop, responsive square via `aspect-square`). `alt` from `coverImage.alt` else course title. No hardcoded N glyph — image is the source of truth; empty state shows neutral placeholder with `layers` icon.
4. **Hero structure** (matches Figma):
   - Breadcrumb: `[{label:"All Courses", href:"/courses"}, {label:course.title}]` using `Breadcrumbs`.
   - Left: cover square. Right: `Badge variant="popular"` only if `popular`, then `h1 font-display text-display-1` (Playfair) for title, `p text-body-lg text-neutral-500` for summary, meta row with 4 items: `[BarChart3] Intermediate | [Clock] 18h 24m | [FileText] 12 modules | [Users] 2.1k students` (lucide icons `BarChart3`, `Clock`, `File`, `Users` at `size-4`/`strokeWidth 1.75`, `text-caption text-neutral-500`).
   - CTAs: primary `Button href="#course-content"` or first-lesson href `"/courses/{slug}/{firstLessonSlug}"` if lessons exist, label "Continue Learning" + `ArrowRight`; secondary outline `Button variant="secondary"` with `Bookmark` icon label "Bookmark" (presentational, no write).
5. **Outcomes grid**: section `What you'll learn` inside a card `rounded-lg border-neutral-100 p-6`. Grid `grid-cols-1 md:grid-cols-2 gap-4`. Each outcome is `Card`/`div` with `rounded-md border-neutral-100 p-5 flex gap-4`: left icon `OUTCOME_ICONS[iconKey] ?? Layers` in `text-primary-500 size-6`, right `h3 text-body-sm font-semibold` + `p text-body-sm text-neutral-500`. Uses real `learningOutcomes[]` (seed gives 4; handle 1..6 gracefully).
6. **Course Content**: header `h2 font-display text-heading-1` + right-aligned `span text-caption text-neutral-500` `"12 modules • 18h 24m"` (derived counts). Container `Card` with `divide-y divide-neutral-100`. Each module row: `button` full-width for accordion, left circled number `size-9 rounded-full border border-neutral-200 grid place-items-center text-body-sm font-medium` (1-indexed), center `title` + `summary` (description `text-body-sm text-neutral-500`), right `duration` (`formatDuration(sum(moduleLessons duration))`) + `ChevronDown` (rotate when open). Expanded panel lists lessons: each lesson row shows `Lesson {M}.{L}` label? Reference shows module title as row title + summary — keep module-level row; on expand show lesson list with `lesson.title`, `duration m/h`, link to lesson page `/courses/{courseSlug}/{lesson.slug}` (if lesson route not yet present, link still renders; future task makes it navigable). Collapsed by default; expanded state client-side.
7. **Show all modules**: reference shows "Show all 12 modules" centered pill below list. Because seed courses have 4 modules, the threshold is `>6` collapsed initially (first 6 visible) + toggle; if `modules.length <=6` the button is hidden. Label interpolates real `moduleCount`. This preserves design intent while handling the seeded 4-module courses correctly (no button shown).
8. **Bottom progress dock**: presentational card `rounded-lg border-neutral-100 bg-white shadow-sm p-4 flex items-center justify-between gap-4` sticky at page bottom (not viewport-fixed). Left: `"Your Progress"` caption + `"35% complete"` (static placeholder per design — no progress backend yet, AGENTS §7 says My Learning reads existing progress; mock value keeps visuals exact). Center: `ProgressBar value={35}`. Right: duplicate "Continue Learning" primary button to same first-lesson href. Mobile stacks vertically.
9. **Server/client split**: page server component + two small islands: `components/course/module-accordion.tsx` (`"use client"`, handles expand/collapse and Show-all) and optionally `components/course/bookmark-button.tsx` if interaction needed — otherwise inline. No Sanity token touches client; `urlFor` is called server-side to produce a plain URL string passed as prop.
10. **Styling fidelity**: reuse tokens only — `bg-canvas`, `bg-canvas-stripes` for page backdrop, `primary-500` for CTAs, `neutral-*` for text/borders, `font-display` for course title / section titles, `rounded-sm/md/lg/xl` as in design. No ad-hoc hex.
11. **Responsive**: desktop `lg:grid-cols-[360px_1fr]` for hero (image left, text right). Mobile stacks image above text; meta row wraps; outcomes grid 1-col; module rows compress (number + title full-width, duration + chevron right). Dock collapses to column.

## Files to touch

| File | Action |
|---|---|
| `app/courses/[slug]/page.tsx` | New — server page: fetch course, derive counts/durations, compose breadcrumb + hero + outcomes + content list + progress dock. Exports `generateStaticParams` + `generateMetadata`. |
| `app/courses/[slug]/not-found.tsx` | New — minimal 404 for unknown slug ("Course not found" + link to `/courses`). |
| `components/course/module-accordion.tsx` | New `"use client"` — module list with expand/collapse per module + Show-all threshold (6). Uses `ChevronDown`, lesson links, `formatDuration`. |
| `app/courses/[slug]/loading.tsx` | New (optional) — skeleton matching hero + grid shape for PPR/streaming. |
| `components/ui/button.tsx` / `components/ui/badge.tsx` / `lib/sanity/*` | No edits — reused as-is. |
| `next.config.ts` | If needed, add `images.remotePatterns` for `picsum.photos`, `i.ytimg.com`, `cdn.sanity.io` so `next/image` or raw `<img>` can load; else use plain `<img>` with `urlFor` to avoid config churn. Prefer plain `<img>` to keep diff small. |

## Requirements

- Reproduce `design/vertex-course.png` on desktop exactly: cream striped canvas, thin header, breadcrumb spacing, cover square radius 16px, POPULAR pill dashed border on light, Playfair course title ~40px bold, subtitle gray, meta row icon size + gap, primary Continue CTA with right arrow + outline Bookmark, "What you'll learn" bordered card with 4 outcome tiles (orange outline icons), Course Content header with count • duration, numbered module rows with chevrons, Show-all pill, bottom progress dock.
- All text/counts/durations derive from Sanity doc, not hardcoded (except 35% placeholder explicitly marked presentational). Also supports the seeded 10 courses generically.
- Accessible: single `h1` (course title), section `h2`s for "What you'll learn" / "Course Content", `aria-expanded` on module toggles, `aria-label` on icon-only controls, `alt` on cover.
- Responsive to 375px: no overflow, hero stacks, icons scale, module summary truncates sensibly.
- No client-side Sanity calls, no token leakage, no new env vars, no chat/search/markdown surfaces.

## Security considerations

- Read token stays server-only via `lib/sanity/client.ts` (`import "server-only"`). Page never imports token or creates a client in a client component; `module-accordion` receives plain strings/numbers only.
- Dataset is private; fetches run with `perspective:"published"`, `useCdn:false`. No write path introduced.
- Cover URL via `urlFor` uses public projectId/dataset; no secrets in URL.

## Acceptance criteria

- [ ] `GET /courses/nextjs-app-router-in-depth` renders real seeded fields: title/summary/level/duration/module+lesson counts/studentCount/popular + 4 outcomes + 4 modules × 3 lessons with correct durations.
- [ ] Unknown slug `/courses/does-not-exist` shows not-found, not 500.
- [ ] Desktop side-by-side with PNG matches spacing/typography/color; no layout shift when cover loads.
- [ ] Module rows toggle; Show-all appears only when `modules.length>6` and reveals remainder.
- [ ] `npx tsc --noEmit` passes, `npm run lint` passes, `npm run build` succeeds.
- [ ] Mobile 375px: no horizontal scroll, dock stacks, touch targets ≥44px.

## Checks to run (from repo root)

1. `npx tsc --noEmit`
2. `npm run lint`
3. `npm run build`
4. `npm run dev` → open `/courses/nextjs-app-router-in-depth` and cross-check against PNG; also test `/courses/react-performance-engineering` for a second course.

## Manual test steps

1. `npm run dev`, open `http://localhost:3000/courses/nextjs-app-router-in-depth` with PNG side-by-side.
2. Verify header + breadcrumb `All Courses › Next.js App Router in Depth`; click All Courses → `/courses`.
3. Compare hero: cover square, Popular pill (visible for this course), title in serif, summary, meta row values (Intermediate, derived `~` duration, `4 modules`, `18k`→`18.2k` students), CTA pair alignment.
4. Check "What you'll learn": 4 tiles with correct icons/titles/descriptions in 2×2 grid (stacks to 1-col on mobile).
5. Check "Course Content": header shows `4 modules • {duration}`; each module row shows number circle, title, summary, per-module duration, chevron. Click a row → expands lesson list (`Lesson 1.1`, `Lesson 1.2` … per data layer's derived labels) with durations and links.
6. Resize to 4-module seeded course: confirm Show-all button is hidden; temporarily test with a course that has >6 modules (if needed, mock) and confirm Show-all reveals remainder.
7. Confirm bottom dock: "Your Progress / 35% complete", bar at 35%, Continue CTA aligns right (stacks on mobile).
8. Open `/courses/does-not-exist` → 404 state.
9. Run typecheck/lint/build; keep `design/vertex-course.png` as visual oracle.

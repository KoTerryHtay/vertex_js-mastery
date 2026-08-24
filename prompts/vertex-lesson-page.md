# Implementation Prompt — Vertex Lesson Page

## Goal
Implement the lesson page from `design/vertex-lesson.png` at route `app/courses/[slug]/[lessonSlug]/page.tsx`, wired to seeded Sanity content via the existing server-only data layer (`getLessonBySlug`). Video plays on the page via provider embed (YouTube/Vimeo/Bunny) with start-seconds deep link (`?t=` / `?start=`) for search result cards.

## Skills read
- AGENTS.md — workflow (prompt-before-code), structure (two workspaces, server-only Sanity client, read-only pages), data shape §8, video intelligence §7/§9, search linking §7, progress presentational-only note, UI responsiveness rule.
- `lib/sanity/queries.ts:61` `LESSON_BY_SLUG_QUERY` and `76` `COURSE_SKELETON_FOR_LESSON_QUERY` — existing projections.
- `lib/sanity/data.ts:162` `getLessonBySlug(lessonSlug)` — fetches lesson + reverse course skeleton, derives placement (moduleNumber, lessonLabel, previous/next).
- `sanity.types.ts:484` `LESSON_BY_SLUG_QUERY_RESULT` nullable — confirms fields: title, slug, videoUrl, thumbnail, durationSeconds, freePreview, studentCount, notes (Portable Text), keyPoints, proTip, resources[type,title,description,url].
- `app/courses/[slug]/page.tsx:135` and `components/course/module-accordion.tsx:135` — existing course page links to `/courses/{slug}/{lesson.slug}`; lesson page must honor those slugs.
- `components/site-header.tsx:22` SiteHeader, `components/ui/badge.tsx:6` Badge variants, `components/ui/button.tsx:7` Button variants, `app/globals.css` tokens (primary-500,#f97316 etc, font-display Playfair, bg-canvas-stripes).
- `studio/schemaTypes/documents/lesson.ts` — confirms field shapes.
- `studio/data/seed.ndjson` — 10 courses, lessons have `videoUrl: https://www.youtube.com/watch?v=...`, thumbnails from yt, durations 187-1914s.
- `studio/data/videos.json` — mapping lessonSlug -> yt id (same ids as videoUrl).
- `next.config.ts` — no image remotePatterns; lesson page will use iframe embed, not next/image for video.

## Code inspected
- `lib/sanity/client.ts:14` server-only with `SANITY_API_READ_TOKEN`.
- `lib/sanity/image.ts:7` urlFor builder — for thumbnails/posters if needed.
- `lib/sanity/data.ts:68` formatDuration, `77` formatStudentCount, `90` moduleNumber/lessonLabel.
- `app/courses/page.tsx` / `app/courses/[slug]/page.tsx` — catalog + course detail patterns: server component, generateStaticParams via getAllCourses, generateMetadata, notFound(), SiteHeader with Bell+AuthControls.
- `components/course/course-helpers.tsx:35` getCoverTile.
- No `app/courses/[slug]/[lessonSlug]` route exists yet.
- `next-env.d.ts` expects Next 16.3.2 App Router `params: Promise<>` pattern.

## Decisions & assumptions
1. **Route**: `app/courses/[slug]/[lessonSlug]/page.tsx` server component. Also `app/courses/[slug]/[lessonSlug]/not-found.tsx` minimal. `generateStaticParams` returns cartesian flattened lessons: for each course, for each lesson `slug`, emit `{slug: courseSlug, lessonSlug: lessonSlug}`. Enables pre-render for seeded lessons; unknown combos fallback to dynamic and then `notFound()`. Validate that `params.slug` matches the reverse course skeleton slug — if mismatch, still render lesson but breadcrumb links to the true course slug (defensive), or `notFound()` if lesson not in that course (strict). Choose strict check: if courseSkeleton.slug !== params.slug → notFound() to avoid duplicate URLs.
2. **Data fetch**: single `getLessonBySlug(params.lessonSlug)` server-side. If null → `notFound()`. If course null → still render but sidebar shows empty. Derive lessonDurationLabel via formatDuration(lesson.durationSeconds), studentLabel via formatStudentCount(lesson.studentCount), level from course.level (if any, else from seeded course level intermediate), lessonLabel via placement.lessonLabel (`Lesson 5.1`), moduleLabel via `Module {n} of {total}`.
3. **Video embed**: create `lib/video.ts` helper `parseVideoUrl(url)` → `{provider: "youtube"|"vimeo"|"bunny"|"unknown", id, embedUrl(startSeconds?)}`. For YouTube `watch?v=ID`, `youtu.be/ID`, `youtube.com/embed/ID` → `https://www.youtube.com/embed/ID?rel=0&modestbranding=1&start=${start}`. For Vimeo `vimeo.com/ID` → `https://player.vimeo.com/video/ID#t=${start}s`. For Bunny `iframe.mediadelivery.net/embed/...` handle passthrough with `?start`. Keep provider embed, not custom player (AGENTS §7). Accept query `?t=` or `?start=` from searchParams to seek. Video component is client island `components/lesson/video-player.tsx` taking `videoUrl`, `posterUrl`, `startSeconds` and rendering iframe with `allow: autoplay; fullscreen`.
4. **Sidebar**: left column lists modules from `course.modules`. Mirrors design: Module 5 of 12 badge, expandable accordion. For lesson page, expand current module (where lesson resides) by default, highlight current lesson with `Now playing` + play icon, show checkmarks for completed (presentational placeholder: first 4 modules' first lessons show ✓ per design — just render neutral circles + conditional check icon for index < placement.moduleIndex as "completed" placeholder). Compute per-module duration via sum lessons durationSeconds. Use same styling as module-accordion but adapted for sidebar: width ~ 280px desktop, border-right, collapses on mobile below main content (or drawer).
5. **Header breadcrumbs**: design shows `All Courses > Next.js for Production > Data Fetching & Caching > Data Fetching & Caching`. That's `All Courses → course.title → module title → lesson.title` (or placement.moduleTitle). Implement as `Breadcrumbs` with items: All Courses (/courses), course title (/courses/{slug}), module title (anchor to course page module), lesson title (current).
6. **Main content structure** (matches PNG top-to-bottom):
   - Pill `LESSON 5.1` via `<Badge variant="lesson" class="bg-orange-50 text-primary-600 border border-orange-100">` or lesson-100 tokens.
   - Title `h1 font-display text-display-2` (Playfair) lesson.title
   - Description: first block of `lesson.notes` plain text or summary; fallback to `In this lesson, you'll learn...` from first notes block.
   - Meta row: Clock 1h 28m (lesson.durationSeconds), BarChart3 Intermediate (course.level), Users 3,426 students (lesson.studentCount or course.studentCount)
   - Bookmark button (presentational, no write)
   - Video player: rounded-xl overflow-hidden border shadow, aspect-video (16:9), black bg with centered N placeholder when no video? Use iframe.
   - Tabs: `Lesson Content | Notes` — presentational tabs, Lesson Content active by default, Notes tab shows `notes` Portable Text via `@portabletext/react` or fallback plain text. Use client state for tab switch (`components/lesson/lesson-tabs.tsx`).
   - Overview paragraph: first block text from notes
   - "In this lesson you will:" checklist from `lesson.keyPoints` (max 8, each with check-circle icon)
   - Pro Tip card: `bg-primary-100/40 border-primary-200` with lightbulb icon and `lesson.proTip`
   - Resources grid: 3 cards `lesson.resources` each with icon by type (article/code/download/link), title, description, external link
7. **Bottom nav**: `Previous Lesson` / `Next Lesson` bar using `placement.previousLesson/nextLesson`. Each side shows label + title + duration. Disabled when null. Link to `/courses/{slug}/{prev.slug}` etc. Presentational progress 35% not needed here — lesson page design has no progress dock; keep clean.
8. **Responsive**: desktop two-column `grid lg:grid-cols-[300px_1fr]` with sidebar left border-y. Mobile: sidebar collapses into accordion above content or below header (stack: header, breadcrumbs, video, sidebar drawer collapsed). Keep no horizontal scroll at 375px.
9. **Server/client split**: page is server component fetching data and passing plain props. Islands: `LessonVideoPlayer` ("use client") for iframe + start param handling, `LessonTabs` ("use client") for tab switch, `LessonSidebar` ("use client") for module expand/collapse. No Sanity token in client.
10. **Styling**: reuse tokens: `bg-canvas`/`bg-canvas-stripes`, `primary-500` #f97316 for active states, `neutral-*` for text/borders, `font-display` for lesson title/Overview heading, `rounded-lg/xl` etc. Lucide icons size-4.
11. **Portable Text**: lesson.notes is Portable Text block array; render via `@portabletext/react` if installed else fallback to plain `<p>` map. Check if `@portabletext/react` exists; if not, add dependency (allowed per tech stack §6). Prefer adding if missing.
12. **Analytics**: optionally track `lesson_viewed` via `CourseViewTracker` pattern, but out of scope — just reuse existing PostHog if easy.

## Files to touch
| File | Action |
|---|---|
| `app/courses/[slug]/[lessonSlug]/page.tsx` | New — server page, fetch lesson, validate course slug, compose header+breadcrumb+sidebar+main video+tabs+overview+keyPoints+proTip+resources+prev/next. Exports generateStaticParams, generateMetadata. |
| `app/courses/[slug]/[lessonSlug]/not-found.tsx` | New — minimal 404 (Lesson not found + link to course/catalog). |
| `components/lesson/video-player.tsx` | New "use client" — parses videoUrl → embedUrl(startSeconds from searchParams `t`/`start`), renders iframe with aspect-video, rounded-xl. Handles youtube/vimeo/bunny providers. |
| `components/lesson/lesson-sidebar.tsx` | New "use client" — left module/lesson list, expand current module, highlight now playing, durations, check icons. Receives courseSkeleton + placement. |
| `components/lesson/lesson-tabs.tsx` | New "use client" — Lesson Content / Notes tab switch, renders overview/keyPoints/proTip/resources vs notes Portable Text. |
| `lib/video.ts` | New — provider parsing + embed URL builder (youtube/vimeo/bunny). |
| `lib/sanity/queries.ts` | No change (reuse existing). |
| `lib/sanity/data.ts` | No change (reuse getLessonBySlug etc). |
| `app/courses/[slug]/page.tsx` | No edit (already links lessons). |
| `next.config.ts` | No edit (iframe needs no image config). |
| `package.json` | Add `@portabletext/react` if not present (check first). |

## Requirements
- Reproduce `design/vertex-lesson.png` desktop: cream striped canvas, thin header with Vertex + Courses/My Learning + bell/avatar, Back to course link, sidebar with N card + 35% complete + Module 5 of 12 + lesson list with now playing, main breadcrumbs, lesson pill, serif title, description, meta row, black video player with N, tabs, Overview, checklist, Pro Tip peach card, Resources 3-up, bottom prev/next bar. Pixel-close spacing/typography/color.
- All text/counts/durations derive from Sanity doc, not hardcoded (except video player placeholder). Supports all seeded courses/lessons generically.
- Video plays on page via embed, never redirects to provider. `?t=SECONDS` deep-links starts at that second.
- Accessible: single h1, h2 for Overview/Resources, aria-selected tabs, aria-current on now playing, alt on thumbnail, keyboard tab/expand.
- Responsive to 375px: no overflow, sidebar collapses, video 16:9, tabs/cards stack.
- No client Sanity calls, no token leakage.

## Security considerations
- SANITY_API_READ_TOKEN stays server-only (`lib/sanity/client.ts` server-only). Page is server component; islands receive only strings/numbers/URLs.
- videoUrl is external YouTube etc.; embed via iframe with `allow` sandbox. Validate URL scheme https before rendering.
- Breadcrumb/lesson links use slugs from Sanity, not user input.

## Acceptance criteria
- [ ] `GET /courses/nextjs-app-router-in-depth/nextjs-app-router-in-depth-caching-and-revalidation` renders real title/duration/notes/keyPoints/proTip/resources and course sidebar with Module 4? placement correct.
- [ ] Video iframe src is `https://www.youtube.com/embed/VBlSe8tvg4U?...` with start param honored when `?t=42` present.
- [ ] `?t=90` navigates lesson page and video starts at 90s (query param parsed to `start=90` in embed URL).
- [ ] Sidebar highlights "Now playing" on current lesson and expands correct module.
- [ ] Tabs switch between Lesson Content and Notes (notes PT rendered).
- [ ] Prev/Next links go to adjacent lessons in course order; ends disabled.
- [ ] Unknown lesson slug shows not-found, not 500.
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm run build` pass.
- [ ] Mobile 375px: no horizontal scroll, sidebar stacks or collapses.

## Checks to run
1. `npx tsc --noEmit`
2. `npm run lint`
3. `npm run build`
4. `npm run dev` → open a seeded lesson URL side-by-side with PNG; verify breadcrumb, meta, video, keyPoints, proTip, resources, sidebar, prev/next.

## Manual test steps
1. `npm run dev`, open `http://localhost:3000/courses/nextjs-app-router-in-depth/nextjs-app-router-in-depth-caching-and-revalidation` with PNG side-by-side.
2. Verify header + "Back to course" → `/courses/nextjs-app-router-in-depth`; breadcrumb `All Courses › Next.js App Router in Depth › Caching and revalidation` segments.
3. Check LESSOn pill label derived as Lesson {M}.{L} (e.g. 2.4), title serif, description first notes block, meta row 25m?/Intermediate/11k students.
4. Verify video player loads YouTube embed (no redirect), controls visible, start param test: append `?t=60` reload → inspect iframe src contains `start=60`.
5. Click Lesson Content vs Notes tabs → content switches; Notes shows Portable Text blocks.
6. Verify "In this lesson you will:" checklist matches `keyPoints`, Pro Tip card shows `proTip`, Resources grid shows 1-3 cards with external link icons.
7. Sidebar: confirm current module expanded, current lesson highlighted with "Now playing" + orange dot, durations shown, click another lesson → navigates.
8. Bottom bar: Previous/Next show adjacent lesson titles; click Next → loads next lesson.
9. Test unknown: `/courses/nextjs-app-router-in-depth/does-not-exist` → 404.
10. Resize to 375px: no overflow, sidebar collapses to top or drawer, video remains 16:9.
11. Typecheck/lint/build.

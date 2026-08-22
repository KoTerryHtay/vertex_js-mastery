# Implementation Prompt — Vertex Home Page

## Goal

Implement the Vertex home page exactly as drawn in `design/vertex-home.png`: striped canvas backdrop, app header with notifications bell and avatar, cream hero ("INTELLIGENT LEARNING" badge, Playfair headline, subtitle, Explore Courses CTA, large ⌘K search bar), an "All Courses" section with three course cards, and a footer band (divider, weekly note, decorative orange gradient bars). This becomes the site's entry route `/`.

## Skills read

- AGENTS.md (workflow, presentational-only surfaces, reuse-first UI rule).
- `node_modules/next/dist/docs/` conventions already confirmed during the design-system build (Tailwind v4 CSS-first `@theme`, `next/font` variables, App Router pages, `LayoutProps<"/">`). No new framework surface is introduced here: one static route plus one tiny client island.
- No other skill applies: no Sanity schema, auth, analytics, or search backend is touched.

## Code inspected

- `app/page.tsx` — still create-next-app boilerplate; will be fully replaced.
- `app/globals.css` — token set already covers everything needed: `--color-canvas` `#FBF8F5` / `--color-canvas-line` `#F0E7E0` (sampled canvas + hatch line), primary ramp 100–600, neutrals, type utilities (`text-display-*`, `text-heading-*`, `text-body*`, `text-caption`), radius/shadow scales. Light-only theme.
- `components/site-header.tsx` — mark + wordmark, Courses / My Learning links with `usePathname` active state. Missing vs the home design: right-side cluster (bell, avatar). It must not change visually on `/design-system`.
- `components/ui/button.tsx` — primary variant matches the CTA (filled `primary-500`, radius-md, ArrowRight slot available).
- `components/ui/input.tsx` — `Input` accepts `leadingIcon` / `trailingSlot` / `className`; `SearchInput` hardcodes 44px sizing and a small ⌘K chip, so the hero's larger bar needs custom classes over `Input`, reusing the same anatomy.
- `components/ui/cards/course-card.tsx` — anatomy matches the home cards (icon tile, title, description, meta row with BarChart3/Clock/BookOpen at caption size) except: home titles are Playfair Display serif and each course has its own brand-colored tile (black Next.js tile, colored Docker whale, blue TypeScript tile) while the primitive hardcodes Inter titles and a neutral-900 tile.
- `app/design-system/page.tsx` — consumes `SiteHeader` and `CourseCard`; both extensions below are opt-in so that page stays pixel-identical.
- `public/` — only create-next-app svgs; no avatar asset exists.

## Reference sheet contents (`design/vertex-home.png`)

1. **Backdrop**: faint diagonal hatch visible as thin gutters either side of the content panel.
2. **Header** (white, hairline bottom border): Vertex mark + bold wordmark; links Courses, My Learning; right cluster = bell icon + round avatar photo.
3. **Hero** (cream panel, centered): pill badge "INTELLIGENT LEARNING" (orange caps on peach tint); H1 "Search your learning in plain English." across two lines in Playfair Display Bold (~56–64px); subtitle "Vertex understands what you want to learn and finds the exact lessons across all your courses." in gray; filled orange CTA "Explore Courses →"; large white search bar (~64px tall, rounded-xl, hairline border, magnifier left, placeholder "Ask anything about your learning...", ⌘K chip right).
4. **All Courses** (white): row with serif title "All Courses" left and orange link "View all courses →" right; three cards in a grid — icon tile, serif card title, gray description, meta row `[bar-chart] level · [clock] duration · [book] N modules` pinned to the bottom:
   - Next.js for Production — "Build scalable, high-performance web applications with Next.js." — Intermediate · 18h 24m · 12 modules — black tile, white Next logo.
   - Docker Essentials — "Containerize applications and streamline your development workflow." — Beginner · 10h 12m · 8 modules — light tile, colored Docker whale.
   - TypeScript Deep Dive — "Go beyond the basics and write safer, more expressive code." — Intermediate · 14h 36m · 10 modules — blue (#3178C6) tile, white TS.
5. **Footer band**: content-width divider; centered orange star outline + "New courses and lessons added every week."; below, a full-width decorative skyline of vertical orange-gradient bars rising from the bottom edge (equalizer-like, fading upward).

## Decisions & assumptions

- **Reuse first, extend opt-in**: `SiteHeader` gains an optional `actions?: ReactNode` prop rendered in the right cluster (default `null`, so the showcase is untouched). `CourseCard` gains optional `tileClassName?: string` (replaces the tile's color/text classes when provided) and `titleClassName?: string` (added to the title); defaults keep today's look. Home passes the serif title class and per-course tiles instead of duplicating card markup.
- **Backdrop hatch**: new `@utility bg-canvas-stripes` in `globals.css` — repeating 45° hairlines using `canvas` / `canvas-line`. Page root paints it behind the content column.
- **Brand icons**: lucide has no brand marks; hand-drawn inline SVGs (Next.js glyph, Docker whale, TS monogram) live next to the page data as tiny local components, sized for the 48px tile.
- **Hero search behavior**: one small client island (`components/home/hero-search.tsx`) wraps `Input` in a `<form action="/search" method="get">` with `name="q"` and implements the implied ⌘K / Ctrl+K focus shortcut (the hint is drawn in the design). Submitting navigates to `/search`, which intentionally does not exist yet — the search experience is its own future task; the affordance is wired so it starts working the day that route lands. No result logic, no fetch, no LLM here.
- **Bell + avatar**: per AGENTS.md §7 the notifications bell is presentational-only — a non-navigating button with `aria-label`, no menu. There is no Clerk session and no photo asset yet, so the avatar is a neutral circle placeholder (User glyph) explicitly marked as the future Clerk avatar mount point.
- **Sample content**: the three courses are hardcoded in the page exactly as drawn; real catalog data arrives later from Sanity. "Explore Courses" and "View all courses" link to `/courses` (also future work — standard Link hrefs).
- **Equalizer art**: server-rendered, `aria-hidden` inline SVG — fixed bar rhythm echoing the reference (varied heights/widths, vertical gradient `primary-500`→transparent, slight blur for the soft glow). Purely decorative, no animation.
- **Metadata**: page exports `description` matching the hero copy; title stays "Vertex" from the root layout.
- Everything else stays server-rendered; the only client JS on the page is the hero-search island.

## Files to touch

| File | Action |
| --- | --- |
| `app/page.tsx` | Rewrite: home page (server component) composing SiteHeader, HeroSearch, CourseCard grid, footer band; local brand-icon + equalizer SVG helpers and sample course data. |
| `components/site-header.tsx` | Add optional `actions?: ReactNode` prop into the right cluster; no visual change when omitted. |
| `components/ui/cards/course-card.tsx` | Add optional `tileClassName` / `titleClassName` props (backward-compatible defaults). |
| `components/home/hero-search.tsx` | New `"use client"`: large `Input` in a GET form to `/search`, ⌘K/Ctrl+K focus handler, Enter submits. |
| `app/globals.css` | Add `@utility bg-canvas-stripes` (diagonal hatch from existing tokens). |

## Requirements

- Desktop reproduces the reference: proportions, spacing, two-line headline break ("Search your learning / in plain English."), pill badge letterspacing, 64px-class search bar with left magnifier and right ⌘K chip, serif card titles, meta rows pinned to card bottoms, footer band with divider + star note + gradient bars.
- Only design-system tokens/utilities — no ad-hoc hex outside the two brand-logo fills (#000/#3178C6 family) and gradient stops derived from `primary-*`.
- Responsive down to mobile: headline/subtitle scale sensibly, search bar stays full-width, course grid stacks 1-col (3-col at `lg`), header remains usable, equalizer spans full width without horizontal scroll.
- Accessibility: single `h1`; badge/star/equalizer/icons `aria-hidden`; search input labeled; ⌘K shortcut ignores typing contexts (no focus steal while in inputs); bell is a labelled no-op control; nav keeps `aria-current` behavior; focus-visible rings inherited from global styles.
- Server/client boundaries preserved: only `hero-search.tsx` is a client component; no secrets, no env vars introduced.

## Security considerations

- Static presentation only: no network calls, no tokens, no user writes. The search form performs a plain GET navigation; it never touches Sanity, MCP, or any API.

## Acceptance criteria

- `npx tsc --noEmit` passes.
- `npm run lint` passes.
- `npm run build` succeeds.
- `/design-system` renders unchanged (header without actions, Inter card titles).
- Side-by-side with `design/vertex-home.png`: same structure, hierarchy, colors, type treatments, and states.

## Checks to run (from repo root)

1. `npx tsc --noEmit`
2. `npm run lint`
3. `npm run build`
4. `npm run dev` (verify `/` renders)

## Manual test steps

1. Run `npm run dev`, open `http://localhost:3000/`, keep `design/vertex-home.png` beside it.
2. Compare top to bottom: header cluster (mark, links, bell, avatar), hero badge/headline/subtitle/CTA/search bar, All Courses row + three cards with correct copy, levels, durations, module counts and brand tiles, footer divider + star note + gradient bars.
3. Click "Explore Courses" and "View all courses" → navigate to `/courses`.
4. Type in the hero search and press Enter → goes to `/search?q=...` (route pending; expected until search ships).
5. Press ⌘K (or Ctrl+K) anywhere on the page → focus jumps into the hero search; typing elsewhere then ⌘K must not misbehave.
6. Resize to ~375px: sections stack, no horizontal scroll, tap targets intact.
7. Open `http://localhost:3000/design-system` and confirm it looks exactly as before.

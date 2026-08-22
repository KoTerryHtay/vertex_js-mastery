# Implementation Prompt — Vertex Design System

## Goal

Implement the Vertex design system from `design/vertex-designsystem.png` as production-ready code in this Next.js workspace: design tokens (colors, type, spacing, radius, shadows), reusable UI primitives (icons, buttons, inputs, badges, status indicators, progress bar, cards, breadcrumbs, pagination, site header), and a living showcase page that reproduces every section of the reference sheet. This becomes the single source of styling truth for all future Vertex pages (catalog, course, lesson, search results).

## Skills read

- AGENTS.md (project workflow, server/client boundaries, UI rules).
- `node_modules/next/dist/docs/01-app/01-getting-started/11-css.md` (Tailwind v4 setup — confirmed CSS-first config via `@theme`, no tailwind.config needed).
- `node_modules/next/dist/docs/01-app/03-api-reference/02-components/font.md` (`next/font/google` with `variable` option + Tailwind integration).

No other skills apply: this task touches no Sanity schema, no auth, no search agent.

## Code inspected

- `package.json` — Next.js 16.3.2, React 19.2.8, Tailwind v4 (`@tailwindcss/postcss`), TypeScript. No icon library, no clsx/tailwind-merge installed.
- `app/globals.css` — boilerplate `@import "tailwindcss"` + dark-mode `prefers-color-scheme` override (must go; reference sheet is light-only).
- `app/layout.tsx` — Geist fonts + default metadata (must be replaced with Playfair Display + Inter and Vertex metadata). Note `LayoutProps<"/">` typing convention used by this Next version.
- `app/page.tsx` — create-next-app boilerplate (left untouched; catalog comes later).
- `postcss.config.mjs` — standard Tailwind v4 plugin.
- No `components/` or `lib/` directories exist yet.

Reference sheet contents (`design/vertex-designsystem.png`):

1. **Colors** — Primary: 500 `#F97316`, 400 `#FB923C`, 300 `#FDBA74`, 200 `#FED7AA`, 100 `#FFEEE5`. Neutral: 900 `#0F172A`, 700 `#334155`, 500 `#64748B`, 300 `#CBD5E1`, 200 `#E2E8F0`, 100 `#F1F5F9`, 50 `#FAFAFC`, White `#FFFFFF`.
2. **Typography** — Playfair Display ("Elegant · Readable · Timeless", display) + Inter ("Clean · Modern · Highly legible", body).
3. **Type scale** — Display 1 Playfair Bold 48/56 (page titles); Display 2 Playfair Bold 36/44 (section titles); Heading 1 Inter SemiBold 28/36 (card titles); Heading 2 Inter SemiBold 22/30 (sub section); Heading 3 Inter Medium 18/26 (small titles); Body Large Inter Regular 16/24; Body Inter Regular 14/20; Small Inter Regular 12/16.
4. **Spacing** — base unit 4px; steps 4, 8, 12, 16, 24, 32, 40, 48, 64 px (0.25rem–4rem).
5. **Radius** — xs 4px, sm 8px, md 12px, lg 16px, xl 24px, full circle. **Shadows** — sm `0 1px 2px 0 rgba(15,23,42,.05)`; md `0 4px 12px -2px rgba(15,23,42,.08)`; lg `0 12px 24px -6px rgba(15,23,42,.10)`; xl `0 20px 48px -8px rgba(15,23,42,.12)`.
6. **Icons** — outline + filled styles (bell, search, play-circle, bookmark, bar-chart, clock, user, chevron); 24×24 grid, 2px stroke, rounded caps.
7. **Buttons** — Primary "Get Started" (filled orange), Secondary "Explore Courses" (outlined), Tertiary "View Lesson" (+ external-link icon), Text "Watch Video" (+ play icon); each shown default / hover / disabled. Specs: height 44px; padding 0 18px (lg) / 0 12px (md); radius 12px; Inter Medium 14–16px.
8. **Inputs** — Search input ("Search anything…", ⌘K hint right, magnifier left) and Select ("Most Relevant"). Specs: height 44px; radius 12px; border 1px `#E2E8F0`; padding 0 16px; focus border `#FB923C`.
9. **Badges** — VIDEO (orange tinted), LESSON (lavender tinted), POPULAR (light peach tinted).
10. **Status indicators** — In Progress (clock), Completed (green check), Now Playing (filled orange play circle), Locked (lock).
11. **Progress bar** — orange fill, 35% complete label.
12. **Cards** — Course Card (icon tile, title, description, meta: Intermediate · 18h 24m · 12 modules); Video result Card (VIDEO badge, title, description, "Lesson 5.1 · 12:45" meta, "Watch from 12:45" primary button with play icon); Lesson Card (LESSON badge, title, description, "Module 5" meta, "View lesson ↗" link); Resource Card (file icon tile, title, description, "PDF · 1.2 MB" meta, external-link affordance).
13. **Navigation** — header with Vertex mark + wordmark, links Courses (active, orange) / My Learning; breadcrumbs "All Courses > Next.js for Production > Data Fetching & Caching"; pagination ‹ 1 2 3 … 8 › with active filled-orange square.
14. **Principles** — Clarity First, Consistency, Focus & Calm, Accessible.

## Decisions & assumptions

- **Tailwind v4 CSS-first tokens**: all colors/radii/shadows/fonts declared in `@theme` inside `globals.css`, so every token is available as utilities (`bg-primary-500`, `rounded-md`, `shadow-md`, `font-display`). No `tailwind.config.js`.
- **Fonts** load via `next/font/google` (`Playfair_Display`, `Inter`) as CSS variables `--font-playfair-display` / `--font-inter`; mapped to `--font-display` / `--font-sans` in `@theme`. Self-hosted at build time, no runtime Google requests.
- **Icons**: install `lucide-react`. It matches the outlined 24×24 / 2px-stroke rounded-cap style exactly, covers every glyph on the sheet, and supports filled treatment via `fill="currentColor" stroke="none"` props where the sheet shows filled variants. No hand-drawn SVG set.
- **Class merging**: tiny local `cn()` helper (template-join + falsy filter), no clsx/tailwind-merge dependency — component variant logic here is small enough not to need it.
- **Light-only**: the reference defines one light theme; remove the dark-mode media-query boilerplate instead of inventing an undocumented dark palette.
- **Derived hover/disabled shades**: the sheet shows hover/disabled states but no extra swatches; derive them from the given ramp (hover = primary-600 `#EA580C` for buttons, disabled = primary-200-on-primary-100 / neutral tints). Documented inline in the showcase.
- **Server/client boundaries**: all UI primitives are presentational server components by default; only `SiteHeader` needs `"use client"` (active-link highlight via `usePathname`). Inputs/select are native elements styled with Tailwind, uncontrolled by default.
- **Showcase route**: `/design-system` reproduces the full sheet as a living style guide. The boilerplate `/` page stays untouched until the catalog is designed.
- Sample card content copies the sheet verbatim ("Next.js for Production", "Data Fetching in Server Components", etc.) since real content arrives later from Sanity.

## Files to touch

| File | Action |
| --- | --- |
| `app/globals.css` | Rewrite: import Tailwind, declare `@theme` tokens (colors, fonts, radius, shadows, breakpoints untouched), light-only base styles, focus-visible ring defaults. |
| `app/layout.tsx` | Replace Geist with Playfair Display + Inter variables; metadata → "Vertex"; keep `LayoutProps<"/">` typing and body flex-col shell. |
| `lib/cn.ts` | New: minimal class-name joiner. |
| `components/ui/button.tsx` | New: variants primary / secondary / tertiary / text; sizes md (h-10, px-3 text-sm) / lg (h-11, px-[18px] text-base); disabled states; renders `<Link>` when `href` given, else `<button>`. |
| `components/ui/input.tsx` | New: `Input` + `SearchInput` (leading search icon, trailing `⌘K` kbd chip, forwards all native props). |
| `components/ui/select.tsx` | New: styled native select wrapper with chevron. |
| `components/ui/badge.tsx` | New: variants `video`, `lesson`, `popular`. |
| `components/ui/status-indicator.tsx` | New: `in-progress` / `completed` / `now-playing` / `locked` rows. |
| `components/ui/progress-bar.tsx` | New: accessible `role="progressbar"` with value + label. |
| `components/ui/card.tsx` | New: base white surface (radius-lg, border neutral-100, shadow-sm) used by all composed cards. |
| `components/ui/cards/course-card.tsx` | New: per sheet §12. |
| `components/ui/cards/video-result-card.tsx` | New: per sheet §12 (watch-from action). |
| `components/ui/cards/lesson-card.tsx` | New: per sheet §12 (view-lesson link). |
| `components/ui/cards/resource-card.tsx` | New: per sheet §12. |
| `components/ui/breadcrumbs.tsx` | New: chevron separators, current item emphasized. |
| `components/ui/pagination.tsx` | New: prev/next + numbered squares + ellipsis, active primary-filled. |
| `components/site-header.tsx` | New (`"use client"`): Vertex logo mark + wordmark, Courses / My Learning links, active state via `usePathname`; collapses to mobile row. |
| `app/design-system/page.tsx` | New: living style guide reproducing sections 01–14 of the sheet, including the Principles band. |
| `package.json` | Adds `lucide-react` dependency only. |

## Requirements

- Every color, size, weight, radius, shadow, and spacing decision comes from the token table above — no ad-hoc hexes outside `@theme` (derived hover/disabled tones excepted and documented).
- Type scale exposed both as tokens and as ready-made utility recipes used by the showcase (Display 1/2, Heading 1–3, Body L/M/S with exact font/size/lh/weight).
- Buttons: all four variants × default/hover/focus-visible/disabled; height 44px at `lg`; radius 12px; Inter Medium.
- Inputs: 44px tall, 12px radius, 1px neutral-200 border, 16px padding, focus border primary-400 + subtle ring; search input carries the ⌘K hint exactly as drawn.
- Badges, status rows, progress bar, four cards, breadcrumbs, pagination match the sheet's labels, icons, hierarchy, and spacing.
- Showcase page sections numbered and titled like the sheet (01 Colors … 14 Principles) so it can be diffed against the PNG side by side.
- Accessibility: focus-visible rings on interactive elements, `aria-current` for active nav/page/crumb, labelled progressbar, alt-free decorative icons marked `aria-hidden`.
- Responsive: desktop layout mirrors the sheet; below `md` grids stack, nav links stay usable.
- Keep server/client boundaries: no primitive introduces browser-only APIs.

## Security considerations

- Static design work only: no secrets, env vars, tokens, network calls, or data fetching introduced. `next/font/google` downloads fonts at build time only.
- `lucide-react` is a well-known MIT icon dependency added as a regular dependency; nothing else changes the supply chain.

## Acceptance criteria

- `npm run lint` passes with no errors.
- `npx tsc --noEmit` passes.
- `npm run build` succeeds.
- `/design-system` renders every section of the reference sheet with matching tokens; side-by-side comparison shows same colors, type treatments, radii, shadows, and component anatomy.
- All future pages can build surfaces purely from these primitives without redefining styles.

## Checks to run (from repo root)

1. `npx tsc --noEmit`
2. `npm run lint`
3. `npm run build`
4. `npm run dev` (verify pages render)

## Manual test steps

1. Run `npm run dev` and open `http://localhost:3000/design-system`.
2. Open `design/vertex-designsystem.png` beside it.
3. Walk top to bottom: header brand + intro; 01 color swatches show the exact hex values; 02–03 type specimens render in Playfair/Inter at the specified sizes/weights; 04 spacing bars; 05 radius squares + shadow cards; 06 icon outline/filled rows; 07 buttons in all variants/states incl. disabled; 08 search input with ⌘K chip + select; 09 badges; 10 status rows; 11 progress bar at 35%; 12 the four cards; 13 header/breadcrumbs/pagination; 14 principles band.
4. Resize to ~375px width and confirm sections stack cleanly.
5. Tab through the page: every control shows a visible focus ring; active nav link highlights.
6. Confirm `/` still loads unchanged.

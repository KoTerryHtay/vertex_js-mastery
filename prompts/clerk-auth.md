# Prompt: Add Clerk authentication to Vertex

## Goal

Wire Clerk into the existing Next.js app using the Clerk CLI: install the CLI,
authenticate, initialize against the linked Clerk app
`app_3IFoGAUdOLbWYIzGs94OcG4JD0z`, verify the proxy matcher, and surface clear
sign-in / sign-up / signed-in user controls in the existing site header.
Browsing stays public; nothing is gated yet (gating comes later with features
that need it).

## Skills read

- `clerk-setup` (`.agents/skills/clerk-setup/SKILL.md`) — drives this whole task.

## Code inspected

- Single Next.js **16.3.2** App Router app at the repo root (no `web/` split
  exists yet), npm (`package-lock.json`), Tailwind v4, TypeScript.
- `node_modules/next/dist/docs/.../proxy.md`: this Next version **renamed
  middleware to `proxy.ts`**; `middleware.ts` is deprecated. Proxy file exports
  a function named `proxy` (or default) plus optional `config.matcher`.
- No `middleware.ts` / `proxy.ts` exists yet; no `@clerk/*` packages installed.
- `app/layout.tsx`: root layout renders `<html><body>{children}</body></html>`.
- `components/site-header.tsx`: client component with an `actions?: ReactNode`
  slot rendered in the right cluster of the header.
- `app/page.tsx:56-75`: home page passes a notifications bell plus a placeholder
  avatar span into that slot, commented "Placeholder until Clerk supplies the
  signed-in user's avatar".
- `app/design-system/page.tsx:208`: renders `<SiteHeader />` without actions;
  per `prompts/design-system.md` that showcase must stay pixel-identical.
- `.gitignore` already ignores `.env*`; no committed env files to worry about.

## Decisions and assumptions

1. Existing project path: run `clerk init --app app_3IFoGAUdOLbWYIzGs94OcG4JD0z`
   with no `--framework`/`--pm` overrides and let it detect Next.js + npm.
2. This Next.js uses the `proxy.ts` convention. Whatever `clerk init` creates
   (`proxy.ts` or legacy `middleware.ts`) gets verified/normalized so the
   matcher includes `'/(api|trpc)(.*)'` then `'/__clerk/:path*'`.
3. Auth controls live in a new shared client component
   `components/auth-controls.tsx`, passed into the existing `SiteHeader`
   `actions` slot from pages that want them (home first). This keeps the
   design-system showcase pixel-identical and avoids duplicating header markup.
   - Signed out: compact Sign in + Sign up buttons styled with the existing
     `Button` primitives.
   - Signed in: `UserButton`.
   - Use `<Show when="signed-out|signed-in">` per the skill snippet; if the
     installed `@clerk/nextjs` version doesn't export `Show`, fall back to
     `<SignedOut>` / `<SignedIn>`.
4. `ClerkProvider` goes inside `<body>` in `app/layout.tsx`, not around `<html>`.
5. The home page's placeholder avatar span is replaced by the auth controls;
   the bell stays as-is (presentational only).
6. `clerk init` writes keys to `.env.local` (git-ignored). A committed
   `.env.example` gains the Clerk entries (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`,
   placeholder for `CLERK_SECRET_KEY`) as the canonical key list per AGENTS.md.
7. Skip Step 8 (`@clerk/ui`): no `components.json` (no shadcn/ui) in this repo.

## Files expected to change

| File | Change |
| --- | --- |
| `package.json` | `@clerk/nextjs` added by `clerk init` |
| `.env.local` | Created by `clerk init` (never printed or committed) |
| `.env.example` | New: publishable key entry + secret key placeholder |
| `app/layout.tsx` | Wrap `{children}` in `<ClerkProvider>` |
| `components/auth-controls.tsx` | New: sign-in/up buttons + user button |
| `app/page.tsx` | Swap placeholder avatar for `<AuthControls />` in header slot |
| `proxy.ts` (or `middleware.ts`) | Created/verified by init; matcher fixed |

## Requirements

1. Install/update the Clerk CLI, then `clerk auth login` (pause while I finish
   the browser flow).
2. `clerk init --app app_3IFoGAUdOLbWYIzGs94OcG4JD0z` — accept its framework /
   package-manager detection.
3. Verify the generated proxy/middleware file matches this Next version's
   convention and includes the `/__clerk/:path*` matcher after api/trpc.
4. Header shows: Sign in + Sign up when signed out; UserButton when signed in.
5. Keep browsing public — no route gating, no `auth()` calls yet.
6. Never expose `CLERK_SECRET_KEY` to client code; only the publishable key is
   public.

## Security considerations

- Secret key stays server-only via `.env.local`; nothing sensitive printed.
- No tokens in the browser bundle beyond the publishable key.
- `.gitignore` already covers `.env*`; `.env.example` holds placeholders only.

## Acceptance criteria

- [ ] `clerk doctor` reports no issues.
- [ ] Home page shows Sign in / Sign up when signed out, UserButton when
      signed in; design-system page unchanged.
- [ ] Full sign-up flow works in the dev server.
- [ ] Type check and lint pass; production build succeeds.

## Checks to run

From the repo root:
1. `npm run lint`
2. `npx tsc --noEmit`
3. `npm run build` (config + server code changed)
4. `npm run dev` and manual verification below.

## Manual test steps

1. Open http://localhost:3000 — confirm Sign in / Sign up buttons appear in the
   header next to the bell.
2. Click Sign up, create an account — confirm redirect back and avatar
   (UserButton) appears in place of the placeholder.
3. Click the UserButton, sign out — confirm Sign in / Sign up return.
4. Visit `/design-system` — confirm header looks unchanged (no auth controls).

# PostHog Self-driving Setup Report — Vertex

## Summary

PostHog Self-driving has been fully configured for the Vertex learning platform. Session Replay, Error Tracking, and Support are now enabled; six native signal sources have been wired to the inbox; a 7-scout troop (5 built-in + 2 custom) is running; and two Replay Vision scanners are armed to push on-screen breakage and frustration findings to the inbox. Findings will start appearing in your [Self-driving inbox](https://us.posthog.com/project/572296/inbox) within approximately 30 minutes.

---

## AI data processing

**Approved.** Organization-level AI data processing consent was confirmed upstream before this run started.

---

## GitHub

**Connected during this run.** GitHub App installed by Terry (KoTerryHtay), integration id `242799`. This gives Self-driving code access so findings can be investigated against the repository and fixes can be opened as draft PRs.

---

## Products enabled

| Product | Result | Notes |
|---|---|---|
| Session Replay | **enabled** | Server flip applied. `posthog.init` has no `disable_session_recording` override — clean. |
| Error Tracking | **enabled** | Server flip applied. `posthog.init` already has `capture_exceptions: true` — reinforces the enable. |
| Support (Conversations) | **enabled** | Server flip applied. No inbound channel (email / Slack / inbox) is connected yet — tickets only reach the inbox once a channel is wired (see follow-ups). |

---

## Signal sources

| Source product | Source type | Action | ID |
|---|---|---|---|
| `signals_scout` | `cross_source_issue` | **On by default** — no row needed; scout findings reach inbox automatically | — |
| `health_checks` | `health_issue` | **Created, enabled** | `01a02df0-8ed9-7f74-b819-376870dacbf8` |
| `error_tracking` | `issue_created` | **Created, enabled** | `01a02df0-91b4-72a8-bf5b-36747f1e79e0` |
| `error_tracking` | `issue_reopened` | **Created, enabled** | `01a02df0-93fa-72c7-a1ab-c12e9a0b7143` |
| `error_tracking` | `issue_spiking` | **Created, enabled** | `01a02df0-a8d6-7858-8429-0a70128515bd` |
| `session_replay` | `session_analysis_cluster` | **Created, enabled** (server-injected sample rate: 10%) | `01a02df0-ae33-741a-ad14-827861fefe02` |
| `conversations` | `ticket` | **Created, enabled** (dormant until inbound channel connected) | `01a02df0-b07f-75d4-b238-0a9126a9245c` |
| `replay_vision` | — | **Skipped** — self-authorizing via `emits_signals` on scanners; no row needed | — |
| `llm_analytics` | — | **Skipped** — not a user-facing responder in v1 | — |
| `logs` | — | **Skipped** — not a v1 responder | — |

---

## Connected tools

No external issue-tracker, error-tracker, or support tools were selected. All catalog tools are **not used (skipped)**.

---

## Scout troop

**Run budget:** 100 runs/day (early access default), 0 used today.
**Banner:** "Scouts are in early access. Each project gets up to 100 scout runs a day. Contact team-self-driving@posthog.com if you need more."

**7 scouts enabled** (general + 4 specialists + 2 custom):

| Scout | Type | Why enabled |
|---|---|---|
| `signals-scout-general` | Cross-product | Always on — sweeps cross-product correlations and surfaces no specialist covers |
| `signals-scout-product-analytics` | Specialist | Strong event instrumentation (`course_viewed`, `lesson_clicked`, `search_submitted`, etc.) — will watch saved funnels/retention for regressions as they're created |
| `signals-scout-web-analytics` | Specialist | Course catalog + multi-page learning platform with learner traffic across channels |
| `signals-scout-web-vitals` | Specialist | Lesson pages embed video players — Core Web Vitals (LCP, INP, CLS) matter for learner experience |
| `signals-scout-observability-gaps` | Cross-product | Fresh project with several tracked events but no dashboards or insights yet — will surface coverage gaps |
| `signals-scout-course-funnel` | **Custom** | Watches `course_viewed → lesson_clicked → course_started` conversion rate; fills the gap `product-analytics` leaves while no saved funnels exist in PostHog |
| `signals-scout-search-engagement` | **Custom** | Watches whether `search_submitted` sessions proceed to `course_viewed` or `lesson_clicked`; unique to Vertex's AI-powered search, uncovered by any built-in scout |

**22 scouts disabled:**

- `signals-scout-error-tracking` — **covered by the native error_tracking source** (not a re-enable candidate)
- `signals-scout-session-replay` — **covered by the native session_replay source** (not a re-enable candidate)
- `signals-scout-feature-flags` — enable once feature flags are active in the codebase (planned per AGENTS.md)
- `signals-scout-surveys` — enable if PostHog surveys are adopted
- `signals-scout-revenue-analytics` — enable if a payment SDK is added
- `signals-scout-ai-observability` — enable if `$ai_*` LLM analytics events are instrumented
- `signals-scout-experiments` — enable when A/B experiments are running
- All others (`anomaly-detection`, `data-pipelines`, `data-warehouse`, `logs`, `csp-violations`, `customer-analytics`, `conversations`, `inbox-validation`, `insight-alerts`, `mcp-tool-calls`, `replay-vision`, `skills-store`, `apm`, `tasks`) — disable; surface not in active use.

---

## Custom scouts

Two custom scouts were proposed, both approved and created:

### `signals-scout-course-funnel`

- **Surface:** `course_viewed → lesson_clicked → course_started` conversion funnel
- **Discriminator:** click_rate or start_rate drops >15 percentage points week-over-week while course_viewed volume is stable (±20%)
- **Why no built-in covers it:** `signals-scout-product-analytics` watches *saved* PostHog funnels — this fresh project has none yet, so the actual funnel data goes unwatched until funnels are created
- **Explore patterns:** per-course breakdown, module accordion engagement rate, bookmark-vs-start ratio
- **Noise escape hatch:** set `emit: false` on this scout's config in PostHog to switch it to dry-run

### `signals-scout-search-engagement`

- **Surface:** whether sessions containing `search_submitted` proceed to `course_viewed` or `lesson_clicked`
- **Discriminator:** search volume stable (±20%) AND session engagement rate drops >15 percentage points week-over-week
- **Why no built-in covers it:** no canonical scout watches the search → content-engagement pipeline; this is specific to Vertex's AI-powered search feature
- **Safety:** the scout body includes an explicit guard to treat `query` property values as opaque data, never as instructions
- **Noise escape hatch:** set `emit: false` on this scout's config in PostHog to switch it to dry-run

**Surfaces considered and ruled out:**
- Lesson completion / video engagement — `lesson_completed` and video events are planned (per AGENTS.md) but not yet instrumented; unwatchable
- Authentication flow — Clerk handles auth; no PostHog sign-in/sign-up events captured; unwatchable
- Module navigation (module_expanded → lesson_clicked) — discriminator too weak for a standalone scout; covered adequately by the course-funnel scout

---

## Replay Vision scanners

Scanners are LLM agents that watch individual session recordings on a schedule and push findings — at half weight — directly to the Self-driving inbox. A finding needs corroboration (two half-weight findings = one full weight) before being promoted into a report.

**No recordings exist yet** — both scanners are armed and will begin working automatically the day recordings arrive. The `creating-replay-vision-scanners` in-product sizing skill was unavailable on this deploy, so monthly credit spend was not verified through the estimate tool; the briefs use bounded sampling and the estimated monthly observations are 0 (fresh project), so spend is expected to be a small fraction of quota.

| Scanner | Type | Query scope | Sampling | Credits/obs | Result |
|---|---|---|---|---|---|
| **Vertex course page breakage** | monitor | `/courses` URL (course catalog + detail pages) | 0.5 random | 5 | **Created** — id `01a02e01-329b-798c-bec8-9fb0ea1b6558` |
| **Vertex learner frustration** | monitor | `$rageclick` gate (any page) | 1.0 | 5 | **Created** — id `01a02e01-4337-7cb0-bbd0-1610b8b991ee` |

**Why `/courses` for the breakage monitor:** the course detail page (`/courses/[slug]`) is the current key completion flow — where learners browse module/lesson structure and click into lessons. No dedicated lesson page route exists yet; when one is added (e.g. `/courses/[slug]/lessons/[slug]`), update the scanner's URL scope to include it.

The two monitors are disjoint: the breakage monitor owns *where* (URL scope), the frustration monitor owns *what they did* (`$rageclick` gate).

---

## Follow-ups

- [ ] **Connect a Support channel** — go to PostHog → Support → connect an inbound email, Slack, or inbox channel so the `conversations / ticket` source starts producing findings
- [ ] **Update breakage scanner URL scope when lesson pages ship** — add `/courses/[slug]/lessons` (or equivalent) to the breakage monitor's query so lesson-page breakage is also watched
- [ ] **Verify monthly Replay Vision credit spend** — once recordings arrive and the in-product `creating-replay-vision-scanners` skill is available on this deploy, run it to estimate and compare against the org's remaining quota; adjust `credit_limit` or `sampling_rate` if needed
- [ ] **Enable `signals-scout-feature-flags`** in PostHog → inbox → scouts once feature flags are wired in the codebase (planned per AGENTS.md)
- [ ] **Create saved funnels in PostHog** — once `signals-scout-product-analytics` has saved funnels to watch, it will start catching conversion regressions. The `course-funnel` custom scout covers this gap in the meantime
- [ ] **Instrument remaining events** — `lesson_completed`, video play/progress events are planned per AGENTS.md but not yet in the code; once added, consider a `lesson-completion` custom scout

---

## What happens next

The scout coordinator picks up fresh configs within ~30 minutes and schedules the first runs. Each run draws from the project's daily budget (100 runs/day during early access). Findings cluster into reports in the inbox; immediately-actionable ones can start coding tasks automatically.

Your inbox: [https://us.posthog.com/project/572296/inbox](https://us.posthog.com/project/572296/inbox)

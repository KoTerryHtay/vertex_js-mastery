/**
 * Central PostHog event taxonomy for Vertex.
 * All event names are snake_case per PostHog best practices.
 * All property keys are snake_case, never PII.
 * Keep query truncated (max 120 chars captured) — full 200 allowed internally but
 * capture a sanitized slice for analytics to avoid leaking long user content.
 */

export const POSTHOG_EVENTS = {
  SEARCH_PERFORMED: "search_performed",
  SEARCH_RESULT_OPENED: "search_result_opened",
  SEARCH_SORT_CHANGED: "search_sort_changed",
  VIDEO_PLAYED: "video_played",
  VIDEO_PROGRESS: "video_progress",
  VIDEO_WATCH_DEPTH: "video_watch_depth",
  RESUME_USED: "resume_used",
  LESSON_VIEWED: "lesson_viewed",
  LESSON_COMPLETED: "lesson_completed",
  CATALOG_VIEWED: "catalog_viewed",
  COURSE_VIEWED: "course_viewed",
  COURSE_STARTED: "course_started",
} as const;

// For client components to share — no server imports
export function sanitizeQueryForCapture(q: string): string {
  return q.trim().slice(0, 120);
}

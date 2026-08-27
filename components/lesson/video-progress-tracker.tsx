"use client";

import { useEffect, useRef, useState } from "react";
import posthog from "posthog-js";

interface Props {
  courseSlug: string;
  lessonSlug: string;
  lessonTitle?: string | null;
  provider: string;
  durationSeconds: number | null;
  startSeconds: number | null;
}

const THRESHOLDS = [25, 50, 75, 100] as const;
const TIME_BUCKETS = [30, 60, 120, 300] as const;

/**
 * Tracks:
 * - `video_played` when the video area becomes visible/interacted (heuristic)
 * - `video_progress` at 25/50/75/100% when duration known
 * - `video_watch_depth` alias (same payload with progress_percent)
 * - `resume_used` if startSeconds>0 (deep link)
 *
 * Uses a wall-clock timer while the tab is visible — provider embed
 * (YouTube/Vimeo/Bunny iframe) has no JS player API.
 */
export function VideoProgressTracker({
  courseSlug,
  lessonSlug,
  lessonTitle,
  provider,
  durationSeconds,
  startSeconds,
}: Props) {
  const [hasPlayed, setHasPlayed] = useState(false);
  const firedRef = useRef<Set<number>>(new Set());
  const elapsedRef = useRef(0);
  const intervalRef = useRef<number | null>(null);

  // resume_used — deep link consumed
  useEffect(() => {
    if (startSeconds && startSeconds > 0) {
      posthog.capture("resume_used", {
        course_slug: courseSlug,
        lesson_slug: lessonSlug,
        resume_seconds: startSeconds,
        source: "url_param",
        provider,
        $current_url: window.location.pathname + window.location.search,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // video_played — heuristic: after 1s the iframe is considered "in view"
  // and user hasn't navigated away, we count it as played. Also capture on click.
  useEffect(() => {
    function firePlayed() {
      if (hasPlayed) return;
      setHasPlayed(true);
      posthog.capture("video_played", {
        course_slug: courseSlug,
        lesson_slug: lessonSlug,
        lesson_title: lessonTitle?.slice(0, 80),
        provider,
        start_seconds: startSeconds ?? 0,
        has_resume: Boolean(startSeconds && startSeconds > 0),
        duration_seconds: durationSeconds ?? undefined,
        $current_url: window.location.pathname + window.location.search,
      });
    }

    // Fire after short delay to avoid firing when user bounces immediately
    const t = window.setTimeout(firePlayed, 1500);
    return () => window.clearTimeout(t);
  }, [courseSlug, lessonSlug, lessonTitle, provider, startSeconds, durationSeconds, hasPlayed]);

  // Watch depth timer — only after played
  useEffect(() => {
    if (!hasPlayed) return;

    function handleVisibility() {
      // Pause when hidden, resume when visible — just let interval keep checking
    }
    document.addEventListener("visibilitychange", handleVisibility);

    intervalRef.current = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      elapsedRef.current += 1;

      if (durationSeconds && durationSeconds > 0) {
        const pct = Math.floor((elapsedRef.current / durationSeconds) * 100);
        for (const th of THRESHOLDS) {
          if (pct >= th && !firedRef.current.has(th)) {
            firedRef.current.add(th);
            const props = {
              course_slug: courseSlug,
              lesson_slug: lessonSlug,
              provider,
              progress_percent: th,
              current_seconds: elapsedRef.current,
              duration_seconds: durationSeconds,
              $current_url: window.location.pathname + window.location.search,
            };
            posthog.capture("video_progress", props);
            // Alias per spec "watch depth"
            posthog.capture("video_watch_depth", props);
          }
        }
      } else {
        // No duration — bucket by wall time
        for (const bucket of TIME_BUCKETS) {
          if (elapsedRef.current === bucket && !firedRef.current.has(bucket)) {
            firedRef.current.add(bucket);
            posthog.capture("video_progress", {
              course_slug: courseSlug,
              lesson_slug: lessonSlug,
              provider,
              time_watched_seconds: bucket,
              current_seconds: elapsedRef.current,
              $current_url: window.location.pathname + window.location.search,
            });
          }
        }
      }
    }, 1000);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [hasPlayed, courseSlug, lessonSlug, provider, durationSeconds]);

  function handleContainerClick() {
    if (!hasPlayed) {
      setHasPlayed(true);
      posthog.capture("video_played", {
        course_slug: courseSlug,
        lesson_slug: lessonSlug,
        lesson_title: lessonTitle?.slice(0, 80),
        provider,
        start_seconds: startSeconds ?? 0,
        has_resume: Boolean(startSeconds && startSeconds > 0),
        duration_seconds: durationSeconds ?? undefined,
        $current_url: window.location.pathname + window.location.search,
      });
    }
  }

  // Invisible tracker that also lets us capture early click on video area
  return <span aria-hidden onClick={handleContainerClick} className="contents" />;
}

/**
 * Standalone helper to capture resume_used from non-video contexts
 * (Continue Learning / progress dock). Use as onClick.
 */
export function captureResumeUsed(args: {
  courseSlug: string;
  lessonSlug?: string;
  resumeSeconds?: number | null;
  source: "continue_learning" | "progress_dock" | "search_result" | "sidebar" | "next_lesson";
  provider?: string;
}) {
  posthog.capture("resume_used", {
    course_slug: args.courseSlug,
    lesson_slug: args.lessonSlug,
    resume_seconds: args.resumeSeconds ?? undefined,
    source: args.source,
    provider: args.provider,
    $current_url: window.location.pathname + window.location.search,
  });
}

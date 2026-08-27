"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

interface Props {
  courseSlug: string;
  lessonSlug: string;
  lessonTitle: string | null;
  moduleNumber: number | null;
  lessonLabel: string | null;
  durationSeconds: number | null;
  provider?: string;
}

export function LessonViewTracker({
  courseSlug,
  lessonSlug,
  lessonTitle,
  moduleNumber,
  lessonLabel,
  durationSeconds,
  provider,
}: Props) {
  useEffect(() => {
    posthog.capture("lesson_viewed", {
      course_slug: courseSlug,
      lesson_slug: lessonSlug,
      lesson_title: lessonTitle?.slice(0, 80),
      module_number: moduleNumber ?? undefined,
      lesson_label: lessonLabel ?? undefined,
      duration_seconds: durationSeconds ?? undefined,
      provider: provider ?? undefined,
      $current_url: window.location.pathname + window.location.search,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

interface CourseViewTrackerProps {
  courseSlug: string;
  courseTitle: string | null;
  level: string | null;
  moduleCount: number;
  lessonCount: number;
}

/**
 * Fires a `course_viewed` event once per mount.
 * This is a top-of-funnel conversion event — knowing which courses
 * attract the most views helps prioritise content investment.
 */
export function CourseViewTracker({
  courseSlug,
  courseTitle,
  level,
  moduleCount,
  lessonCount,
}: CourseViewTrackerProps) {
  useEffect(() => {
    posthog.capture("course_viewed", {
      course_slug: courseSlug,
      course_title: courseTitle ?? undefined,
      level: level ?? undefined,
      module_count: moduleCount,
      lesson_count: lessonCount,
    });
    // Only fire once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

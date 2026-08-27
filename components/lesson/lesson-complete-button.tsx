"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import posthog from "posthog-js";

interface Props {
  courseSlug: string;
  lessonSlug: string;
  moduleNumber?: number | null;
  durationSeconds?: number | null;
}

export function LessonCompleteButton({
  courseSlug,
  lessonSlug,
  moduleNumber,
  durationSeconds,
}: Props) {
  const [completed, setCompleted] = useState(false);

  function handleComplete() {
    if (completed) return;
    setCompleted(true);
    posthog.capture("lesson_completed", {
      course_slug: courseSlug,
      lesson_slug: lessonSlug,
      module_number: moduleNumber ?? undefined,
      duration_seconds: durationSeconds ?? undefined,
      completion_source: "button",
      $current_url: window.location.pathname + window.location.search,
    });
  }

  return (
    <button
      type="button"
      onClick={handleComplete}
      disabled={completed}
      className={`inline-flex h-9 items-center gap-2 rounded-md border px-4 text-body-sm font-medium shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400 ${
        completed
          ? "border-success-200 bg-success-50 text-success-700"
          : "cursor-pointer border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
      }`}
    >
      <Check strokeWidth={2} className="size-4" />
      {completed ? "Completed" : "Mark as completed"}
    </button>
  );
}

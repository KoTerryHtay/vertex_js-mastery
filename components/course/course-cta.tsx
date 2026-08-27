"use client";

import { ArrowRight, Bookmark } from "lucide-react";
import Link from "next/link";
import posthog from "posthog-js";

interface CourseCtaProps {
  courseSlug: string;
  courseTitle: string | null;
  continueHref: string;
}

/**
 * Client component housing the course detail CTAs so that PostHog
 * capture calls can run in the browser without converting the entire
 * server page to a client component.
 */
export function CourseCta({ courseSlug, courseTitle, continueHref }: CourseCtaProps) {
  function handleContinueLearning() {
    posthog.capture("course_started", {
      course_slug: courseSlug,
      course_title: courseTitle ?? undefined,
    });
    posthog.capture("resume_used", {
      course_slug: courseSlug,
      source: "continue_learning",
      $current_url: window.location.pathname + window.location.search,
    });
  }

  function handleBookmark() {
    posthog.capture("course_bookmarked", {
      course_slug: courseSlug,
      course_title: courseTitle ?? undefined,
    });
  }

  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <Link
        href={continueHref}
        onClick={handleContinueLearning}
        className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary-500 px-[18px] text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#ea580c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400"
      >
        Continue Learning
        <ArrowRight strokeWidth={2} className="size-4" />
      </Link>
      <button
        type="button"
        onClick={handleBookmark}
        className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-900 shadow-xs transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400"
      >
        <Bookmark strokeWidth={2} className="size-4" />
        Bookmark
      </button>
    </div>
  );
}

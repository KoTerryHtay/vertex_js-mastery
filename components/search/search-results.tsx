"use client";

import { useState } from "react";
import posthog from "posthog-js";
import type { SearchResult } from "@/lib/sanity/search";
import { VideoSearchCard } from "./video-search-card";
import { LessonSearchCard } from "./lesson-search-card";
import { EmptyState } from "./empty-state";

export function SearchResults({
  results,
  sort,
  query,
}: {
  results: SearchResult[];
  sort: string;
  query?: string;
}) {
  const [currentSort, setCurrentSort] = useState(sort);

  function handleSortChange(next: string) {
    const prev = currentSort;
    setCurrentSort(next);
    posthog.capture("search_sort_changed", {
      query: query?.slice(0, 120),
      query_length: query?.length,
      sort_from: prev,
      sort_to: next,
    });
  }

  function handleResultOpened(args: {
    result_type: "video" | "lesson";
    course_slug: string;
    lesson_slug: string;
    start_seconds?: number;
    position: number;
    relevance_score?: number;
  }) {
    posthog.capture("search_result_opened", {
      query: query?.slice(0, 120),
      query_length: query?.length,
      result_type: args.result_type,
      course_slug: args.course_slug,
      lesson_slug: args.lesson_slug,
      start_seconds: args.start_seconds,
      position: args.position,
      relevance_score: args.relevance_score,
      $current_url: window.location.pathname + window.location.search,
    });
  }

  const sorted = [...results].sort((a, b) => {
    if (currentSort === "relevance") return (b.relevance ?? 0) - (a.relevance ?? 0);
    return 0;
  });

  if (results.length === 0) return <EmptyState />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <p className="text-body-sm font-medium text-neutral-700">{results.length} results</p>
        <label className="flex items-center gap-2">
          <span className="sr-only">Sort by</span>
          <select
            value={currentSort}
            onChange={(e) => handleSortChange(e.target.value)}
            className="h-9 rounded-md border border-neutral-200 bg-white px-3 text-body-sm text-neutral-700 shadow-xs focus:border-primary-400 focus:outline-none"
          >
            <option value="relevance">Most Relevant</option>
          </select>
        </label>
      </div>

      <div className="space-y-4">
        {sorted.map((r, idx) => {
          if (r.kind === "video") {
            return (
              <VideoSearchCard
                key={r.id}
                title={r.title}
                description={r.description}
                courseName={r.course.title}
                courseIconUrl={r.course.iconUrl}
                lessonLabel={r.lessonLabel}
                moduleTitle={r.moduleTitle}
                thumbnailUrl={r.thumbnailUrl}
                startSeconds={r.startSeconds}
                watchHref={r.watchHref}
                onOpen={() =>
                  handleResultOpened({
                    result_type: "video",
                    course_slug: r.course.slug,
                    lesson_slug: r.lesson.slug,
                    start_seconds: r.startSeconds,
                    position: idx,
                    relevance_score: r.relevance,
                  })
                }
              />
            );
          }
          return (
            <LessonSearchCard
              key={r.id}
              title={r.title}
              description={r.description}
              courseName={r.course.title}
              courseIconUrl={r.course.iconUrl}
              moduleNumber={r.moduleNumber}
              lessonLabel={r.lessonLabel}
              keyPoints={r.keyPoints}
              href={`/courses/${r.course.slug}/${r.lesson.slug}`}
              onOpen={() =>
                handleResultOpened({
                  result_type: "lesson",
                  course_slug: r.course.slug,
                  lesson_slug: r.lesson.slug,
                  position: idx,
                  relevance_score: r.relevance,
                })
              }
            />
          );
        })}
      </div>

      <div className="pt-2">
        <EmptyState />
      </div>
    </div>
  );
}

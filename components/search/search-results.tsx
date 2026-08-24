"use client";

import { useState } from "react";
import type { SearchResult } from "@/lib/sanity/search";
import { VideoSearchCard } from "./video-search-card";
import { LessonSearchCard } from "./lesson-search-card";
import { EmptyState } from "./empty-state";

export function SearchResults({
  results,
  sort,
}: {
  results: SearchResult[];
  sort: string;
}) {
  const [currentSort, setCurrentSort] = useState(sort);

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
            onChange={(e) => setCurrentSort(e.target.value)}
            className="h-9 rounded-md border border-neutral-200 bg-white px-3 text-body-sm text-neutral-700 shadow-xs focus:border-primary-400 focus:outline-none"
          >
            <option value="relevance">Most Relevant</option>
          </select>
        </label>
      </div>

      <div className="space-y-4">
        {sorted.map((r) => {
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

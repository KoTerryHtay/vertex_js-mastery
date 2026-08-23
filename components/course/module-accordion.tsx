"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import posthog from "posthog-js";
import { cn } from "@/lib/cn";

function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds || 0));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

type LessonLite = {
  _id: string;
  title: string | null;
  slug: string | null;
  durationSeconds: number | null;
};

type ModuleLite = {
  _key: string;
  title: string | null;
  summary: string | null;
  lessons: LessonLite[] | null;
};

export function ModuleAccordion({
  courseSlug,
  modules,
}: {
  courseSlug: string;
  modules: ModuleLite[];
}) {
  const [openKeys, setOpenKeys] = useState<Set<string>>(() => new Set());
  const [showAll, setShowAll] = useState(false);

  const COLLAPSE_THRESHOLD = 6;
  const needsCollapse = modules.length > COLLAPSE_THRESHOLD;
  const visibleModules = needsCollapse && !showAll ? modules.slice(0, COLLAPSE_THRESHOLD) : modules;

  function toggle(key: string, moduleTitle: string | null, lessonCount: number) {
    setOpenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
        posthog.capture("module_expanded", {
          course_slug: courseSlug,
          module_title: moduleTitle ?? undefined,
          lesson_count: lessonCount,
        });
      }
      return next;
    });
  }

  return (
    <div className="overflow-hidden rounded-lg border border-neutral-100 bg-white shadow-xs">
      <ul className="divide-y divide-neutral-100">
        {visibleModules.map((mod, index) => {
          const key = mod._key ?? `mod-${index}`;
          const isOpen = openKeys.has(key);
          const lessons = mod.lessons ?? [];
          const moduleDuration = lessons.reduce((sum, l) => sum + (l.durationSeconds ?? 0), 0);
          const moduleDurationLabel = moduleDuration ? formatDuration(moduleDuration) : "";

          return (
            <li key={key}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(key, mod.title, lessons.length)}
                className="flex w-full cursor-pointer items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-neutral-50 sm:px-5"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-neutral-200 bg-white text-body-sm font-medium text-neutral-700">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body-sm font-semibold text-neutral-900">
                    {mod.title ?? `Module ${index + 1}`}
                  </span>
                  {mod.summary ? (
                    <span className="mt-0.5 block text-body-sm leading-relaxed text-neutral-500">
                      {mod.summary}
                    </span>
                  ) : null}
                </span>
                <span className="hidden shrink-0 items-center gap-3 sm:flex">
                  {moduleDurationLabel ? (
                    <span className="text-body-sm text-neutral-500">{moduleDurationLabel}</span>
                  ) : null}
                  <ChevronDown
                    strokeWidth={2}
                    aria-hidden
                    className={cn(
                      "size-4 text-neutral-500 transition-transform",
                      isOpen && "rotate-180",
                    )}
                  />
                </span>
                <span className="flex shrink-0 items-center gap-2 sm:hidden">
                  {moduleDurationLabel ? (
                    <span className="text-caption text-neutral-500">{moduleDurationLabel}</span>
                  ) : null}
                  <ChevronDown
                    strokeWidth={2}
                    aria-hidden
                    className={cn(
                      "size-4 text-neutral-500 transition-transform",
                      isOpen && "rotate-180",
                    )}
                  />
                </span>
              </button>

              {isOpen ? (
                <ul className="border-t border-neutral-100 bg-neutral-50/50">
                  {lessons.map((lesson, li) => {
                    const lessonLabel = `Lesson ${index + 1}.${li + 1}`;
                    return (
                      <li
                        key={lesson._id}
                        className="flex items-center gap-4 px-4 py-3.5 sm:px-5 sm:pl-[3.75rem]"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-caption font-medium tracking-wide text-neutral-500 uppercase">
                            {lessonLabel}
                          </span>
                          <Link
                            href={`/courses/${courseSlug}/${lesson.slug ?? lesson._id}`}
                            className="mt-0.5 block text-body-sm font-medium text-neutral-900 hover:text-primary-500 hover:underline"
                            onClick={() =>
                              posthog.capture("lesson_clicked", {
                                course_slug: courseSlug,
                                lesson_title: lesson.title ?? undefined,
                                lesson_slug: lesson.slug ?? undefined,
                                lesson_position: li + 1,
                              })
                            }
                          >
                            {lesson.title ?? "Untitled lesson"}
                          </Link>
                        </span>
                        <span className="shrink-0 text-caption text-neutral-500">
                          {lesson.durationSeconds ? formatDuration(lesson.durationSeconds) : ""}
                        </span>
                      </li>
                    );
                  })}
                  {lessons.length === 0 ? (
                    <li className="px-4 py-3 text-body-sm text-neutral-500 sm:px-5 sm:pl-[3.75rem]">
                      No lessons in this module.
                    </li>
                  ) : null}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>

      {needsCollapse ? (
        <div className="flex justify-center border-t border-neutral-100 bg-white px-4 py-3">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-neutral-200 bg-white px-4 py-2 text-body-sm font-medium text-neutral-700 shadow-xs transition-colors hover:bg-neutral-50"
          >
            {showAll ? "Show fewer modules" : `Show all ${modules.length} modules`}
            <ChevronDown
              strokeWidth={2}
              className={cn("size-4 transition-transform", showAll && "rotate-180")}
            />
          </button>
        </div>
      ) : null}
    </div>
  );
}

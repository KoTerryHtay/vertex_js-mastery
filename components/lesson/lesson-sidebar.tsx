"use client";

import { Check, ChevronDown, Play } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/cn";

function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds || 0));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

type SidebarLesson = {
  _id: string;
  title: string | null;
  slug: string | null;
  durationSeconds: number | null;
};

type SidebarModule = {
  _key: string;
  title: string | null;
  lessons: SidebarLesson[] | null;
};

export function LessonSidebar({
  courseSlug,
  courseTitle,
  modules,
  currentLessonId,
  currentModuleIndex,
}: {
  courseSlug: string;
  courseTitle: string | null;
  modules: SidebarModule[];
  currentLessonId: string;
  currentModuleIndex: number;
}) {
  const [open, setOpen] = useState<Set<number>>(() => new Set([currentModuleIndex]));

  function toggle(idx: number) {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  const totalModules = modules.length;

  return (
    <div className="w-full border-neutral-100 bg-white lg:border-r">
      {/* Course header card */}
      <div className="border-b border-neutral-100 p-4">
        <Link
          href={`/courses/${courseSlug}`}
          className="inline-flex items-center gap-1.5 text-caption font-medium text-primary-500 hover:text-primary-600"
        >
          <span aria-hidden>←</span> Back to course
        </Link>

        <div className="mt-4 flex items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-md bg-neutral-900 text-white">
            <span className="text-lg font-bold tracking-tight">N</span>
          </div>
          <div className="min-w-0">
            <p className="truncate text-body-sm font-semibold text-neutral-900">{courseTitle ?? "Course"}</p>
            <p className="mt-0.5 text-caption text-neutral-500">35% complete</p>
            <div className="mt-1.5 h-1 w-24 overflow-hidden rounded-full bg-neutral-100">
              <div className="h-full w-[35%] bg-primary-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Module count header */}
      <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
        <span className="text-caption font-medium text-neutral-700">
          Module {currentModuleIndex + 1} of {totalModules}
        </span>
        <ChevronDown strokeWidth={2} className="size-4 text-neutral-400" />
      </div>

      <div className="divide-y divide-neutral-100">
        {modules.map((mod, mIdx) => {
          const isActiveModule = mIdx === currentModuleIndex;
          const isOpen = open.has(mIdx);
          const lessons = mod.lessons ?? [];
          const durationLabel = lessons.reduce((s, l) => s + (l.durationSeconds ?? 0), 0);
          const countLabel = lessons.length > 0 ? formatDuration(durationLabel) : "";

          return (
            <div key={mod._key ?? `m-${mIdx}`} className={cn(isActiveModule && "bg-[#fdf6f1]")}>
              <button
                type="button"
                onClick={() => toggle(mIdx)}
                aria-expanded={isOpen}
                className={cn(
                  "flex w-full items-center gap-3 px-4 py-3 text-left",
                  isActiveModule ? "bg-[#fdf6f1]" : "bg-white hover:bg-neutral-50",
                )}
              >
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full border text-caption font-medium",
                    isActiveModule
                      ? "border-primary-500 bg-primary-500 text-white"
                      : mIdx < currentModuleIndex
                        ? "border-success-500 bg-white text-success-600"
                        : "border-neutral-200 bg-white text-neutral-500",
                  )}
                >
                  {mIdx < currentModuleIndex ? (
                    <Check strokeWidth={2.5} className="size-3.5" />
                  ) : (
                    mIdx + 1
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-body-sm font-medium", isActiveModule ? "text-neutral-900" : "text-neutral-700")}>
                    {mod.title ?? `Module ${mIdx + 1}`}
                  </span>
                  {countLabel ? (
                    <span className="block text-caption text-neutral-500">{countLabel}</span>
                  ) : null}
                </span>
                <ChevronDown
                  strokeWidth={2}
                  className={cn("size-4 shrink-0 text-neutral-400 transition-transform", isOpen && "rotate-180", isActiveModule && "text-primary-500")}
                />
              </button>

              {isOpen ? (
                <ul className="pb-2">
                  {lessons.map((lesson, lIdx) => {
                    const isCurrent = lesson._id === currentLessonId;
                    const isPast = mIdx < currentModuleIndex || (isActiveModule && lessons.findIndex((l) => l._id === currentLessonId) > lIdx);
                    return (
                      <li
                        key={lesson._id}
                        className={cn(
                          "mx-2 flex items-center gap-3 rounded-md px-2 py-2.5",
                          isCurrent ? "bg-white shadow-xs border border-primary-100" : "",
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-5 shrink-0 place-items-center rounded-full border",
                            isCurrent
                              ? "border-primary-500 bg-primary-500 text-white"
                              : isPast
                                ? "border-success-500 bg-white text-success-600"
                                : "border-neutral-200 bg-white text-neutral-400",
                          )}
                        >
                          {isPast && !isCurrent ? (
                            <Check strokeWidth={2.5} className="size-3" />
                          ) : isCurrent ? (
                            <Play className="size-3 fill-white" />
                          ) : (
                            <span className="size-1.5 rounded-full bg-current" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <Link
                            href={`/courses/${courseSlug}/${lesson.slug ?? lesson._id}`}
                            className={cn(
                              "block truncate text-body-sm",
                              isCurrent ? "font-semibold text-neutral-900" : "font-normal text-neutral-700 hover:text-primary-500",
                            )}
                          >
                            {lesson.title ?? "Untitled lesson"}
                          </Link>
                          {isCurrent ? (
                            <span className="block text-caption font-medium text-primary-500">Now playing</span>
                          ) : (
                            <span className="block text-caption text-neutral-500">
                              {lesson.durationSeconds ? formatDuration(lesson.durationSeconds) : ""}
                            </span>
                          )}
                        </span>
                        {isCurrent ? (
                          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-500 text-white">
                            <Play className="size-3 fill-white" />
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                  {lessons.length === 0 ? (
                    <li className="px-6 py-2 text-caption text-neutral-500">No lessons</li>
                  ) : null}
                </ul>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

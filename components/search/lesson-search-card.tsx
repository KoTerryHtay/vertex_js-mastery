"use client";

import Link from "next/link";
import { Check, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function LessonSearchCard({
  title,
  description,
  courseName,
  courseIconUrl,
  moduleNumber,
  lessonLabel,
  keyPoints,
  href,
  onOpen,
}: {
  title: string;
  description: string;
  courseName: string;
  courseIconUrl: string | null;
  moduleNumber: number;
  lessonLabel: string;
  keyPoints: string[];
  href: string;
  onOpen?: () => void;
}) {
  return (
    <article className="flex flex-col gap-4 rounded-lg border border-neutral-100 bg-white p-4 shadow-xs sm:flex-row sm:items-stretch">
      {/* Key points panel */}
      <div className="flex w-full shrink-0 flex-col gap-2 rounded-md border border-neutral-100 bg-neutral-50 p-4 sm:w-[220px]">
        <div className="space-y-1.5">
          {(keyPoints.length ? keyPoints.slice(0, 3) : ["Explore this lesson"]).map((kp, i) => (
            <div key={i} className="flex items-start gap-2 text-caption leading-relaxed text-neutral-600">
              <span className="mt-1 size-1 shrink-0 rounded-full bg-neutral-400" />
              <span className="line-clamp-2 flex-1">{kp}</span>
            </div>
          ))}
        </div>
        <span className="mt-auto flex h-6 w-6 items-center justify-center self-end rounded-full border border-neutral-200 bg-white text-neutral-400">
          <Check strokeWidth={2} className="size-3" />
        </span>
      </div>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-caption text-neutral-500">
            {courseIconUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={courseIconUrl} alt="" className="size-4 rounded-xs object-cover" />
            ) : (
              <span className="grid size-4 place-items-center rounded-xs bg-lesson-100 text-[10px] font-bold text-lesson-700">◈</span>
            )}
            <span className="truncate">{courseName}</span>
          </span>
          <Badge variant="lesson" className="shrink-0 rounded-sm px-2 py-0.5 text-[10px] tracking-[0.14em]">
            LESSON
          </Badge>
        </div>

        <h3 className="text-heading-3 font-semibold leading-snug text-neutral-900">
          <Link href={href} onClick={onOpen} className="hover:text-primary-500 hover:underline">
            {title}
          </Link>
        </h3>
        <p className="line-clamp-2 text-body-sm leading-relaxed text-neutral-500">{description}</p>
        <p className="text-caption text-neutral-500">Module {moduleNumber}</p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
          <span className="inline-flex items-center gap-1.5 text-caption text-neutral-500">
            <FileText strokeWidth={1.8} className="size-3.5" />
            {lessonLabel}
          </span>
          <Link
            href={href}
            onClick={onOpen}
            className="inline-flex items-center gap-1 text-body-sm font-medium text-primary-500 transition-colors hover:text-[#ea580c]"
          >
            View lesson
            <span aria-hidden className="grid size-3.5 place-items-center rounded-xs border border-primary-200 text-[10px] leading-none">↗</span>
            <span aria-hidden>›</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

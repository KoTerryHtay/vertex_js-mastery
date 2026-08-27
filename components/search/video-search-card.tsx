"use client";

import Link from "next/link";
import { Clock, FileText, Folder, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function VideoSearchCard({
  title,
  description,
  courseName,
  courseIconUrl,
  lessonLabel,
  moduleTitle,
  thumbnailUrl,
  startSeconds,
  watchHref,
  onOpen,
}: {
  title: string;
  description: string;
  courseName: string;
  courseIconUrl: string | null;
  lessonLabel: string;
  moduleTitle: string;
  thumbnailUrl: string | null;
  startSeconds: number;
  watchHref: string;
  onOpen?: () => void;
}) {
  const ts = formatClock(startSeconds);
  return (
    <article className="flex flex-col gap-4 rounded-lg border border-neutral-100 bg-white p-4 shadow-xs sm:flex-row sm:items-stretch">
      {/* Thumbnail */}
      <Link
        href={watchHref}
        onClick={onOpen}
        className="relative block h-[152px] w-full shrink-0 overflow-hidden rounded-md bg-neutral-900 sm:w-[272px]"
      >
        {thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumbnailUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-neutral-900">
            <span className="text-4xl font-bold tracking-tight text-white/80">N</span>
          </div>
        )}
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid size-10 place-items-center rounded-full bg-white/90 shadow-sm">
            <Play fill="currentColor" strokeWidth={0} className="ml-0.5 size-4 text-neutral-900" />
          </span>
        </span>
        <span className="absolute bottom-2 right-2 rounded-sm bg-black/75 px-1.5 py-0.5 text-caption font-medium text-white">
          {ts}
        </span>
      </Link>

      {/* Right side */}
      <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-caption text-neutral-500">
            {courseIconUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={courseIconUrl} alt="" className="size-4 rounded-xs object-cover" />
            ) : (
              <span className="grid size-4 place-items-center rounded-xs bg-primary-100 text-[10px] font-bold text-primary-500">N</span>
            )}
            <span className="truncate">{courseName}</span>
          </span>
          <Badge variant="video" className="shrink-0 rounded-sm bg-primary-100 px-2 py-0.5 text-[10px] tracking-[0.14em]">
            VIDEO
          </Badge>
        </div>

        <h3 className="text-heading-3 font-semibold leading-snug text-neutral-900">
          <Link href={watchHref} onClick={onOpen} className="hover:text-primary-500 hover:underline">
            {title}
          </Link>
        </h3>
        <p className="line-clamp-2 text-body-sm leading-relaxed text-neutral-500">{description}</p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
          <span className="inline-flex items-center gap-1.5 text-caption text-neutral-500">
            <FileText strokeWidth={1.8} className="size-3.5" />
            {lessonLabel}
            <span aria-hidden className="mx-1 text-neutral-300">·</span>
            <Folder strokeWidth={1.8} className="size-3.5" />
            <span className="truncate">{moduleTitle}</span>
          </span>
          <Link
            href={watchHref}
            onClick={onOpen}
            className="inline-flex items-center gap-1 text-body-sm font-medium text-primary-500 transition-colors hover:text-[#ea580c]"
          >
            <Clock strokeWidth={1.8} className="size-3.5 rounded-full border border-primary-200 p-[1px]" />
            Watch from {ts}
            <span aria-hidden>›</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

function formatClock(s: number): string {
  const sec = Math.max(0, Math.floor(s || 0));
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(m)}:${pad(r)}`;
}

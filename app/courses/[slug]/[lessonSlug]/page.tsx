import { Bell, BarChart3, Bookmark, Clock, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthControls } from "@/components/auth-controls";
import { LessonCompleteButton } from "@/components/lesson/lesson-complete-button";
import { LessonSidebar } from "@/components/lesson/lesson-sidebar";
import { LessonTabs } from "@/components/lesson/lesson-tabs";
import { LessonViewTracker } from "@/components/lesson/lesson-view-tracker";
import { VideoProgressTracker } from "@/components/lesson/video-progress-tracker";
import { LessonVideoPlayer } from "@/components/lesson/video-player";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { formatDuration, formatStudentCount, getLessonBySlug } from "@/lib/sanity/data";
import { urlFor } from "@/lib/sanity/image";
import { parseVideoUrl } from "@/lib/video";

type Params = { slug: string; lessonSlug: string };

export async function generateStaticParams(): Promise<Params[]> {
  try {
    const { client } = await import("@/lib/sanity/client");
    const raw: Array<{ slug: string | null; modules: Array<{ lessons: Array<{ slug: string | null }> | null }> | null }> =
      await client.fetch(
        `*[_type == "course"]{ "slug": slug.current, modules[]{ lessons[]->{ "slug": slug.current } } }`,
      );
    const params: Params[] = [];
    for (const c of raw) {
      if (!c.slug) continue;
      for (const m of c.modules ?? []) {
        for (const l of m.lessons ?? []) {
          if (l.slug) params.push({ slug: c.slug, lessonSlug: l.slug });
        }
      }
    }
    return params;
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  try {
    const { lessonSlug } = await params;
    const data = await getLessonBySlug(lessonSlug);
    if (!data) return { title: "Lesson not found — Vertex" };
    return {
      title: `${data.lesson.title ?? "Lesson"} — Vertex`,
      description: data.lesson.keyPoints?.[0] ?? undefined,
    };
  } catch {
    return { title: "Lesson — Vertex" };
  }
}

function parseStart(searchParams: Record<string, string | string[] | undefined>): number | null {
  const raw = searchParams.t ?? searchParams.start ?? searchParams.s;
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (!v) return null;
  const n = Number(v);
  if (Number.isNaN(n) || n <= 0) return null;
  return Math.floor(n);
}

function plainTextFromNotes(
  notes: Array<{ children?: Array<{ text?: string }> }> | null | undefined,
): string | null {
  if (!notes || notes.length === 0) return null;
  const first = notes[0];
  const text = (first.children ?? []).map((c) => c.text ?? "").join("");
  return text || null;
}

export default async function LessonPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug, lessonSlug } = await params;
  const sp = await searchParams;
  const data = await getLessonBySlug(lessonSlug);
  if (!data) notFound();
  const { lesson, course, placement } = data;

  // Validate course slug matches placement (avoid duplicate URLs)
  if (course && course.slug && course.slug !== slug) {
    // If lesson belongs to different course than URL, 404
    notFound();
  }
  if (!course || !placement) {
    // orphan lesson fallback still renders but without sidebar
    // Do not 404; show notFound if course missing? Keep render with minimal
  }

  const startSeconds = parseStart(sp);
  const posterUrl = lesson.thumbnail ? urlFor(lesson.thumbnail).width(1280).height(720).fit("crop").url() : null;

  const modules = course?.modules ?? [];
  const moduleIndex = placement?.moduleNumber ? placement.moduleNumber - 1 : 0;
  const lessonLabel = placement?.lessonLabel ?? "";
  const moduleTitle = placement?.moduleTitle ?? "";
  const levelLabel = course?.level ? course.level.charAt(0).toUpperCase() + course.level.slice(1) : "Intermediate";
  const durationLabel = lesson.durationSeconds ? formatDuration(lesson.durationSeconds) : "";
  // For display: if lesson duration like 1522s = 25m, design shows 1h 28m — that's lesson-specific
  const studentLabel = lesson.studentCount != null ? `${lesson.studentCount.toLocaleString()} students` : course?.studentCount ? `${formatStudentCount(course.studentCount)} students` : null;

  const overviewText = plainTextFromNotes(lesson.notes as never);
  const prev = placement?.previousLesson ?? null;
  const next = placement?.nextLesson ?? null;

  const courseTitle = course?.title ?? slug;
  const provider = parseVideoUrl(lesson.videoUrl).provider;

  return (
    <div className="flex min-h-dvh flex-col bg-canvas-stripes">
      <LessonViewTracker
        courseSlug={course?.slug ?? slug}
        lessonSlug={lesson.slug ?? lessonSlug}
        lessonTitle={lesson.title ?? null}
        moduleNumber={placement?.moduleNumber ?? null}
        lessonLabel={lessonLabel || null}
        durationSeconds={lesson.durationSeconds ?? null}
        provider={provider}
      />
      <VideoProgressTracker
        courseSlug={course?.slug ?? slug}
        lessonSlug={lesson.slug ?? lessonSlug}
        lessonTitle={lesson.title ?? null}
        provider={provider}
        durationSeconds={lesson.durationSeconds ?? null}
        startSeconds={startSeconds}
      />
      <SiteHeader
        actions={
          <>
            <button
              type="button"
              aria-label="Notifications"
              className="grid size-10 cursor-pointer place-items-center rounded-sm text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
            >
              <Bell strokeWidth={2} className="size-5" />
            </button>
            <AuthControls />
          </>
        }
      />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 border-b border-neutral-100 bg-white lg:w-[300px] lg:border-b-0">
          {course && modules.length > 0 ? (
            <LessonSidebar
              courseSlug={course.slug ?? slug}
              courseTitle={courseTitle}
              modules={
                modules.map((m) => ({
                  _key: m._key,
                  title: m.title ?? null,
                  lessons:
                    (m.lessons ?? []).map((l) => ({
                      _id: l._id,
                      title: l.title ?? null,
                      slug: l.slug ?? null,
                      durationSeconds: l.durationSeconds ?? null,
                    })) ?? null,
                })) as never
              }
              currentLessonId={lesson._id}
              currentModuleIndex={moduleIndex}
            />
          ) : (
            <div className="p-4">
              <Link href={`/courses/${slug}`} className="text-body-sm font-medium text-primary-500 hover:underline">
                ← Back to course
              </Link>
              <p className="mt-4 text-body-sm text-neutral-500">Course not found for this lesson.</p>
            </div>
          )}
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1 bg-[#fbf8f5] px-4 pb-10 pt-4 sm:px-6 lg:bg-[#fbf8f5]">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="text-caption">
            <ol className="flex flex-wrap items-center gap-1.5 text-neutral-500">
              <li>
                <Link href="/courses" className="hover:text-primary-500">
                  All Courses
                </Link>
              </li>
              <li aria-hidden className="text-neutral-300">
                ›
              </li>
              <li>
                <Link href={`/courses/${course?.slug ?? slug}`} className="hover:text-primary-500">
                  {courseTitle}
                </Link>
              </li>
              {moduleTitle ? (
                <>
                  <li aria-hidden className="text-neutral-300">
                    ›
                  </li>
                  <li className="truncate">{moduleTitle}</li>
                </>
              ) : null}
              <li aria-hidden className="text-neutral-300">
                ›
              </li>
              <li aria-current="page" className="font-medium text-neutral-900">
                {lesson.title ?? lessonLabel}
              </li>
            </ol>
          </nav>

          {/* Lesson header */}
          <div className="mt-6">
            {lessonLabel ? (
              <Badge variant="lesson" className="rounded-xs border border-violet-100 bg-[#eceafd] px-2 py-1 text-[10px] tracking-[0.12em] text-[#6c63d9]">
                {lessonLabel.toUpperCase()}
              </Badge>
            ) : null}
            <div className="mt-3 flex items-start justify-between gap-4">
              <h1 className="font-display text-display-2 font-bold tracking-tight text-neutral-900 lg:text-[32px] lg:leading-tight">
                {lesson.title ?? "Untitled lesson"}
              </h1>
              <button
                type="button"
                aria-label="Bookmark lesson"
                className="grid size-9 shrink-0 place-items-center rounded-md border border-neutral-200 bg-white text-neutral-500 transition-colors hover:bg-neutral-50 hover:text-neutral-700"
              >
                <Bookmark strokeWidth={1.8} className="size-4" />
              </button>
            </div>
            {overviewText ? (
              <p className="mt-3 max-w-3xl text-body-sm leading-relaxed text-neutral-500">{overviewText}</p>
            ) : (
              <p className="mt-3 max-w-3xl text-body-sm leading-relaxed text-neutral-500">
                Learn how Next.js handles data fetching and caching in both Server and Client Components.
              </p>
            )}

            <ul className="mt-4 flex flex-wrap items-center gap-4 text-caption text-neutral-500">
              {durationLabel ? (
                <li className="inline-flex items-center gap-1.5">
                  <Clock strokeWidth={1.8} className="size-4" />
                  {durationLabel}
                </li>
              ) : null}
              <li className="inline-flex items-center gap-1.5">
                <BarChart3 strokeWidth={1.8} className="size-4" />
                {levelLabel}
              </li>
              {studentLabel ? (
                <li className="inline-flex items-center gap-1.5">
                  <Users strokeWidth={1.8} className="size-4" />
                  {studentLabel}
                </li>
              ) : null}
            </ul>
          </div>

          {/* Video */}
          <div className="mt-6">
            <LessonVideoPlayer videoUrl={lesson.videoUrl} posterUrl={posterUrl} startSeconds={startSeconds} title={lesson.title} />
          </div>

          {/* Completion */}
          <div className="mt-6 flex items-center gap-3">
            <LessonCompleteButton
              courseSlug={course?.slug ?? slug}
              lessonSlug={lesson.slug ?? lessonSlug}
              moduleNumber={placement?.moduleNumber ?? null}
              durationSeconds={lesson.durationSeconds ?? null}
            />
            <span className="text-caption text-neutral-500">Mark completed to track your progress</span>
          </div>

          {/* Tabs */}
          <LessonTabs
            overviewText={overviewText}
            keyPoints={lesson.keyPoints ?? null}
            proTip={lesson.proTip ?? null}
            resources={lesson.resources as never}
            notes={lesson.notes as never}
          />

          {/* Prev / Next bottom bar */}
          <div className="mt-8 flex flex-col gap-3 border-t border-neutral-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
            {prev ? (
              <Link
                href={`/courses/${course?.slug ?? slug}/${prev.slug}`}
                className="inline-flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-4 py-3 text-left shadow-xs transition-colors hover:bg-neutral-50"
              >
                <span className="grid size-7 place-items-center rounded-full border border-neutral-200 bg-white text-neutral-500">
                  ←
                </span>
                <span>
                  <span className="block text-caption font-medium text-neutral-500">Previous Lesson</span>
                  <span className="block max-w-[180px] truncate text-body-sm font-medium text-neutral-900">{prev.title ?? "Previous"}</span>
                </span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-md border border-neutral-100 bg-neutral-50 px-4 py-3 text-neutral-400">
                <span className="text-caption">Previous Lesson</span>
              </span>
            )}

            {next ? (
              <Link
                href={`/courses/${course?.slug ?? slug}/${next.slug}`}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-primary-500 px-6 py-3 text-body-sm font-medium text-white shadow-xs transition-colors hover:bg-[#ea580c]"
              >
                Next Lesson
                <span aria-hidden>→</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-md border border-neutral-100 bg-neutral-50 px-6 py-3 text-body-sm text-neutral-400">
                Next Lesson
              </span>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

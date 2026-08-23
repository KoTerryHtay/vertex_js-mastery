import { ArrowRight, BarChart3, Bell, Bookmark, Clock, FileText, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthControls } from "@/components/auth-controls";
import { ModuleAccordion } from "@/components/course/module-accordion";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/navigation";
import { ProgressBar } from "@/components/ui/progress-bar";
import { formatDuration, formatStudentCount, getAllCourses, getCourseBySlug, OUTCOME_ICONS } from "@/lib/sanity/data";
import { urlFor } from "@/lib/sanity/image";

type Params = { slug: string };

export async function generateStaticParams(): Promise<Params[]> {
  const courses = await getAllCourses();
  return courses
    .filter((c) => c.slug)
    .map((c) => ({ slug: c.slug as string }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) return { title: "Course not found — Vertex" };
  return {
    title: `${course.title ?? "Course"} — Vertex`,
    description: course.summary ?? undefined,
  };
}

export default async function CoursePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  const modules = course.modules ?? [];
  const moduleCount = modules.length;
  const allLessons = modules.flatMap((m) => m.lessons ?? []);
  const lessonCount = allLessons.length;
  const totalSeconds = allLessons.reduce((sum, l) => sum + (l.durationSeconds ?? 0), 0);
  const durationLabel = formatDuration(totalSeconds);
  const studentLabel = course.studentCount != null ? `${formatStudentCount(course.studentCount)} students` : null;
  const levelLabel = course.level ? course.level.charAt(0).toUpperCase() + course.level.slice(1) : null;

  const firstLesson = allLessons[0] ?? null;
  const continueHref = firstLesson?.slug ? `/courses/${course.slug}/${firstLesson.slug}` : "#course-content";

  const coverUrl = course.coverImage ? urlFor(course.coverImage).width(800).height(800).fit("crop").url() : null;

  const outcomes = course.learningOutcomes ?? [];

  return (
    <div className="flex min-h-dvh flex-col bg-canvas-stripes">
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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-10 sm:px-6">
        {/* Breadcrumb */}
        <nav className="pt-6" aria-label="Breadcrumb">
          <Breadcrumbs
            items={[
              { label: "All Courses", href: "/courses" },
              { label: course.title ?? "Course" },
            ]}
          />
        </nav>

        {/* Hero: cover left, details right */}
        <section className="mt-6 grid gap-8 lg:grid-cols-[340px_1fr] lg:items-start">
          {/* Cover */}
          <div className="overflow-hidden rounded-xl border border-neutral-100 bg-neutral-900 shadow-sm aspect-square lg:aspect-square">
            {coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverUrl}
                alt={course.coverImage?.alt ?? course.title ?? "Course cover"}
                className="h-full w-full object-cover"
                width={680}
                height={680}
              />
            ) : (
              <div className="grid h-full w-full place-items-center bg-neutral-900 text-white">
                <span className="text-7xl font-bold tracking-tight">
                  {(course.title ?? "V").charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="min-w-0 pt-1">
            {course.popular ? (
              <Badge variant="popular" className="rounded-sm px-3 py-1 text-[11px] tracking-[0.14em]">
                Popular
              </Badge>
            ) : null}
            <h1 className="mt-4 font-display text-display-2 font-bold leading-tight tracking-tight text-neutral-900 lg:text-display-1">
              {course.title ?? "Untitled course"}
            </h1>
            {course.summary ? (
              <p className="mt-3 max-w-xl text-body-lg leading-relaxed text-neutral-500">{course.summary}</p>
            ) : null}

            {/* Meta row */}
            <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-caption text-neutral-500">
              {levelLabel ? (
                <li className="inline-flex items-center gap-1.5">
                  <BarChart3 strokeWidth={2} className="size-4" />
                  {levelLabel}
                </li>
              ) : null}
              {durationLabel ? (
                <li className="inline-flex items-center gap-1.5">
                  <Clock strokeWidth={2} className="size-4" />
                  {durationLabel}
                </li>
              ) : null}
              <li className="inline-flex items-center gap-1.5">
                <FileText strokeWidth={2} className="size-4" />
                {moduleCount} modules
              </li>
              {studentLabel ? (
                <li className="inline-flex items-center gap-1.5">
                  <Users strokeWidth={2} className="size-4" />
                  {studentLabel}
                </li>
              ) : null}
              {lessonCount ? (
                <li className="sr-only">{lessonCount} lessons</li>
              ) : null}
            </ul>

            {/* CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={continueHref}
                className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary-500 px-[18px] text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#ea580c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400"
              >
                Continue Learning
                <ArrowRight strokeWidth={2} className="size-4" />
              </Link>
              <button
                type="button"
                className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-900 shadow-xs transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400"
              >
                <Bookmark strokeWidth={2} className="size-4" />
                Bookmark
              </button>
            </div>
          </div>
        </section>

        {/* What you'll learn */}
        {outcomes.length > 0 ? (
          <section className="mt-10 rounded-lg border border-neutral-100 bg-white p-6 shadow-xs sm:p-7" aria-labelledby="what-you-will-learn">
            <h2 id="what-you-will-learn" className="font-display text-xl font-bold tracking-tight text-neutral-900 sm:text-2xl">
              What you&apos;ll learn
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {outcomes.map((outcome) => {
                const Icon = (outcome.iconKey && OUTCOME_ICONS[outcome.iconKey as keyof typeof OUTCOME_ICONS]) ?? OUTCOME_ICONS.layers;
                return (
                  <li
                    key={outcome._key}
                    className="flex gap-4 rounded-md border border-neutral-100 bg-white p-5"
                  >
                    <span aria-hidden className="grid size-10 shrink-0 place-items-center text-primary-500">
                      <Icon strokeWidth={1.6} className="size-7" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-body-sm font-semibold text-neutral-900">{outcome.title}</span>
                      {outcome.description ? (
                        <span className="mt-1 block text-body-sm leading-relaxed text-neutral-500">{outcome.description}</span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {/* Course Content */}
        <section id="course-content" className="mt-8" aria-labelledby="course-content-heading">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="course-content-heading" className="font-display text-xl font-bold tracking-tight text-neutral-900">
              Course Content
            </h2>
            <span className="text-body-sm text-neutral-500">
              {moduleCount} modules &nbsp;•&nbsp; {durationLabel || "—"}
            </span>
          </div>

          <ModuleAccordion
            courseSlug={course.slug ?? slug}
            modules={
              modules.map((m) => ({
                _key: m._key,
                title: m.title ?? null,
                summary: m.summary ?? null,
                lessons:
                  (m.lessons ?? []).map((l) => ({
                    _id: l._id,
                    title: l.title ?? null,
                    slug: l.slug ?? null,
                    durationSeconds: l.durationSeconds ?? null,
                  })) ?? null,
              })) as never
            }
          />
        </section>

        {/* Progress dock */}
        <section
          className="mt-8 flex flex-col gap-4 rounded-lg border border-neutral-100 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
          aria-label="Your progress"
        >
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <div className="shrink-0">
              <p className="text-caption font-medium tracking-wide text-neutral-500">Your Progress</p>
              <p className="mt-0.5 text-body-sm font-medium text-neutral-900">35% complete</p>
            </div>
            <div className="hidden flex-1 sm:block sm:max-w-sm">
              <ProgressBar value={35} label="35% complete" />
            </div>
            <div className="flex flex-1 sm:hidden">
              <ProgressBar value={35} label="35% complete" />
            </div>
          </div>
          <Link
            href={continueHref}
            className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary-500 px-[18px] text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#ea580c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400 sm:w-auto"
          >
            Continue Learning
            <ArrowRight strokeWidth={2} className="size-4" />
          </Link>
        </section>
      </main>

      {/* Bottom equalizer decoration */}
      <div
        aria-hidden
        className="pointer-events-none h-16 w-full bg-gradient-to-t from-primary-100/60 to-transparent"
        style={{
          backgroundImage:
            "linear-gradient(to top, rgb(255 238 229 / 0.9) 0%, transparent 90%), repeating-linear-gradient(to right, rgb(249 115 22 / 0.18) 0 2px, transparent 2px 20px)",
        }}
      />
    </div>
  );
}

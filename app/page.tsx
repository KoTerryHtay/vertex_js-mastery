import { ArrowRight, Bell, Star } from "lucide-react";
import Link from "next/link";
import { AuthControls } from "@/components/auth-controls";
import { HeroSearch } from "@/components/home/hero-search";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCoverTile } from "@/components/course/course-helpers";
import { CourseCard } from "@/components/ui/cards/course-card";
import { formatDuration, getAllCourses } from "@/lib/sanity/data";

export const metadata = {
  description:
    "Vertex understands what you want to learn and finds the exact lessons across all your courses.",
};

export default async function Home() {
  const allCourses = await getAllCourses();
  // Show first 3 courses; fallback to empty array if nothing seeded
  const courses = allCourses.slice(0, 3);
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

      <main className="mx-auto w-full max-w-6xl flex-1">
        {/* Hero */}
        <section className="bg-canvas px-4 pb-16 pt-14 text-center sm:px-6 sm:pb-20 sm:pt-16">
          <Badge variant="video" className="rounded-sm px-3 py-1.5">
            Intelligent Learning
          </Badge>
          <h1 className="mx-auto mt-7 max-w-3xl font-display text-display-1 font-bold text-neutral-900">
            Search your learning in&nbsp;plain English.
          </h1>
          <p className="mx-auto mt-6 max-w-md text-body-lg leading-relaxed text-neutral-500">
            Vertex understands what you want to learn and finds the exact
            lessons across all your courses.
          </p>
          <div className="mt-9 flex justify-center">
            <Button href="/courses">
              Explore Courses
              <ArrowRight strokeWidth={2} className="size-4" />
            </Button>
          </div>
          <div className="mt-12">
            <HeroSearch />
          </div>
        </section>

        {/* All Courses */}
        <section className="bg-white px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-display-2 font-bold text-neutral-900">
              All Courses
            </h2>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 pb-1 text-body-sm font-medium text-primary-500 transition-colors hover:text-primary-600"
            >
              View all courses
              <ArrowRight strokeWidth={2} className="size-4" />
            </Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3 items-stretch">
            {courses.length > 0 ? (
              courses.map((course) => {
                const title = course.title ?? "Untitled";
                const level = course.level
                  ? course.level.charAt(0).toUpperCase() + course.level.slice(1)
                  : "—";
                const tile = getCoverTile(course as never);
                return (
                  <Link
                    key={course._id}
                    href={course.slug ? `/courses/${course.slug}` : "#"}
                    className="flex h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400"
                  >
                    <CourseCard
                      stacked
                      icon={tile.icon}
                      title={title}
                      description={course.summary ?? ""}
                      level={level}
                      duration={formatDuration(course.durationSeconds ?? 0)}
                      modules={course.moduleCount ?? 0}
                      tileClassName={tile.tileClassName}
                      titleClassName="font-display text-xl font-bold tracking-tight"
                      className="w-full"
                    />
                  </Link>
                );
              })
            ) : (
              <p className="col-span-full py-8 text-center text-body-sm text-neutral-500">
                No courses yet. Seed Sanity to see them here.
              </p>
            )}
          </div>
        </section>

        {/* Footer band */}
        <section className="border-t border-neutral-100 bg-white px-4 pt-10 sm:px-6">
          <p className="flex items-center justify-center gap-3 text-body text-neutral-700">
            <Star
              strokeWidth={2}
              aria-hidden
              className="size-5 text-primary-500"
            />
            New courses and lessons added every week.
          </p>
        </section>
      </main>

      <EqualizerArt />
    </div>
  );
}

const EQ_BARS: Array<readonly [number, number, number]> = [
  [0, 90, 90],
  [98, 70, 150],
  [176, 62, 108],
  [246, 84, 192],
  [338, 72, 128],
  [418, 60, 158],
  [486, 92, 118],
  [586, 70, 196],
  [664, 80, 140],
  [752, 68, 104],
  [828, 82, 172],
  [918, 72, 228],
  [998, 80, 138],
  [1086, 70, 188],
  [1164, 82, 118],
  [1254, 90, 178],
  [1352, 88, 96],
];

function EqualizerArt() {
  return (
    <svg
      viewBox="0 0 1440 220"
      preserveAspectRatio="none"
      aria-hidden
      className="h-36 w-full sm:h-52"
    >
      <defs>
        <linearGradient id="eq-bar" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#F97316" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#FDBA74" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FFEEE5" stopOpacity="0" />
        </linearGradient>
        <filter id="eq-soften" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>
      <g fill="url(#eq-bar)" filter="url(#eq-soften)">
        {EQ_BARS.map(([x, w, h], i) => (
          <rect key={i} x={x} y={220 - h} width={w} height={h} rx={4} />
        ))}
      </g>
    </svg>
  );
}

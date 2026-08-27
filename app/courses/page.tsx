import { Bell } from "lucide-react";
import Link from "next/link";
import { AuthControls } from "@/components/auth-controls";
import { CatalogViewTracker } from "@/components/course/catalog-view-tracker";
import { getCoverTile } from "@/components/course/course-helpers";
import { SiteHeader } from "@/components/site-header";
import { CourseCard } from "@/components/ui/cards/course-card";
import { formatDuration, getAllCourses } from "@/lib/sanity/data";

export const metadata = {
  title: "All Courses — Vertex",
  description: "Browse all courses on Vertex.",
};

export default async function CoursesPage() {
  const courses = await getAllCourses();

  return (
    <div className="flex min-h-dvh flex-col bg-canvas-stripes">
      <CatalogViewTracker courseCount={courses.length} />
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-display-2 font-bold tracking-tight text-neutral-900">
              All Courses
            </h1>
            <p className="mt-2 max-w-xl text-body-sm leading-relaxed text-neutral-500">
              Explore the full catalog — all courses are fetched live from Sanity.
            </p>
          </div>
          <p className="text-body-sm text-neutral-500">
            {courses.length} {courses.length === 1 ? "course" : "courses"}
          </p>
        </header>

        {courses.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
            {courses.map((course) => {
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
            })}
          </div>
        ) : (
          <p className="mt-12 text-center text-body-sm text-neutral-500">
            No courses yet. Seed Sanity to see them here.
          </p>
        )}
      </main>
    </div>
  );
}

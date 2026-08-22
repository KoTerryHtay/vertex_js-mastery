import { ArrowRight, Bell, Star, User } from "lucide-react";
import type { ReactNode } from "react";
import { HeroSearch } from "@/components/home/hero-search";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CourseCard } from "@/components/ui/cards/course-card";

export const metadata = {
  description:
    "Vertex understands what you want to learn and finds the exact lessons across all your courses.",
};

interface HomeCourse {
  icon: ReactNode;
  title: string;
  description: string;
  level: string;
  duration: string;
  modules: number;
  tileClassName?: string;
}

const courses: HomeCourse[] = [
  {
    icon: <NextMark />,
    title: "Next.js for Production",
    description: "Build scalable, high-performance web applications with Next.js.",
    level: "Intermediate",
    duration: "18h 24m",
    modules: 12,
  },
  {
    icon: <DockerMark />,
    title: "Docker Essentials",
    description: "Containerize applications and streamline your development workflow.",
    level: "Beginner",
    duration: "10h 12m",
    modules: 8,
    tileClassName: "bg-transparent text-[#1D63ED] [&>svg]:size-7",
  },
  {
    icon: <span className="text-lg font-extrabold tracking-tight">TS</span>,
    title: "TypeScript Deep Dive",
    description: "Go beyond the basics and write safer, more expressive code.",
    level: "Intermediate",
    duration: "14h 36m",
    modules: 10,
    tileClassName: "bg-[#3178C6]",
  },
];

export default function Home() {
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
            {/* Placeholder until Clerk supplies the signed-in user's avatar */}
            <span
              aria-hidden
              className="grid size-9 place-items-center rounded-full bg-primary-100 text-primary-500 [&>svg]:size-4.5"
            >
              <User strokeWidth={2} />
            </span>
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
            Vertex understands what you want to learn and finds the exact lessons
            across all your courses.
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
            <a
              href="/courses"
              className="inline-flex items-center gap-1.5 pb-1 text-body-sm font-medium text-primary-500 transition-colors hover:text-primary-600"
            >
              View all courses
              <ArrowRight strokeWidth={2} className="size-4" />
            </a>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {courses.map((course) => (
              <CourseCard
                key={course.title}
                stacked
                icon={course.icon}
                title={course.title}
                description={course.description}
                level={course.level}
                duration={course.duration}
                modules={course.modules}
                tileClassName={course.tileClassName}
                titleClassName="font-display text-xl font-bold tracking-tight"
              />
            ))}
          </div>
        </section>

        {/* Footer band */}
        <section className="border-t border-neutral-100 bg-white px-4 pt-10 sm:px-6">
          <p className="flex items-center justify-center gap-3 text-body text-neutral-700">
            <Star strokeWidth={2} aria-hidden className="size-5 text-primary-500" />
            New courses and lessons added every week.
          </p>
        </section>
      </main>

      <EqualizerArt />
    </div>
  );
}

function NextMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 17.5v-11m0 0 8 11m0-11v11"
        stroke="currentColor"
        strokeWidth="2.4"
      />
    </svg>
  );
}

function DockerMark() {
  return (
    <svg viewBox="0 0 40 28" fill="currentColor" aria-hidden>
      {/* container boxes on the whale's back */}
      <rect x="17" y="3" width="4" height="4" rx="0.5" />
      <rect x="22" y="3" width="4" height="4" rx="0.5" />
      <rect x="12" y="8" width="4" height="4" rx="0.5" />
      <rect x="17" y="8" width="4" height="4" rx="0.5" />
      <rect x="22" y="8" width="4" height="4" rx="0.5" />
      <rect x="27" y="8" width="4" height="4" rx="0.5" />
      {/* hull + tail fluke */}
      <path d="M5 13.5h28.6l3.9-3v5a3.5 3.5 0 0 1-3.5 3.5H33c-1.6 4.4-7.7 7-15 7-6.9 0-12.4-2.4-13.7-6.2C3.7 17.7 4.2 15 5 13.5Z" />
      {/* ground line */}
      <rect x="2" y="25" width="36" height="1.6" rx="0.8" opacity="0.85" />
    </svg>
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

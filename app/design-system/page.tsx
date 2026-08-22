import {
  Accessibility,
  Bell,
  Bookmark,
  ChartColumn,
  ChevronRight,
  CirclePlay,
  Clock,
  ExternalLink,
  Eye,
  LayoutGrid,
  Search,
  Target,
  User,
} from "lucide-react";
import type { ReactNode } from "react";
import { SiteHeader, VertexMark } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CourseCard } from "@/components/ui/cards/course-card";
import { LessonCard } from "@/components/ui/cards/lesson-card";
import { ResourceCard } from "@/components/ui/cards/resource-card";
import { VideoResultCard } from "@/components/ui/cards/video-result-card";
import { Input, SearchInput } from "@/components/ui/input";
import { Breadcrumbs, Pagination } from "@/components/ui/navigation";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Select } from "@/components/ui/select";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { cn } from "@/lib/cn";

export const metadata = {
  title: "Vertex Design System",
};

const primarySwatches = [
  { name: "Primary 500", hex: "#F97316" },
  { name: "Primary 400", hex: "#FB923C" },
  { name: "Primary 300", hex: "#FDBA74" },
  { name: "Primary 200", hex: "#FED7AA" },
  { name: "Primary 100", hex: "#FFEEE5" },
];

const neutralSwatches = [
  { name: "Neutral 900", hex: "#0F172A" },
  { name: "Neutral 700", hex: "#334155" },
  { name: "Neutral 500", hex: "#64748B" },
  { name: "Neutral 300", hex: "#CBD5E1" },
  { name: "Neutral 200", hex: "#E2E8F0" },
  { name: "Neutral 100", hex: "#F1F5F9" },
  { name: "Neutral 50", hex: "#FAFAFC" },
  { name: "White", hex: "#FFFFFF" },
];

const typeScale = [
  {
    style: "Display 1",
    font: "Playfair Display",
    size: "48 / 56",
    weight: "Bold",
    use: "Page titles",
    className: "font-display text-display-1 font-bold",
  },
  {
    style: "Display 2",
    font: "Playfair Display",
    size: "36 / 44",
    weight: "Bold",
    use: "Section titles",
    className: "font-display text-display-2 font-bold",
  },
  {
    style: "Heading 1",
    font: "Inter",
    size: "28 / 36",
    weight: "Semi Bold",
    use: "Card titles",
    className: "text-heading-1 font-semibold",
  },
  {
    style: "Heading 2",
    font: "Inter",
    size: "22 / 30",
    weight: "Semi Bold",
    use: "Sub section",
    className: "text-heading-2 font-semibold",
  },
  {
    style: "Heading 3",
    font: "Inter",
    size: "18 / 26",
    weight: "Medium",
    use: "Small titles",
    className: "text-heading-3 font-medium",
  },
  {
    style: "Body Large",
    font: "Inter",
    size: "16 / 24",
    weight: "Regular",
    use: "Body copy",
    className: "text-body-lg",
  },
  {
    style: "Body",
    font: "Inter",
    size: "14 / 20",
    weight: "Regular",
    use: "Supporting text",
    className: "text-body-sm",
  },
  {
    style: "Small",
    font: "Inter",
    size: "12 / 16",
    weight: "Regular",
    use: "Captions, meta",
    className: "text-caption",
  },
];

const spacingSteps = [
  { px: 4, rem: "0.25rem" },
  { px: 8, rem: "0.5rem" },
  { px: 12, rem: "0.75rem" },
  { px: 16, rem: "1rem" },
  { px: 24, rem: "1.5rem" },
  { px: 32, rem: "2rem" },
  { px: 40, rem: "2.5rem" },
  { px: 48, rem: "3rem" },
  { px: 64, rem: "4rem" },
];

const radii = [
  { label: "4px (xs)", class: "rounded-xs" },
  { label: "8px (sm)", class: "rounded-sm" },
  { label: "12px (md)", class: "rounded-md" },
  { label: "16px (lg)", class: "rounded-lg" },
  { label: "24px (xl)", class: "rounded-xl" },
  { label: "Full (circle)", class: "rounded-full" },
];

const shadows = [
  { label: "Sm", spec: "0 1px 2px 0 rgb(15 23 42 / 0.05)", class: "shadow-xs" },
  {
    label: "Md",
    spec: "0 4px 12px -2px rgb(15 23 42 / 0.08)",
    class: "shadow-sm",
  },
  {
    label: "Lg",
    spec: "0 12px 24px -6px rgb(15 23 42 / 0.10)",
    class: "shadow-md",
  },
  {
    label: "Xl",
    spec: "0 20px 48px -8px rgb(15 23 42 / 0.12)",
    class: "shadow-lg",
  },
];

const outlineIcons = [
  Bell,
  Search,
  CirclePlay,
  Bookmark,
  ChartColumn,
  Clock,
  User,
  ChevronRight,
];
const filledIcons = [
  { Icon: Bell, props: { fill: "currentColor", strokeWidth: 1 } },
  { Icon: Search, props: { strokeWidth: 2.75 } },
  { Icon: CirclePlay, props: { fill: "currentColor", strokeWidth: 0 } },
  { Icon: Bookmark, props: { fill: "currentColor", strokeWidth: 0 } },
  { Icon: ChartColumn, props: { fill: "currentColor", strokeWidth: 0 } },
  { Icon: Clock, props: { strokeWidth: 2.75 } },
  { Icon: User, props: { fill: "currentColor", strokeWidth: 1 } },
  { Icon: ChevronRight, props: { strokeWidth: 3.25 } },
];

const principles = [
  {
    icon: <Eye strokeWidth={2} />,
    title: "Clarity First",
    text: "Every element should communicate clearly.",
  },
  {
    icon: <LayoutGrid strokeWidth={2} />,
    title: "Consistency",
    text: "Use components and patterns consistently across the platform.",
  },
  {
    icon: <Target strokeWidth={2} />,
    title: "Focus & Calm",
    text: "Remove noise and help learners focus on what matters.",
  },
  {
    icon: <Accessibility strokeWidth={2} />,
    title: "Accessible",
    text: "Design with accessibility and inclusivity in mind.",
  },
];

export default function DesignSystemPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        {/* Hero + 01 Colors */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="flex flex-col justify-between rounded-lg bg-white p-6 shadow-xs sm:p-10 lg:border-0">
            <div>
              <div className="flex items-center gap-2">
                <VertexMark className="size-9" />
                <span className="text-heading-3 font-semibold tracking-tight">
                  Vertex
                </span>
              </div>
              <h1 className="mt-8 font-display text-display-1 font-bold tracking-tight text-neutral-900">
                Design System
              </h1>
              <p className="mt-6 max-w-md text-body-lg leading-relaxed text-neutral-500">
                A unified design language for Vertex learning platform. Clean,
                modern and focused on clarity, consistency and intuitive
                learning experiences.
              </p>
            </div>
            <p className="mt-10 text-caption font-medium tracking-widest text-neutral-500 uppercase">
              Version 1.0 &nbsp;·&nbsp; May 2025
            </p>
          </section>

          <Section number="01" title="Colors" className="bg-white">
            <h3 className="mb-3 text-body-sm font-medium text-neutral-900">
              Primary
            </h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              {primarySwatches.map((swatch) => (
                <Swatch key={swatch.hex} {...swatch} />
              ))}
            </div>
            <h3 className="mt-8 mb-3 text-body-sm font-medium text-neutral-900">
              Neutral
            </h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {neutralSwatches.map((swatch) => (
                <Swatch key={swatch.name} {...swatch} border />
              ))}
            </div>
          </Section>
        </div>

        {/* 02 Typography + 03 Type scale */}
        <div className="grid gap-6 xl:grid-cols-3">
          <Section number="02" title="Typography">
            <TypeSpecimen
              sample="Ag"
              className="font-display text-5xl"
              name="Playfair Display"
              tags={["Elegant", "Readable", "Timeless"]}
            />
            <TypeSpecimen
              sample="Ag"
              className="font-sans text-5xl"
              name="Inter"
              tags={["Clean", "Modern", "Highly legible"]}
            />
          </Section>

          <Section number="03" title="Type Scale" className="xl:col-span-2">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-neutral-100 text-caption tracking-wide text-neutral-500 uppercase">
                  <th scope="col" className="pb-3 pr-4 font-medium">
                    Style
                  </th>
                  <th scope="col" className="pb-3 pr-4 font-medium">
                    Font
                  </th>
                  <th scope="col" className="pb-3 pr-4 font-medium">
                    Size / Line Height
                  </th>
                  <th scope="col" className="pb-3 pr-4 font-medium">
                    Weight
                  </th>
                  <th scope="col" className="pb-3 font-medium">
                    Use
                  </th>
                </tr>
              </thead>
              <tbody>
                {typeScale.map((row) => (
                  <tr
                    key={row.style}
                    className="border-b border-neutral-50 last:border-0"
                  >
                    <td className="py-3 pr-4">
                      <span className={cn("whitespace-nowrap", row.className)}>
                        {row.style}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-body-sm text-neutral-500">
                      {row.font}
                    </td>
                    <td className="py-3 pr-4 text-body-sm text-neutral-500">
                      {row.size}
                    </td>
                    <td className="py-3 pr-4 text-body-sm text-neutral-500">
                      {row.weight}
                    </td>
                    <td className="py-3 text-body-sm text-neutral-500">
                      {row.use}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
        </div>

        {/* 04 Spacing + 05 Radius & Shadows */}
        <div className="grid gap-6 xl:grid-cols-3">
          <Section number="04" title="Spacing System" className="xl:col-span-2">
            <p className="mb-6 text-body-sm text-neutral-500">
              Base unit:{" "}
              <span className="font-medium text-neutral-900">4px</span>
            </p>
            <ul className="flex flex-wrap items-end gap-x-6 gap-y-8 sm:justify-between">
              {spacingSteps.map((step) => (
                <li key={step.px} className="flex flex-col items-center gap-3">
                  <span
                    className="block rounded-xs bg-primary-200"
                    style={{ width: step.px * 1.5, height: step.px }}
                  />
                  <span className="text-center text-caption text-neutral-500">
                    <span className="block font-medium text-neutral-900">
                      {step.px}
                    </span>
                    ({step.rem})
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          <Section number="05" title="Radius & Shadows">
            <h3 className="mb-4 text-body-sm font-medium text-neutral-900">
              Radius
            </h3>
            <ul className="flex flex-wrap gap-x-5 gap-y-6">
              {radii.map((radius) => (
                <li
                  key={radius.label}
                  className="flex flex-col items-center gap-2"
                >
                  <span
                    className={cn(
                      "size-14 border-2 border-neutral-200 bg-neutral-50",
                      radius.class,
                    )}
                  />
                  <span className="text-caption whitespace-nowrap text-neutral-500">
                    {radius.label}
                  </span>
                </li>
              ))}
            </ul>
            <h3 className="mt-8 mb-4 text-body-sm font-medium text-neutral-900">
              Shadows
            </h3>
            <ul className="grid grid-cols-2 gap-4">
              {shadows.map((shadow) => (
                <li
                  key={shadow.label}
                  className={cn("rounded-md bg-white p-4", shadow.class)}
                >
                  <p className="text-body-sm font-semibold text-neutral-900">
                    {shadow.label}
                  </p>
                  <p className="mt-1 text-[10px] leading-snug text-neutral-500">
                    {shadow.spec}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        {/* 06 Icons + 07 Buttons + 08 Inputs */}
        <div className="grid gap-6 xl:grid-cols-3">
          <Section number="06" title="Icons">
            <h3 className="mb-4 text-body-sm font-medium text-neutral-900">
              Outline Style
            </h3>
            <ul className="flex flex-wrap gap-5 text-neutral-900">
              {outlineIcons.map((Icon, index) => (
                <li key={index}>
                  <Icon strokeWidth={2} aria-hidden className="size-6" />
                </li>
              ))}
            </ul>
            <h3 className="mt-8 mb-4 text-body-sm font-medium text-neutral-900">
              Filled Style
            </h3>
            <ul className="flex flex-wrap gap-5 text-neutral-900">
              {filledIcons.map(({ Icon, props }, index) => (
                <li key={index}>
                  <Icon aria-hidden className="size-6" {...props} />
                </li>
              ))}
            </ul>
            <h3 className="mt-8 mb-3 text-body-sm font-medium text-neutral-900">
              Icon Specs
            </h3>
            <ul className="list-disc space-y-1 pl-4 text-caption text-neutral-500 marker:text-neutral-300">
              <li>24x24 grid</li>
              <li>2px stroke width (outline)</li>
              <li>Rounded line caps</li>
              <li>Consistent optical balance</li>
            </ul>
          </Section>

          <Section number="07" title="Buttons">
            <ButtonStates />
            <h3 className="mt-8 mb-3 text-body-sm font-medium text-neutral-900">
              Button Specs
            </h3>
            <ul className="list-disc space-y-1 pl-4 text-caption text-neutral-500 marker:text-neutral-300">
              <li>Height: 44px (default)</li>
              <li>Padding: 0 18px (lg), 0 12px (md)</li>
              <li>Radius: 12px</li>
              <li>Font: Inter Medium (14–16px)</li>
            </ul>
          </Section>

          <Section number="08" title="Inputs">
            <h3 className="mb-4 text-body-sm font-medium text-neutral-900">
              Search / Text Input
            </h3>
            <SearchInput readOnly />
            <Input className="mt-3" placeholder="Enter text..." readOnly />
            <h3 className="mt-8 mb-4 text-body-sm font-medium text-neutral-900">
              Select
            </h3>
            <Select
              aria-label="Sort results"
              defaultValue="most-relevant"
              options={[
                { label: "Most Relevant", value: "most-relevant" },
                { label: "Newest", value: "newest" },
                { label: "Highest Rated", value: "highest-rated" },
              ]}
            />
            <h3 className="mt-8 mb-3 text-body-sm font-medium text-neutral-900">
              Field Specs
            </h3>
            <ul className="list-disc space-y-1 pl-4 text-caption text-neutral-500 marker:text-neutral-300">
              <li>Height: 44px</li>
              <li>Radius: 12px</li>
              <li>Border: 1px solid #E2E8F0</li>
              <li>Padding: 0 16px</li>
              <li>Focus: Border color #FB923C</li>
            </ul>
          </Section>
        </div>

        {/* 09 Badges + 10 Status + 11 Progress */}
        <div className="grid gap-6 xl:grid-cols-3">
          <Section number="09" title="Badges / Tags">
            <div className="space-y-6">
              <BadgeRow label="Video">
                <Badge variant="video">Video</Badge>
              </BadgeRow>
              <BadgeRow label="Lesson">
                <Badge variant="lesson">Lesson</Badge>
              </BadgeRow>
              <BadgeRow label="Popular">
                <Badge variant="popular">Popular</Badge>
              </BadgeRow>
            </div>
          </Section>

          <Section number="10" title="Status / Indicators">
            <div className="flex flex-wrap content-center gap-x-10 gap-y-6">
              <StatusIndicator status="in-progress" />
              <StatusIndicator status="completed" />
              <StatusIndicator status="now-playing" />
              <StatusIndicator status="locked" />
            </div>
          </Section>

          <Section number="11" title="Progress Bar">
            <div className="flex flex-col justify-center py-4">
              <ProgressBar value={35} />
            </div>
          </Section>
        </div>

        {/* 12 Cards */}
        <section aria-labelledby="cards-title">
          <SectionHeading
            number="12"
            title="Cards"
            id="cards-title"
            className="mb-4"
          />
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            <CourseCard
              icon={
                <span aria-hidden className="text-xl leading-none font-bold">
                  N
                </span>
              }
              title="Next.js for Production"
              description="Build scalable, high-performance web applications with Next.js."
              level="Intermediate"
              duration="18h 24m"
              modules={12}
            />
            <VideoResultCard
              title="Data Fetching in Server Components"
              description="Learn how to fetch data on the server using async/await and Next.js best practices."
              lessonLabel="Lesson 5.1"
              timestamp="12:45"
            />
            <LessonCard
              title="Data Fetching & Caching"
              description="Explore different data fetching methods in Next.js and how to cache and revalidate data for optimal performance."
              moduleLabel="Module 5"
            />
            <ResourceCard
              title="Caching and Revalidation Guide"
              description="Deep dive into Next.js caching strategies."
              meta="PDF · 1.2 MB"
            />
          </div>
        </section>

        {/* 13 Navigation */}
        <Section number="13" title="Navigation">
          <div className="grid gap-8 lg:grid-cols-3">
            <div>
              <SubLabel>Site Nav</SubLabel>
              <nav
                aria-label="Design system demo nav"
                className="flex items-center gap-6 pt-1"
              >
                <a
                  href="#"
                  aria-current="page"
                  className="text-body-sm font-medium text-primary-500"
                >
                  Courses
                </a>
                <a
                  href="#"
                  className="text-body-sm font-medium text-neutral-700 transition-colors hover:text-neutral-900"
                >
                  My Learning
                </a>
              </nav>
            </div>
            <div>
              <SubLabel>Breadcrumbs</SubLabel>
              <Breadcrumbs
                items={[
                  { label: "All Courses", href: "#" },
                  { label: "Next.js for Production", href: "#" },
                  { label: "Data Fetching & Caching" },
                ]}
              />
            </div>
            <div>
              <SubLabel>Pagination</SubLabel>
              <Pagination page={1} totalPages={8} hrefFor={() => "#"} />
            </div>
          </div>
        </Section>

        {/* 14 Principles */}
        <Section number="14" title="Principles">
          <ul className="grid gap-8 sm:grid-cols-2 xl:grid-cols-4">
            {principles.map((principle) => (
              <li key={principle.title} className="flex items-start gap-4">
                <span
                  aria-hidden
                  className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-primary-100 text-primary-500 [&_svg]:size-5"
                >
                  {principle.icon}
                </span>
                <div>
                  <h3 className="text-body-sm font-semibold text-neutral-900">
                    {principle.title}
                  </h3>
                  <p className="mt-1 text-caption leading-relaxed text-neutral-500">
                    {principle.text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      </main>
    </div>
  );
}

function Section({
  number,
  title,
  children,
  className,
}: {
  number: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-lg p-6 shadow-xs ring-1 ring-neutral-100 sm:p-8",
        className,
      )}
    >
      <SectionHeading number={number} title={title} className="mb-6" />
      {children}
    </section>
  );
}

function SectionHeading({
  number,
  title,
  id,
  className,
}: {
  number: string;
  title: string;
  id?: string;
  className?: string;
}) {
  return (
    <header className={cn("flex items-baseline gap-3", className)}>
      <span aria-hidden className="text-caption font-semibold text-neutral-900">
        {number}
      </span>
      <h2
        id={id}
        className="text-caption font-semibold tracking-widest text-neutral-900 uppercase"
      >
        {title}
      </h2>
    </header>
  );
}

function Swatch({
  name,
  hex,
  border = false,
}: {
  name: string;
  hex: string;
  border?: boolean;
}) {
  return (
    <li className="space-y-2">
      <span
        aria-hidden
        className="block h-16 rounded-xs"
        style={{
          backgroundColor: hex,
          boxShadow: border ? "inset 0 0 0 1px #E2E8F0" : undefined,
        }}
      />
      <span className="block text-caption font-medium text-neutral-900">
        {name}
      </span>
      <span className="block font-mono text-[11px] text-neutral-500">
        {hex}
      </span>
    </li>
  );
}

function TypeSpecimen({
  sample,
  name,
  tags,
  className,
}: {
  sample: string;
  name: string;
  tags: string[];
  className?: string;
}) {
  return (
    <div className="flex items-center gap-6 not-last:mb-10">
      <span
        aria-hidden
        className={cn("w-20 shrink-0 text-neutral-900", className)}
      >
        {sample}
      </span>
      <div>
        <h3 className="text-heading-3 font-medium text-neutral-900">{name}</h3>
        <p className="mt-1 text-caption text-neutral-500">{tags.join(" · ")}</p>
      </div>
    </div>
  );
}

function BadgeRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-3 text-body-sm font-medium text-neutral-900">{label}</p>
      {children}
    </div>
  );
}

function SubLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 text-caption font-medium tracking-wide text-neutral-500">
      {children}
    </p>
  );
}

function ButtonStates() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-separate border-spacing-y-3 text-left">
        <thead>
          <tr className="text-caption tracking-wide text-neutral-500">
            <th scope="col" className="pb-1 pr-4 font-medium"></th>
            <th scope="col" className="pb-1 pr-4 font-medium">
              Primary
            </th>
            <th scope="col" className="pb-1 pr-4 font-medium">
              Secondary
            </th>
            <th scope="col" className="pb-1 font-medium">
              Tertiary
            </th>
          </tr>
        </thead>
        <tbody className="[&_button]:pointer-events-none">
          <tr>
            <td className="pr-4 align-middle text-caption text-neutral-500">
              Default
            </td>
            <td className="pr-4">
              <Button size="md">Get Started</Button>
            </td>
            <td className="pr-4">
              <Button variant="secondary" size="md">
                Explore Courses
              </Button>
            </td>
            <td>
              <Button variant="tertiary" size="md">
                View Lesson <ExternalLink className="size-4" />
              </Button>
            </td>
          </tr>
          <tr>
            <td className="pr-4 align-middle text-caption text-neutral-500">
              Hover
            </td>
            <td className="pr-4">
              <DemoState className="bg-[#ea580c] text-white">
                Get Started
              </DemoState>
            </td>
            <td className="pr-4">
              <DemoState className="border border-primary-300 bg-primary-100/50 text-neutral-900">
                Explore Courses
              </DemoState>
            </td>
            <td>
              <DemoState className="border border-neutral-200 bg-neutral-50 text-neutral-900">
                View Lesson <ExternalLink className="size-4" />
              </DemoState>
            </td>
          </tr>
          <tr>
            <td className="pr-4 align-middle text-caption text-neutral-500">
              Disabled
            </td>
            <td className="pr-4">
              <DemoState
                disabled
                className="cursor-not-allowed bg-primary-100 text-primary-200"
              >
                Get Started
              </DemoState>
            </td>
            <td className="pr-4">
              <DemoState
                disabled
                className="cursor-not-allowed border border-neutral-100 bg-neutral-50 text-neutral-300"
              >
                Explore Courses
              </DemoState>
            </td>
            <td>
              <DemoState
                disabled
                className="cursor-not-allowed border border-neutral-100 bg-neutral-50 text-neutral-300"
              >
                View Lesson <ExternalLink className="size-4" />
              </DemoState>
            </td>
          </tr>
        </tbody>
      </table>
      <p className="mt-5 mb-2 text-caption font-medium tracking-wide text-neutral-500">
        Text
      </p>
      <div className="flex flex-wrap items-center gap-x-10 gap-y-3">
        <Button variant="text" size="md">
          Watch Video <CirclePlay strokeWidth={2} className="size-4" />
        </Button>
        <DemoState className="text-[#ea580c]">
          Watch Video <CirclePlay strokeWidth={2} className="size-4" />
        </DemoState>
        <DemoState disabled className="cursor-not-allowed text-neutral-300">
          Watch Video <CirclePlay strokeWidth={2} className="size-4" />
        </DemoState>
      </div>
    </div>
  );
}

function DemoState({
  className,
  disabled = false,
  children,
}: {
  className?: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium",
        !disabled && "shadow-xs",
        className,
      )}
    >
      {children}
    </span>
  );
}

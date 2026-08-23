import type { ReactNode } from "react";
import { urlFor } from "@/lib/sanity/image";

export function NextMark() {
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

export function DockerMark() {
  return (
    <svg viewBox="0 0 40 28" fill="currentColor" aria-hidden>
      <rect x="17" y="3" width="4" height="4" rx="0.5" />
      <rect x="22" y="3" width="4" height="4" rx="0.5" />
      <rect x="12" y="8" width="4" height="4" rx="0.5" />
      <rect x="17" y="8" width="4" height="4" rx="0.5" />
      <rect x="22" y="8" width="4" height="4" rx="0.5" />
      <rect x="27" y="8" width="4" height="4" rx="0.5" />
      <path d="M5 13.5h28.6l3.9-3v5a3.5 3.5 0 0 1-3.5 3.5H33c-1.6 4.4-7.7 7-15 7-6.9 0-12.4-2.4-13.7-6.2C3.7 17.7 4.2 15 5 13.5Z" />
      <rect x="2" y="25" width="36" height="1.6" rx="0.8" opacity="0.85" />
    </svg>
  );
}

export function getCoverTile(course: {
  title: string | null;
  coverImage: unknown;
  icon: unknown;
}): { icon: ReactNode; tileClassName?: string } {
  const imageSource =
    (course.icon as unknown) ?? (course.coverImage as unknown);
  if (
    imageSource &&
    typeof imageSource === "object" &&
    "asset" in (imageSource as Record<string, unknown>)
  ) {
    try {
      const url = urlFor(imageSource as never)
        .width(96)
        .height(96)
        .fit("crop")
        .url();
      return {
        // eslint-disable-next-line @next/next/no-img-element
        icon: <img src={url} alt="" className="h-full w-full object-cover" />,
        tileClassName: "bg-white p-0 border border-neutral-100",
      };
    } catch {
      // fall through
    }
  }
  const title = (course.title ?? "V").trim();
  if (/typescript/i.test(title))
    return {
      icon: <span className="text-lg font-extrabold tracking-tight">TS</span>,
      tileClassName: "bg-[#3178C6]",
    };
  if (/next\.js/i.test(title)) return { icon: <NextMark /> };
  if (/docker/i.test(title))
    return {
      icon: <DockerMark />,
      tileClassName: "bg-transparent text-[#1D63ED] [&>svg]:size-7",
    };
  return {
    icon: (
      <span className="text-lg font-extrabold tracking-tight">
        {title.charAt(0).toUpperCase()}
      </span>
    ),
  };
}

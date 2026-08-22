import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant = "video" | "lesson" | "popular";

const variantClasses: Record<BadgeVariant, string> = {
  video: "bg-primary-100 text-primary-500",
  lesson: "bg-lesson-100 text-lesson-700",
  popular: "border border-dashed border-primary-300 bg-white text-primary-500",
};

export function Badge({
  variant = "video",
  children,
  className,
}: {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-xs px-2 py-1 font-sans text-caption font-semibold tracking-widest uppercase",
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

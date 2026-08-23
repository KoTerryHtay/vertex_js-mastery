import { BarChart3, BookOpen, Clock } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";

interface MetaItem {
  icon: ReactNode;
  label: string;
}

export function CourseCard({
  icon,
  title,
  description,
  level,
  duration,
  modules,
  stacked = false,
  tileClassName,
  titleClassName,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  level: string;
  duration: string;
  modules: number;
  /** Stacks the tile above the title (home page) instead of the side-by-side row. */
  stacked?: boolean;
  /** Replaces the default neutral-900 tile treatment (colors/text only). */
  tileClassName?: string;
  /** Added to the title, e.g. the serif display style used on home. */
  titleClassName?: string;
  className?: string;
}) {
  const meta: MetaItem[] = [
    { icon: <BarChart3 strokeWidth={2} />, label: level },
    { icon: <Clock strokeWidth={2} />, label: duration },
    { icon: <BookOpen strokeWidth={2} />, label: `${modules} modules` },
  ];
  const hasCustomBg = tileClassName?.includes("bg-");
  return (
    <Card className={cn("flex h-full flex-col gap-3 p-6", className)}>
      <div
        className={cn(
          "flex gap-4",
          stacked ? "flex-col items-start" : "items-center",
        )}
      >
        <div
          className={cn(
            "flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-sm text-white [&>svg]:size-6",
            hasCustomBg ? "" : "bg-neutral-900",
            tileClassName,
          )}
        >
          {icon}
        </div>
        <h3
          className={cn(
            "text-heading-3 font-semibold text-neutral-900",
            titleClassName,
          )}
        >
          {title}
        </h3>
      </div>
      <p className="text-body-sm leading-relaxed text-neutral-500">
        {description}
      </p>
      <ul className="mt-auto flex items-center gap-5 pt-2">
        {meta.map((item) => (
          <li
            key={item.label}
            className="flex items-center gap-1.5 text-caption text-neutral-500 [&>svg]:size-4"
          >
            {item.icon}
            {item.label}
          </li>
        ))}
      </ul>
    </Card>
  );
}

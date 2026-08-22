import { BarChart3, BookOpen, Clock } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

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
}: {
  icon: ReactNode;
  title: string;
  description: string;
  level: string;
  duration: string;
  modules: number;
}) {
  const meta: MetaItem[] = [
    { icon: <BarChart3 strokeWidth={2} />, label: level },
    { icon: <Clock strokeWidth={2} />, label: duration },
    { icon: <BookOpen strokeWidth={2} />, label: `${modules} modules` },
  ];
  return (
    <Card className="flex flex-col gap-3 p-6">
      <div className="flex items-center gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-neutral-900 text-white [&>svg]:size-6">
          {icon}
        </div>
        <h3 className="text-heading-3 font-semibold text-neutral-900">{title}</h3>
      </div>
      <p className="text-body-sm leading-relaxed text-neutral-500">{description}</p>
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

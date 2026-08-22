import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function LessonCard({
  title,
  description,
  moduleLabel,
}: {
  title: string;
  description: string;
  moduleLabel: string;
}) {
  return (
    <Card className="flex flex-col gap-3 p-6">
      <Badge variant="lesson">Lesson</Badge>
      <h3 className="text-heading-3 font-semibold text-neutral-900">{title}</h3>
      <p className="text-body-sm leading-relaxed text-neutral-500">{description}</p>
      <div className="mt-auto flex items-center justify-between gap-4 pt-2">
        <span className="text-caption text-neutral-500">{moduleLabel}</span>
        <a
          href="#"
          className="inline-flex items-center gap-1.5 text-body-sm font-medium text-primary-500 transition-colors hover:text-[#ea580c]"
        >
          View lesson
          <ExternalLink strokeWidth={2} className="size-4" />
        </a>
      </div>
    </Card>
  );
}

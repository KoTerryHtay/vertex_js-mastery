import { ExternalLink, FileText } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

export function ResourceCard({
  icon = <FileText strokeWidth={2} />,
  title,
  description,
  meta,
  href = "#",
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  meta: string;
  href?: string;
}) {
  return (
    <Card className="relative flex flex-col gap-3 p-6">
      <div className="flex items-center gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-neutral-100 text-neutral-700">
          {icon}
        </div>
        <h3 className="text-heading-3 font-semibold text-neutral-900">{title}</h3>
      </div>
      <p className="text-body-sm leading-relaxed text-neutral-500">{description}</p>
      <div className="mt-auto flex items-center justify-between pt-2">
        <span className="text-caption text-neutral-500">{meta}</span>
      </div>
      <a
        href={href}
        aria-label={`Open ${title}`}
        className="absolute right-5 top-5 text-neutral-500 transition-colors hover:text-primary-500"
      >
        <ExternalLink strokeWidth={2} className="size-4.5" />
      </a>
    </Card>
  );
}

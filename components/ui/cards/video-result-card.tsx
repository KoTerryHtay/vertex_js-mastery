import { Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function VideoResultCard({
  title,
  description,
  lessonLabel,
  timestamp,
  watchFrom,
}: {
  title: string;
  description: string;
  lessonLabel: string;
  timestamp: string;
  watchFrom?: string;
}) {
  const action = watchFrom ?? `Watch from ${timestamp}`;
  return (
    <Card className="flex flex-col gap-3 p-6">
      <Badge variant="video">Video</Badge>
      <h3 className="text-heading-3 font-semibold text-neutral-900">{title}</h3>
      <p className="text-body-sm leading-relaxed text-neutral-500">{description}</p>
      <div className="mt-auto flex items-center justify-between gap-4 pt-2">
        <span className="text-caption text-neutral-500">
          {lessonLabel} · {timestamp}
        </span>
        <Button size="md">
          <Play strokeWidth={0} fill="currentColor" className="size-3.5" />
          {action}
        </Button>
      </div>
    </Card>
  );
}

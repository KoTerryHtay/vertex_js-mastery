import { CircleCheck, CirclePlay, Clock, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type StatusKind = "in-progress" | "completed" | "now-playing" | "locked";

const iconByStatus: Record<StatusKind, ReactNode> = {
  "in-progress": <Clock strokeWidth={2} className="size-4.5 text-primary-500" />,
  completed: <CircleCheck strokeWidth={2} className="size-4.5 text-success-500" />,
  "now-playing": (
    <CirclePlay strokeWidth={0} fill="currentColor" className="size-4.5 text-primary-500" />
  ),
  locked: <Lock strokeWidth={2} className="size-4.5 text-neutral-700" />,
};

const labelClasses: Record<StatusKind, string> = {
  locked: "text-neutral-700",
  "in-progress": "text-neutral-900",
  completed: "text-neutral-900",
  "now-playing": "text-neutral-900",
};

export function StatusIndicator({ status }: { status: StatusKind }) {
  const label =
    status === "in-progress"
      ? "In Progress"
      : status === "completed"
        ? "Completed"
        : status === "now-playing"
          ? "Now Playing"
          : "Locked";
  return (
    <span
      className={cn("inline-flex items-center gap-2 text-body-sm font-medium", labelClasses[status])}
    >
      {iconByStatus[status]}
      {label}
    </span>
  );
}

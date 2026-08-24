import Link from "next/link";
import { Search } from "lucide-react";

export function EmptyState() {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-neutral-100 bg-[#fff7f0] p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#ffeee5] text-primary-500">
          <Search strokeWidth={1.8} className="size-5" />
        </span>
        <div>
          <p className="text-body-sm font-semibold text-neutral-900">Can&apos;t find what you&apos;re looking for?</p>
          <p className="text-caption leading-relaxed text-neutral-500">
            Try different keywords or browse our full course catalog.
          </p>
        </div>
      </div>
      <Link
        href="/courses"
        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-primary-200 bg-white px-4 text-body-sm font-medium text-primary-500 shadow-xs transition-colors hover:bg-primary-100"
      >
        Browse all courses
        <span aria-hidden>→</span>
      </Link>
    </div>
  );
}

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={item.label} className="flex items-center gap-2">
              {isLast ? (
                <span aria-current="page" className="text-body-sm font-medium text-neutral-900">
                  {item.label}
                </span>
              ) : (
                <>
                  <a
                    href={item.href}
                    className="text-body-sm text-neutral-500 transition-colors hover:text-primary-500"
                  >
                    {item.label}
                  </a>
                  <ChevronRight strokeWidth={2} aria-hidden className="size-4 text-neutral-300" />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function Pagination({
  page,
  totalPages,
  hrefFor = (p: number) => `?page=${p}`,
  className,
}: {
  page: number;
  totalPages: number;
  hrefFor?: (page: number) => string;
  className?: string;
}) {
  const numbers = visiblePages(page, totalPages);
  return (
    <nav aria-label="Pagination" className={cn("flex items-center gap-2", className)}>
      <PageLink
        href={hrefFor(Math.max(1, page - 1))}
        disabled={page === 1}
        aria-label="Previous page"
      >
        <ChevronLeft strokeWidth={2} className="size-4" />
      </PageLink>
      {numbers.map((n, index) =>
        n === "…" ? (
          <span key={`ellipsis-${index}`} className="px-1 text-body-sm text-neutral-300">
            …
          </span>
        ) : (
          <PageLink
            key={n}
            href={hrefFor(n)}
            aria-current={n === page ? "page" : undefined}
            active={n === page}
          >
            {n}
          </PageLink>
        ),
      )}
      <PageLink
        href={hrefFor(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        aria-label="Next page"
      >
        <ChevronRight strokeWidth={2} className="size-4" />
      </PageLink>
    </nav>
  );
}

function PageLink({
  href,
  children,
  active = false,
  disabled = false,
  ...aria
}: {
  href: string;
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
} & React.AriaAttributes) {
  const classes = cn(
    "grid size-9 place-items-center rounded-sm border text-body-sm transition-colors",
    active
      ? "border-transparent bg-primary-500 font-medium text-white shadow-xs"
      : disabled
        ? "pointer-events-none border-neutral-100 bg-neutral-50 text-neutral-300"
        : "border-neutral-200 bg-white text-neutral-700 hover:border-primary-300 hover:text-primary-500",
  );
  if (disabled) {
    return (
      <span className={classes} {...aria}>
        {children}
      </span>
    );
  }
  return (
    <a href={href} className={classes} {...aria}>
      {children}
    </a>
  );
}

function visiblePages(current: number, total: number): Array<number | "…"> {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | "…"> = [];
  for (let n = 1; n <= total; n++) {
    if (n === 1 || n === total || Math.abs(n - current) <= 1) {
      pages.push(n);
    } else if (pages[pages.length - 1] !== "…") {
      pages.push("…");
    }
  }
  return pages;
}

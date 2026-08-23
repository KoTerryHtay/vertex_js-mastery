"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const links = [
  { label: "Courses", href: "/courses" },
  { label: "My Learning", href: "/my-learning" },
];

export function VertexMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <path d="M3 6h7.5L16 19.2 21.5 6H29L20.4 27h-8.8L3 6Z" fill="#F97316" />
      <path d="M10.5 6h11l-2.6 6.5h-5.8L10.5 6Z" fill="#FB923C" />
    </svg>
  );
}

export function SiteHeader({ actions }: { actions?: ReactNode }) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2"
            aria-label="Vertex home"
          >
            <VertexMark />
            <span className="text-lg font-bold tracking-tight text-neutral-900">
              Vertex
            </span>
          </Link>
          <nav aria-label="Main">
            <ul className="flex items-center gap-1 sm:gap-2">
              {links.map((link) => {
                const active =
                  pathname === link.href ||
                  pathname.startsWith(`${link.href}/`);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "rounded-sm px-3 py-2 text-body-sm font-medium transition-colors",
                        active
                          ? "bg-primary-100/60 text-primary-500"
                          : "text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900",
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
        {actions ? (
          <div className="flex items-center gap-3">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import posthog from "posthog-js";
import { Input } from "@/components/ui/input";

export function SearchInput({ initialQ }: { initialQ: string }) {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(initialQ);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        const t = e.target as HTMLElement | null;
        const typing =
          t instanceof HTMLInputElement ||
          t instanceof HTMLTextAreaElement ||
          t instanceof HTMLSelectElement ||
          t?.isContentEditable;
        if (typing) return;
        e.preventDefault();
        ref.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = value.trim();
    if (q) {
      const isEmailLike = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q);
      posthog.capture("search_performed", {
        query: isEmailLike ? undefined : q.slice(0, 120),
        query_length: q.length,
        source: "search_input",
        has_email_like: isEmailLike || undefined,
        $current_url: window.location.pathname + window.location.search,
      });
    }
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  }

  return (
    <form onSubmit={onSubmit} role="search" className="w-full">
      <Input
        ref={ref}
        type="search"
        name="q"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoComplete="off"
        aria-label="Ask anything about your learning"
        placeholder="Ask anything about your learning..."
        leadingIcon={<Search strokeWidth={2} className="size-5" />}
        trailingSlot={
          <kbd className="pointer-events-none rounded-xs border border-neutral-200 bg-neutral-50 px-2 py-1 font-sans text-body-sm text-neutral-500">
            ⌘ K
          </kbd>
        }
        className="mx-auto h-14 w-full max-w-2xl rounded-lg shadow-xs sm:h-16 [&>input]:h-full [&>input]:rounded-lg [&>input]:text-body-lg [&>input]:placeholder:text-neutral-400"
      />
    </form>
  );
}

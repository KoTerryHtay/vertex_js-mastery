"use client";

import { useEffect, useRef } from "react";
import { Search } from "lucide-react";
import posthog from "posthog-js";
import { Input } from "@/components/ui/input";

export function HeroSearch() {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        const target = event.target as HTMLElement | null;
        const typing =
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement ||
          target?.isContentEditable;
        if (typing) return;
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const query = inputRef.current?.value?.trim() ?? "";
    if (query) {
      const isEmailLike = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(query);
      posthog.capture("search_performed", {
        query: isEmailLike ? undefined : query.slice(0, 120),
        query_length: query.length,
        source: "hero",
        has_email_like: isEmailLike || undefined,
        $current_url: window.location.pathname + window.location.search,
      });
      // keep legacy name for any existing dashboard
      posthog.capture("search_submitted", {
        query_length: query.length,
      });
    }
    // Allow the native form submit to proceed
    void event;
  }

  return (
    <form action="/search" method="get" role="search" className="w-full" onSubmit={handleSubmit}>
      <Input
        ref={inputRef}
        type="search"
        name="q"
        autoComplete="off"
        aria-label="Ask anything about your learning"
        placeholder="Ask anything about your learning..."
        leadingIcon={<Search strokeWidth={2} className="size-5" />}
        trailingSlot={
          <kbd className="pointer-events-none rounded-xs border border-neutral-200 bg-neutral-50 px-2 py-1 font-sans text-body-sm text-neutral-500">
            ⌘ K
          </kbd>
        }
        className="mx-auto h-14 max-w-2xl rounded-lg shadow-xs sm:h-16 [&>input]:h-full [&>input]:rounded-lg [&>input]:text-body-lg [&>input]:placeholder:text-neutral-400"
      />
    </form>
  );
}

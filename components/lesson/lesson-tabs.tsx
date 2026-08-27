"use client";

import { Check, FileText, Lightbulb } from "lucide-react";
import { useState, type ReactNode } from "react";

type LessonNotesBlock = {
  _key: string;
  _type: string;
  children?: Array<{ _key: string; _type: string; text?: string; marks?: string[] }>;
  style?: string;
  listItem?: string;
  markDefs?: Array<{ _key: string; _type: string; href?: string }>;
};

function PortableTextLite({ blocks }: { blocks: LessonNotesBlock[] | null | undefined }) {
  if (!blocks || blocks.length === 0) {
    return <p className="text-body-sm leading-relaxed text-neutral-500">No notes yet.</p>;
  }

  const elements: ReactNode[] = [];
  let listItems: Array<{ key: string; text: string }> = [];
  let listType: "bullet" | "number" | null = null;

  const flushList = () => {
    if (!listType || listItems.length === 0) return;
    const Tag = listType === "bullet" ? "ul" : "ol";
    const marker = listType === "bullet" ? "list-disc" : "list-decimal";
    elements.push(
      <Tag key={`${listType}-${listItems[0].key}`} className={`ml-5 space-y-1 ${marker}`}>
        {listItems.map((item) => (
          <li key={item.key} className="text-body-sm leading-relaxed text-neutral-600">
            {item.text}
          </li>
        ))}
      </Tag>,
    );
    listItems = [];
    listType = null;
  };

  for (const block of blocks) {
    if (block._type !== "block") continue;
    const text = (block.children ?? []).map((c) => c.text ?? "").join("");
    if (!text.trim()) continue;

    if (block.listItem === "bullet" || block.listItem === "number") {
      if (listType && listType !== block.listItem) flushList();
      listType = block.listItem;
      listItems.push({ key: block._key, text });
      continue;
    }

    flushList();

    if (block.style === "h2") {
      elements.push(
        <h3 key={block._key} className="font-display text-lg font-semibold text-neutral-900">
          {text}
        </h3>,
      );
    } else if (block.style === "h3") {
      elements.push(
        <h4 key={block._key} className="text-body-sm font-semibold text-neutral-900">
          {text}
        </h4>,
      );
    } else {
      elements.push(
        <p key={block._key} className="text-body-sm leading-relaxed text-neutral-600">
          {text}
        </p>,
      );
    }
  }

  flushList();

  return <div className="space-y-3">{elements}</div>;
}

export function LessonTabs({
  overviewText,
  keyPoints,
  proTip,
  resources,
  notes,
}: {
  overviewText?: string | null;
  keyPoints?: Array<string> | null;
  proTip?: string | null;
  resources?: Array<{ _key: string; type: string | null; title: string | null; description: string | null; url: string | null }> | null;
  notes?: LessonNotesBlock[] | null;
}) {
  const [tab, setTab] = useState<"content" | "notes">("content");

  return (
    <div className="mt-6">
      <div className="border-b border-neutral-100">
        <div className="flex gap-6" role="tablist" aria-label="Lesson tabs">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "content"}
            onClick={() => setTab("content")}
            className={`relative -mb-px cursor-pointer border-b-2 py-3 text-body-sm font-medium transition-colors ${
              tab === "content"
                ? "border-primary-500 text-primary-500"
                : "border-transparent text-neutral-500 hover:text-neutral-700"
            }`}
          >
            Lesson Content
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "notes"}
            onClick={() => setTab("notes")}
            className={`relative -mb-px cursor-pointer border-b-2 py-3 text-body-sm font-medium transition-colors ${
              tab === "notes"
                ? "border-primary-500 text-primary-500"
                : "border-transparent text-neutral-500 hover:text-neutral-700"
            }`}
          >
            Notes
          </button>
        </div>
      </div>

      <div className="py-6">
        {tab === "content" ? (
          <div className="space-y-8">
            {/* Overview */}
            <section>
              <h2 className="font-display text-lg font-bold text-neutral-900">Overview</h2>
              <p className="mt-3 max-w-3xl text-body-sm leading-relaxed text-neutral-500">
                {overviewText ??
                  "In this lesson, you'll learn how Next.js handles data fetching and caching in both Server and Client Components. We'll explore different caching strategies and revalidation techniques to build fast and scalable applications."}
              </p>
            </section>

            <hr className="border-neutral-100" />

            {/* In this lesson you will */}
            <section>
              <h3 className="text-body-sm font-semibold text-neutral-900">In this lesson you will:</h3>
              <ul className="mt-4 space-y-3">
                {(keyPoints ?? []).length > 0 ? (
                  (keyPoints ?? []).map((kp, i) => (
                    <li key={i} className="flex gap-3 text-body-sm leading-relaxed text-neutral-600">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-primary-200 bg-primary-50 text-primary-500">
                        <Check strokeWidth={2.5} className="size-3" />
                      </span>
                      {kp}
                    </li>
                  ))
                ) : (
                  <>
                    <li className="flex gap-3 text-body-sm text-neutral-600">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-primary-200 bg-primary-50 text-primary-500">
                        <Check strokeWidth={2.5} className="size-3" />
                      </span>
                      Understand the different data fetching methods in Next.js
                    </li>
                    <li className="flex gap-3 text-body-sm text-neutral-600">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-primary-200 bg-primary-50 text-primary-500">
                        <Check strokeWidth={2.5} className="size-3" />
                      </span>
                      Learn how caching works in Server Components
                    </li>
                  </>
                )}
              </ul>
            </section>

            {/* Pro Tip */}
            {proTip ? (
              <div className="rounded-lg border border-[#f3e6dc] bg-[#fdf6f1] p-4">
                <div className="flex gap-3">
                  <span className="grid size-8 shrink-0 place-items-center text-primary-500">
                    <Lightbulb strokeWidth={1.8} className="size-6" />
                  </span>
                  <div>
                    <p className="text-body-sm font-semibold text-neutral-900">Pro Tip</p>
                    <p className="mt-1 text-body-sm leading-relaxed text-neutral-500">{proTip}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-[#f3e6dc] bg-[#fdf6f1] p-4">
                <div className="flex gap-3">
                  <span className="grid size-8 shrink-0 place-items-center text-primary-500">
                    <Lightbulb strokeWidth={1.8} className="size-6" />
                  </span>
                  <div>
                    <p className="text-body-sm font-semibold text-neutral-900">Pro Tip</p>
                    <p className="mt-1 text-body-sm leading-relaxed text-neutral-500">
                      Use caching and revalidation wisely to ensure your app stays fast and data remains fresh without unnecessary requests.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <hr className="border-neutral-100" />

            {/* Resources */}
            <section>
              <h3 className="text-body-sm font-semibold text-neutral-900">Resources</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {(resources ?? []).length > 0 ? (
                  (resources ?? []).slice(0, 3).map((r) => (
                    <a
                      key={r._key}
                      href={r.url ?? "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-neutral-100 bg-white p-4 shadow-xs transition-colors hover:border-primary-200 hover:bg-primary-50/30"
                    >
                      <div className="flex gap-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary-50 text-primary-500">
                          <FileText strokeWidth={1.8} className="size-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-caption font-semibold leading-tight text-neutral-900">{r.title ?? "Resource"}</span>
                          {r.description ? (
                            <span className="mt-1 block text-caption leading-relaxed text-neutral-500">{r.description}</span>
                          ) : null}
                        </span>
                      </div>
                    </a>
                  ))
                ) : (
                  <>
                    <div className="rounded-lg border border-neutral-100 bg-white p-4">
                      <p className="text-caption font-semibold text-neutral-900">Next.js Data Fetching Documentation</p>
                      <p className="mt-1 text-caption text-neutral-500">Official Next.js docs on data fetching methods.</p>
                    </div>
                    <div className="rounded-lg border border-neutral-100 bg-white p-4">
                      <p className="text-caption font-semibold text-neutral-900">Caching and Revalidation Guide</p>
                      <p className="mt-1 text-caption text-neutral-500">Deep dive into Next.js caching strategies.</p>
                    </div>
                    <div className="rounded-lg border border-neutral-100 bg-white p-4">
                      <p className="text-caption font-semibold text-neutral-900">Example Repository</p>
                      <p className="mt-1 text-caption text-neutral-500">Explore the source code for this lesson.</p>
                    </div>
                  </>
                )}
              </div>
            </section>
          </div>
        ) : (
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-900">Notes</h2>
            <div className="mt-4 rounded-lg border border-neutral-100 bg-white p-5">
              <PortableTextLite blocks={notes as never} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

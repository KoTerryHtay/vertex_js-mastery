import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="font-display text-display-2 font-bold tracking-tight text-neutral-900">Lesson not found</h1>
      <p className="mt-3 max-w-md text-body-sm leading-relaxed text-neutral-500">
        This lesson does not exist or the link is incorrect. Check the course page for available lessons.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/courses"
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary-500 px-5 text-body-sm font-medium text-white shadow-xs hover:bg-[#ea580c]"
        >
          Browse courses
        </Link>
        <Link
          href="/"
          className="inline-flex h-10 items-center justify-center rounded-md border border-neutral-200 bg-white px-5 text-body-sm font-medium text-neutral-700 hover:bg-neutral-50"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

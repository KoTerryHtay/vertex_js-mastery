import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="font-display text-display-2 font-bold text-neutral-900">Course not found</h1>
      <p className="mt-3 max-w-md text-body-sm text-neutral-500">
        We couldn&apos;t find that course. It may have been moved or the link is incorrect.
      </p>
      <Link
        href="/courses"
        className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary-500 px-5 text-sm font-medium text-white hover:bg-[#ea580c]"
      >
        Browse all courses
      </Link>
    </div>
  );
}

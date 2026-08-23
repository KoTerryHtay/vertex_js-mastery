export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-6xl animate-pulse px-4 py-8 sm:px-6">
      <div className="h-4 w-48 rounded bg-neutral-100" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[340px_1fr]">
        <div className="aspect-square rounded-xl bg-neutral-100" />
        <div className="space-y-4 pt-2">
          <div className="h-6 w-20 rounded bg-neutral-100" />
          <div className="h-8 w-3/4 rounded bg-neutral-100" />
          <div className="h-4 w-full rounded bg-neutral-100" />
          <div className="h-4 w-2/3 rounded bg-neutral-100" />
        </div>
      </div>
    </div>
  );
}

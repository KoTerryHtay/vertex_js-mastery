"use client";

import { buildEmbedUrl } from "@/lib/video";

export function LessonVideoPlayer({
  videoUrl,
  posterUrl,
  startSeconds,
  title,
}: {
  videoUrl: string | null | undefined;
  posterUrl?: string | null;
  startSeconds?: number | null;
  title?: string | null;
}) {
  const embedUrl = buildEmbedUrl(videoUrl, startSeconds);

  if (!videoUrl || !embedUrl) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-xl border border-neutral-100 bg-neutral-900">
        <div className="grid h-full w-full place-items-center p-8 text-center">
          <span className="text-6xl font-bold tracking-tight text-white/90">N</span>
          {posterUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={posterUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
          ) : null}
          <p className="absolute bottom-4 text-caption text-white/60">No video available</p>
        </div>
      </div>
    );
  }

  // YouTube requires allow etc.
  return (
    <div className="overflow-hidden rounded-xl border border-neutral-900 bg-black shadow-sm">
      <div className="aspect-video w-full bg-black">
        <iframe
          key={embedUrl}
          src={embedUrl}
          title={title ?? "Lesson video"}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </div>
  );
}

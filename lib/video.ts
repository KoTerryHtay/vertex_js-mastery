export type VideoProvider = "youtube" | "vimeo" | "bunny" | "unknown";

export type ParsedVideo = {
  provider: VideoProvider;
  id: string | null;
  watchUrl: string;
};

function extractYouTubeId(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      return u.pathname.slice(1).split("/")[0] || null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      const v = u.searchParams.get("v");
      if (v) return v;
      // /embed/ID or /shorts/ID
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts") return parts[1] ?? null;
    }
    if (host === "youtube-nocookie.com") {
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed") return parts[1] ?? null;
    }
    return null;
  } catch {
    return null;
  }
}

function extractVimeoId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("vimeo.com")) {
      const m = u.pathname.match(/\/(\d+)(?:\/|$)/);
      if (m) return m[1];
      // player.vimeo.com/video/ID
      const p2 = u.pathname.match(/\/video\/(\d+)/);
      if (p2) return p2[1];
    }
    return null;
  } catch {
    return null;
  }
}

export function parseVideoUrl(videoUrl: string | null | undefined): ParsedVideo {
  if (!videoUrl) return { provider: "unknown", id: null, watchUrl: "" };
  const yt = extractYouTubeId(videoUrl);
  if (yt) return { provider: "youtube", id: yt, watchUrl: videoUrl };
  const vimeo = extractVimeoId(videoUrl);
  if (vimeo) return { provider: "vimeo", id: vimeo, watchUrl: videoUrl };
  // Bunny: iframe.mediadelivery.net/embed/...  or bunny.net
  if (videoUrl.includes("mediadelivery.net") || videoUrl.includes("bunny.net") || videoUrl.includes("bunnycdn")) {
    return { provider: "bunny", id: videoUrl, watchUrl: videoUrl };
  }
  return { provider: "unknown", id: null, watchUrl: videoUrl };
}

export function buildEmbedUrl(
  videoUrl: string | null | undefined,
  startSeconds?: number | null,
): string | null {
  const parsed = parseVideoUrl(videoUrl);
  const start = startSeconds && startSeconds > 0 ? Math.floor(startSeconds) : 0;

  if (parsed.provider === "youtube" && parsed.id) {
    const base = `https://www.youtube.com/embed/${parsed.id}`;
    const params = new URLSearchParams();
    params.set("rel", "0");
    params.set("modestbranding", "1");
    // enable autoplay when deep-linked? keep muted? Do not autoplay by default
    if (start > 0) params.set("start", String(start));
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  }
  if (parsed.provider === "vimeo" && parsed.id) {
    // Vimeo uses #t=Ns or ?h=...
    if (start > 0) return `https://player.vimeo.com/video/${parsed.id}#t=${start}s`;
    return `https://player.vimeo.com/video/${parsed.id}`;
  }
  if (parsed.provider === "bunny" && parsed.id) {
    // Bunny embed already is an embed URL; append start if needed (player supports ?start)
    try {
      const u = new URL(parsed.id);
      if (start > 0) u.searchParams.set("start", String(start));
      // autoplay false by default
      return u.toString();
    } catch {
      return parsed.id;
    }
  }
  // Fallback: if already an embed URL, return as is with start appended naively
  if (videoUrl && videoUrl.includes("embed")) {
    try {
      const u = new URL(videoUrl);
      if (start > 0 && !u.searchParams.has("start") && !u.searchParams.has("t")) {
        u.searchParams.set("start", String(start));
      }
      return u.toString();
    } catch {
      return videoUrl;
    }
  }
  // Unknown provider: try to return raw url if http
  if (videoUrl && /^https?:\/\//.test(videoUrl)) return videoUrl;
  return null;
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (h > 0) return `${h}:${pad(m)}:${pad(sec)}`;
  return `${m}:${pad(sec)}`;
}

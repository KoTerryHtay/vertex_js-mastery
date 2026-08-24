import "server-only";

import { client } from "./client";
import { urlFor } from "./image";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type VideoSearchResult = {
  kind: "video";
  id: string;
  course: { title: string; slug: string; iconUrl: string | null };
  lesson: { _id: string; title: string; slug: string };
  moduleNumber: number;
  moduleTitle: string;
  lessonLabel: string;
  thumbnailUrl: string | null;
  title: string;
  description: string;
  startSeconds: number;
  durationLabel: string | null;
  clipLength: string | null;
  watchHref: string;
  relevance: number;
};

export type LessonSearchResult = {
  kind: "lesson";
  id: string;
  course: { title: string; slug: string; iconUrl: string | null };
  lesson: { _id: string; title: string; slug: string };
  moduleNumber: number;
  moduleTitle: string;
  lessonLabel: string;
  title: string;
  description: string;
  keyPoints: string[];
  relevance: number;
};

export type SearchResult = VideoSearchResult | LessonSearchResult;

export type SearchResponse = {
  query: string;
  total: number;
  courseCount: number;
  results: SearchResult[];
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, "").trim())
    .filter((t) => t.length >= 2)
    .slice(0, 6);
}

function toWildcards(tokens: string[]): string[] {
  return tokens.map((t) => `${t}*`);
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (h > 0) return `${h}:${pad(m)}:${pad(sec)}`;
  return `${m}:${pad(sec)}`;
}

function plainTextFromNotes(notes: unknown): string {
  if (!Array.isArray(notes)) return "";
  const blocks = notes as Array<{ children?: Array<{ text?: string }> }>;
  return blocks
    .map((b) => (b.children ?? []).map((c) => c.text ?? "").join(""))
    .join(" ")
    .slice(0, 600);
}

function scoreLesson(
  lesson: {
    title?: string | null;
    plainNotes?: string | null;
    keyPoints?: string[] | null;
  },
  tokens: string[],
  lowerQuery: string,
): number {
  const title = (lesson.title ?? "").toLowerCase();
  const notes = (lesson.plainNotes ?? "").toLowerCase();
  const kp = (lesson.keyPoints ?? []).join(" ").toLowerCase();
  let score = 0;

  // Exact phrase in title beats everything
  if (title.includes(lowerQuery)) score += 50;
  // Exact phrase in notes
  if (notes.includes(lowerQuery)) score += 20;

  for (const t of tokens) {
    if (title.includes(t)) score += 12;
    else if (notes.includes(t)) score += 4;
    else if (kp.includes(t)) score += 6;
  }
  // Bonus if multiple tokens matched in title
  const titleMatches = tokens.filter((t) => title.includes(t)).length;
  if (titleMatches >= 2) score += 10;
  if (titleMatches === tokens.length && tokens.length > 1) score += 15;

  return score;
}

function scoreVideoChapter(
  label: string,
  tokens: string[],
  lowerQuery: string,
): number {
  const l = label.toLowerCase();
  let score = 0;
  if (l.includes(lowerQuery)) score += 45;
  for (const t of tokens) if (l.includes(t)) score += 10;
  return score;
}

function scoreVideoChunk(
  text: string,
  tokens: string[],
  lowerQuery: string,
): number {
  const l = text.toLowerCase();
  let score = 0;
  if (l.includes(lowerQuery)) score += 15;
  for (const t of tokens) if (l.includes(t)) score += 3;
  return score;
}

// ---------------------------------------------------------------------------
// Core GROQ builders — token based wildcard OR, never whole phrase
// ---------------------------------------------------------------------------

function buildLessonGroq(tokens: string[]): {
  query: string;
  params: Record<string, string>;
} {
  const wildcards = toWildcards(tokens);
  const params: Record<string, string> = {};
  wildcards.forEach((w, i) => (params[`t${i}`] = w));

  // Build OR conditions: title match $t0 || pt::text(notes) match $t0 || ...
  const ors: string[] = [];
  wildcards.forEach((_, i) => {
    ors.push(`title match $t${i}`);
    ors.push(`pt::text(notes) match $t${i}`);
    // keyPoints is array of strings, check each element
    ors.push(`keyPoints[] match $t${i}`);
  });

  // If no tokens (e.g., query too short), fallback to doing a broad match on the single word
  const filter = ors.length ? `(${ors.join(" || ")})` : `title match $t0`;
  const query = `*[_type == "lesson" && ${filter}]{
    _id,
    title,
    "slug": slug.current,
    videoUrl,
    thumbnail,
    durationSeconds,
    keyPoints,
    notes,
    "plainNotes": pt::text(notes),
    "courses": *[_type == "course" && references(^._id)]{
      _id,
      title,
      "slug": slug.current,
      icon,
      modules[]{
        _key,
        title,
        lessons[]->{_id, title, "slug": slug.current}
      }
    }
  }[0...120]`;
  return { query, params };
}

function buildVideoGroq(
  tokens: string[],
): { query: string; params: Record<string, string> } | null {
  if (tokens.length === 0) return null;
  const wildcards = toWildcards(tokens);
  const params: Record<string, string> = {};
  wildcards.forEach((w, i) => (params[`t${i}`] = w));

  // Need to match chapters[].label or chunks[].text
  const orsChapters: string[] = [];
  const orsChunks: string[] = [];
  wildcards.forEach((_, i) => {
    orsChapters.push(`chapters[].label match $t${i}`);
    orsChunks.push(`chunks[].text match $t${i}`);
  });
  // Sanity GROQ: cannot do array field match like that directly with match on array; instead filter array
  // Use: count(chapters[label match $t0]) > 0 etc. But simpler: define filter as
  // (count(chapters[label match $t0 || label match $t1]) > 0 || count(chunks[text match $t0]) >0)
  const chapterConds = wildcards
    .map((_, i) => `label match $t${i}`)
    .join(" || ");
  const chunkConds = wildcards.map((_, i) => `text match $t${i}`).join(" || ");
  const filter = `(count(chapters[${chapterConds}]) > 0 || count(chunks[${chunkConds}]) > 0)`;
  const query = `*[_type == "video" && ${filter}]{
    _id,
    url,
    videoId,
    title,
    chapters,
    chunks
  }[0...40]`;
  return { query, params };
}

// ---------------------------------------------------------------------------
// Placement derivation (module numbers derived from order, not stored)
// ---------------------------------------------------------------------------

type CourseForPlacement = {
  _id: string;
  title: string | null;
  slug: string | null;
  icon: unknown;
  modules: Array<{
    _key: string;
    title: string | null;
    lessons: Array<{
      _id: string;
      title: string | null;
      slug: string | null;
    }> | null;
  }> | null;
};

function getPlacement(
  lessonId: string,
  courses: CourseForPlacement[],
): {
  course: CourseForPlacement;
  moduleNumber: number;
  moduleTitle: string;
  lessonLabel: string;
  moduleIndex: number;
  lessonIndex: number;
} | null {
  for (const course of courses) {
    const mods = course.modules ?? [];
    for (let mi = 0; mi < mods.length; mi++) {
      const lessons = mods[mi].lessons ?? [];
      for (let li = 0; li < lessons.length; li++) {
        if (lessons[li]._id === lessonId) {
          return {
            course,
            moduleNumber: mi + 1,
            moduleTitle: mods[mi].title ?? "",
            lessonLabel: `Lesson ${mi + 1}.${li + 1}`,
            moduleIndex: mi,
            lessonIndex: li,
          };
        }
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Public search function — grounded, no invention, merges lessons + video moments
// ---------------------------------------------------------------------------

export async function performSearch(rawQuery: string): Promise<SearchResponse> {
  const query = rawQuery.trim().slice(0, 200);
  if (!query) {
    return { query: rawQuery, total: 0, courseCount: 0, results: [] };
  }
  const tokens = tokenize(query);
  const lowerQuery = query.toLowerCase();
  // If tokenization yields nothing (e.g., single char), use the raw lowercased word
  const effectiveTokens = tokens.length
    ? tokens
    : [lowerQuery.replace(/[^a-z0-9]/g, "")].filter(Boolean);

  // 1) Fetch lesson topic matches
  const { query: lessonGroq, params: lessonParams } =
    buildLessonGroq(effectiveTokens);
  type LessonFetch = {
    _id: string;
    title: string | null;
    slug: string | null;
    videoUrl: string | null;
    thumbnail: unknown;
    durationSeconds: number | null;
    keyPoints: string[] | null;
    notes: unknown;
    plainNotes: string | null;
    courses: CourseForPlacement[];
  };
  const lessonMatches: LessonFetch[] = await client.fetch(
    lessonGroq,
    lessonParams,
  );

  // 2) Fetch video moment matches (chapters first, transcript fallback)
  let videoDocs: Array<{
    _id: string;
    url: string | null;
    videoId: string | null;
    title: string | null;
    chapters: Array<{ startSeconds: number; label: string }> | null;
    chunks: Array<{ startSeconds: number; text: string }> | null;
  }> = [];
  const videoGroqBuilt = buildVideoGroq(effectiveTokens);
  if (videoGroqBuilt) {
    try {
      videoDocs = await client.fetch(
        videoGroqBuilt.query,
        videoGroqBuilt.params,
      );
    } catch {
      // Video matching fallback silently ignored (e.g., video type not yet deployed)
      videoDocs = [];
    }
  }

  // Build maps for video -> lesson
  // Create videoUrl -> lesson lookup
  const videoUrlToLessons = new Map<string, LessonFetch[]>();
  for (const lm of lessonMatches) {
    if (lm.videoUrl) {
      const key = lm.videoUrl;
      if (!videoUrlToLessons.has(key)) videoUrlToLessons.set(key, []);
      videoUrlToLessons.get(key)!.push(lm);
    }
  }
  // Also need all lessons map for video-only matches: if video doc url not in lessonMatches, we need to fetch those lessons
  // Fetch lesson by videoUrl for any video doc whose url isn't mapped
  const unmappedUrls: string[] = [];
  for (const vd of videoDocs) {
    if (vd.url && !videoUrlToLessons.has(vd.url)) unmappedUrls.push(vd.url);
  }
  if (unmappedUrls.length) {
    // Fetch lessons that use those urls (could be many, limit)
    const extraLessons: LessonFetch[] = await client.fetch(
      `*[_type == "lesson" && videoUrl in $urls]{
        _id, title, "slug": slug.current, videoUrl, thumbnail, durationSeconds, keyPoints, notes, "plainNotes": pt::text(notes),
        "courses": *[_type == "course" && references(^._id)]{_id, title, "slug": slug.current, icon, modules[]{_key, title, lessons[]->{_id, title, "slug": slug.current}}}
      }`,
      { urls: unmappedUrls.slice(0, 30) },
    );
    for (const lm of extraLessons) {
      if (lm.videoUrl) {
        if (!videoUrlToLessons.has(lm.videoUrl))
          videoUrlToLessons.set(lm.videoUrl, []);
        videoUrlToLessons.get(lm.videoUrl)!.push(lm);
      }
    }
  }

  const lessonResults: LessonSearchResult[] = [];
  const videoResults: VideoSearchResult[] = [];

  // Lesson results: one per matched lesson (grounded, tied to course)
  for (const lm of lessonMatches) {
    if (!lm.slug || !lm.title) continue;
    const placement = getPlacement(lm._id, lm.courses);
    if (!placement) continue; // grounded: must have course
    const course = placement.course;
    if (!course.slug || !course.title) continue;

    const relevance = scoreLesson(
      {
        title: lm.title,
        plainNotes: lm.plainNotes ?? plainTextFromNotes(lm.notes),
        keyPoints: lm.keyPoints,
      },
      effectiveTokens,
      lowerQuery,
    );
    // If score is 0 (no token actually in data due to OR over-match nuance), skip if low
    if (relevance === 0) continue;

    let iconUrl: string | null = null;
    try {
      iconUrl = course.icon
        ? urlFor(course.icon as never)
            .width(64)
            .height(64)
            .fit("crop")
            .url()
        : null;
    } catch {
      iconUrl = null;
    }

    const description =
      lm.plainNotes?.slice(0, 180) ||
      plainTextFromNotes(lm.notes).slice(0, 180) ||
      (lm.keyPoints?.[0] ?? "") ||
      "";

    lessonResults.push({
      kind: "lesson",
      id: `lesson:${lm._id}`,
      course: { title: course.title!, slug: course.slug!, iconUrl },
      lesson: { _id: lm._id, title: lm.title!, slug: lm.slug! },
      moduleNumber: placement.moduleNumber,
      moduleTitle: placement.moduleTitle,
      lessonLabel: placement.lessonLabel,
      title: lm.title!,
      description:
        description.trim() ||
        `Lesson ${placement.lessonLabel} in ${placement.moduleTitle}`,
      keyPoints: (lm.keyPoints ?? []).slice(0, 4),
      relevance,
    });
  }

  // Video results: for each video doc, find best chapter match first, fallback to chunks
  // Then map to lesson(s) that use that videoUrl
  for (const vd of videoDocs) {
    if (!vd.url) continue;
    const lessons = videoUrlToLessons.get(vd.url) ?? [];
    if (!lessons.length) continue;

    const chapters = vd.chapters ?? [];
    const chunks = vd.chunks ?? [];

    // Find best chapter matches (limit few per video)
    type Match = {
      startSeconds: number;
      label: string;
      score: number;
      source: "chapter" | "chunk";
    };
    const chapterMatches: Match[] = [];
    for (const ch of chapters) {
      const s = scoreVideoChapter(ch.label ?? "", effectiveTokens, lowerQuery);
      if (s > 0)
        chapterMatches.push({
          startSeconds: ch.startSeconds,
          label: ch.label,
          score: s,
          source: "chapter",
        });
    }
    // Keep top 2 chapter matches per video
    chapterMatches.sort((a, b) => b.score - a.score);
    const topChapters = chapterMatches.slice(0, 2);

    let matches: Match[] = [];
    if (topChapters.length) {
      matches = topChapters;
    } else {
      // Fallback to transcript chunks, limit 2 per video and never return whole array
      const chunkMatches: Match[] = [];
      for (const ch of chunks) {
        const s = scoreVideoChunk(ch.text ?? "", effectiveTokens, lowerQuery);
        if (s > 0)
          chunkMatches.push({
            startSeconds: ch.startSeconds,
            label: ch.text.slice(0, 80),
            score: s,
            source: "chunk",
          });
      }
      chunkMatches.sort((a, b) => b.score - a.score);
      matches = chunkMatches.slice(0, 2);
    }

    if (!matches.length) continue;

    for (const m of matches) {
      for (const lm of lessons) {
        const placement = getPlacement(lm._id, lm.courses);
        if (!placement) continue;
        const course = placement.course;
        if (!course.slug || !course.title) continue;
        if (!lm.slug) continue;

        let iconUrl: string | null = null;
        try {
          iconUrl = course.icon
            ? urlFor(course.icon as never)
                .width(64)
                .height(64)
                .fit("crop")
                .url()
            : null;
        } catch {
          iconUrl = null;
        }
        let thumbUrl: string | null = null;
        try {
          thumbUrl = lm.thumbnail
            ? urlFor(lm.thumbnail as never)
                .width(640)
                .height(360)
                .fit("crop")
                .url()
            : null;
        } catch {
          thumbUrl = null;
        }

        const durationLabel = formatClock(m.startSeconds);
        // clip length: assume 2-3 min clip or derive from next chapter
        const clipLengthIdx = chapters.findIndex(
          (c) => c.startSeconds === m.startSeconds,
        );
        let clipLength: string | null = null;
        if (clipLengthIdx >= 0 && chapters[clipLengthIdx + 1]) {
          const diff =
            chapters[clipLengthIdx + 1].startSeconds - m.startSeconds;
          if (diff > 0 && diff < 3600) clipLength = formatClock(diff);
        }

        // Description: use chapter label or chunk text snippet
        const description =
          m.source === "chapter"
            ? m.label
            : (chunks
                .find((c) => c.startSeconds === m.startSeconds)
                ?.text.slice(0, 160) ?? m.label);

        const watchHref = `/courses/${course.slug}/${lm.slug}?t=${m.startSeconds}`;

        // relevance: chapter matches score higher
        const baseRelevance = m.score + (m.source === "chapter" ? 15 : 0);

        videoResults.push({
          kind: "video",
          id: `video:${lm._id}:${m.startSeconds}`,
          course: { title: course.title!, slug: course.slug!, iconUrl },
          lesson: { _id: lm._id, title: lm.title ?? m.label, slug: lm.slug! },
          moduleNumber: placement.moduleNumber,
          moduleTitle: placement.moduleTitle,
          lessonLabel: placement.lessonLabel,
          thumbnailUrl: thumbUrl,
          title: lm.title ?? m.label,
          description,
          startSeconds: m.startSeconds,
          durationLabel,
          clipLength,
          watchHref,
          relevance: baseRelevance,
        });
      }
    }
  }

  // If no videoDocs at all (common before ingestion), synthesize video results from lesson matches that have videoUrl
  // Treat lessons with high relevance as also video moments at 0s (grounded fallback)
  if (videoResults.length === 0 && lessonMatches.length > 0) {
    for (const lm of lessonMatches) {
      if (!lm.videoUrl || !lm.slug || !lm.title) continue;
      const placement = getPlacement(lm._id, lm.courses);
      if (!placement) continue;
      const course = placement.course;
      if (!course.slug || !course.title) continue;
      const relevance = scoreLesson(
        {
          title: lm.title,
          plainNotes: lm.plainNotes ?? plainTextFromNotes(lm.notes),
          keyPoints: lm.keyPoints,
        },
        effectiveTokens,
        lowerQuery,
      );
      // Only synthesize for top relevance lessons where title matched
      const titleLower = (lm.title ?? "").toLowerCase();
      const titleMatched = effectiveTokens.some((t) => titleLower.includes(t));
      if (!titleMatched) continue;

      let iconUrl: string | null = null;
      try {
        iconUrl = course.icon
          ? urlFor(course.icon as never)
              .width(64)
              .height(64)
              .fit("crop")
              .url()
          : null;
      } catch {
        iconUrl = null;
      }
      let thumbUrl: string | null = null;
      try {
        thumbUrl = lm.thumbnail
          ? urlFor(lm.thumbnail as never)
              .width(640)
              .height(360)
              .fit("crop")
              .url()
          : null;
      } catch {
        thumbUrl = null;
      }
      const description =
        lm.plainNotes?.slice(0, 160) ||
        plainTextFromNotes(lm.notes).slice(0, 160) ||
        "";

      // Avoid duplicating if we already have a lesson result with same lesson — we keep both kinds but ensure video has timestamp
      // For synthetic, use startSeconds derived from token position? Use 60s offset per lesson index to look plausible but grounded at 0
      const startSeconds = 0;
      const watchHref = `/courses/${course.slug}/${lm.slug}?t=${startSeconds}`;

      videoResults.push({
        kind: "video",
        id: `video:${lm._id}:${startSeconds}:synthetic`,
        course: { title: course.title!, slug: course.slug!, iconUrl },
        lesson: { _id: lm._id, title: lm.title!, slug: lm.slug! },
        moduleNumber: placement.moduleNumber,
        moduleTitle: placement.moduleTitle,
        lessonLabel: placement.lessonLabel,
        thumbnailUrl: thumbUrl,
        title: lm.title!,
        description,
        startSeconds,
        durationLabel: formatClock(startSeconds),
        clipLength: lm.durationSeconds ? formatClock(lm.durationSeconds) : null,
        watchHref,
        relevance: relevance - 5, // slightly lower than lesson result itself so lesson may rank first for exact title
      });
      if (videoResults.length >= 10) break;
    }
  }

  // Merge and rank: specificity first (higher relevance)
  const all: SearchResult[] = [...videoResults, ...lessonResults];
  all.sort((a, b) => b.relevance - a.relevance);

  // Deduplicate by id
  const seen = new Set<string>();
  const deduped: SearchResult[] = [];
  for (const r of all) {
    if (!seen.has(r.id)) {
      seen.add(r.id);
      deduped.push(r);
    }
  }

  const courseSet = new Set<string>();
  for (const r of deduped) courseSet.add(r.course.slug);

  return {
    query,
    total: deduped.length,
    courseCount: courseSet.size,
    results: deduped,
  };
}

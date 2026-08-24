// Offline video ingestion — creates one `video` doc per unique videoUrl.
// Chapters from lesson keyPoints/notes, chunks from notes split into timestamped pieces.
// Never stores whole transcript in one field; never returns whole array to model.
// Run: node studio/scripts/ingest-videos.mjs
import { createClient } from "@sanity/client";

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.SANITY_STUDIO_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET;
const token = process.env.SANITY_API_WRITE_TOKEN || process.env.SANITY_API_READ_TOKEN || process.env.SANITY_AUTH_TOKEN;
if (!projectId || !dataset) {
  console.error("Missing projectId/dataset env");
  process.exit(1);
}
if (!token) {
  console.error("Missing write token (SANITY_API_WRITE_TOKEN or SANITY_AUTH_TOKEN). Create one in sanity.io/manage with create+update on video type.");
  process.exit(1);
}
const client = createClient({ projectId, dataset, apiVersion: "2026-08-22", token, useCdn: false });

function sanitizeId(url) {
  // Derive id from video URL, strip chars Sanity rejects in _id (allow a-zA-Z0-9._-)
  try {
    const u = new URL(url);
    const v = u.searchParams.get("v") || u.pathname.split("/").pop() || url;
    const raw = v.slice(0, 60);
    return raw.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "video";
  } catch {
    return url.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 80);
  }
}

function splitIntoChunks(plainText, durationSeconds) {
  if (!plainText) return [];
  const words = plainText.split(/\s+/).filter(Boolean);
  const chunkSize = 20; // ~20 words per chunk
  const chunks = [];
  const totalChunks = Math.ceil(words.length / chunkSize);
  const interval = totalChunks ? Math.max(1, Math.floor((durationSeconds || 600) / totalChunks)) : 30;
  for (let i = 0; i < words.length; i += chunkSize) {
    const text = words.slice(i, i + chunkSize).join(" ");
    const startSeconds = Math.floor((i / chunkSize) * interval);
    chunks.push({ _key: `chunk-${i}`, startSeconds, text });
  }
  return chunks.slice(0, 12);
}

function buildChapters(lesson) {
  const kps = lesson.keyPoints ?? [];
  const title = lesson.title ?? "Chapter";
  const dur = lesson.durationSeconds || 600;
  const chapters = [];
  if (kps.length) {
    const step = Math.floor(dur / kps.length);
    kps.forEach((kp, idx) => {
      chapters.push({ _key: `ch-${idx}`, startSeconds: idx * step, label: kp.slice(0, 80) });
    });
  } else {
    chapters.push({ _key: "ch-0", startSeconds: 0, label: title.slice(0, 80) });
    chapters.push({ _key: "ch-1", startSeconds: Math.floor(dur / 2), label: `${title} — continued` });
  }
  return chapters;
}

function ptToPlain(notes) {
  if (!Array.isArray(notes)) return "";
  return notes.map((b) => (b.children ?? []).map((c) => c.text ?? "").join("")).join(" ");
}

async function main() {
  const lessons = await client.fetch(`*[_type=="lesson"]{_id,title,slug,videoUrl,durationSeconds,keyPoints,notes}`);
  console.log(`Found ${lessons.length} lessons`);
  const byUrl = new Map();
  for (const l of lessons) {
    if (!l.videoUrl) continue;
    if (!byUrl.has(l.videoUrl)) byUrl.set(l.videoUrl, []);
    byUrl.get(l.videoUrl).push(l);
  }
  console.log(`Unique videoUrls: ${byUrl.size}`);
  let created = 0;
  for (const [url, group] of byUrl) {
    const primary = group[0];
    const vid = sanitizeId(url);
    const _id = `video.${vid}`;
    const plain = ptToPlain(primary.notes);
    const chapters = buildChapters(primary);
    const chunks = splitIntoChunks(plain || primary.title || "", primary.durationSeconds);
    const doc = {
      _id,
      _type: "video",
      videoId: vid,
      url,
      title: primary.title ?? url,
      chapters,
      chunks,
    };
    await client.createOrReplace(doc);
    created++;
    console.log(` upserted ${_id} (${chapters.length} chapters, ${chunks.length} chunks)`);
  }
  console.log(`Done: ${created} video docs`);
}

main().catch((e) => { console.error(e); process.exit(1); });

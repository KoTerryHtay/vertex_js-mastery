// Offline video ingestion — creates one `video` doc per unique videoUrl.
// Chapters = table of contents (clean labels, matched first).
// Chunks = short timestamped transcript pieces (matched only if no chapter matches).
// Never stores whole transcript in one field; never returns whole array to the model.
// Supports YouTube (real timedtext attempt + synthetic fallback), Vimeo, Bunny.
// Idempotent via createOrReplace; re-running produces same _id docs.
// Run: node studio/scripts/ingest-videos.mjs [--dry-run] [--limit N] [--url <videoUrl>] [--force]
// Env: SANITY_STUDIO_PROJECT_ID / NEXT_PUBLIC_SANITY_PROJECT_ID
//      SANITY_STUDIO_DATASET / NEXT_PUBLIC_SANITY_DATASET
//      SANITY_API_WRITE_TOKEN (preferred, create+update on video) | SANITY_AUTH_TOKEN | SANITY_API_READ_TOKEN (fallback)
// YouTube timedtext fetch is best-effort (often 403 without cookies) — failures degrade silently to synthetic chunks.

import { createClient } from "@sanity/client";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------
// CLI flags
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");
const limitIdx = args.indexOf("--limit");
const LIMIT = limitIdx !== -1 ? parseInt(args[limitIdx + 1], 10) : null;
const urlIdx = args.indexOf("--url");
const FILTER_URL = urlIdx !== -1 ? args[urlIdx + 1] : null;

// ---------------------------------------------------------------------------
// Env & client
// ---------------------------------------------------------------------------
const projectId =
  process.env.SANITY_STUDIO_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset =
  process.env.SANITY_STUDIO_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET;
const token =
  process.env.SANITY_API_WRITE_TOKEN ||
  process.env.SANITY_AUTH_TOKEN ||
  process.env.SANITY_API_READ_TOKEN;

if (!projectId || !dataset) {
  console.error("Missing projectId/dataset env. Set SANITY_STUDIO_PROJECT_ID and SANITY_STUDIO_DATASET (or NEXT_PUBLIC_SANITY_*).");
  process.exit(1);
}
if (!token) {
  console.error(
    "Missing write token. Set SANITY_API_WRITE_TOKEN (or SANITY_AUTH_TOKEN) with create+update on `video` type. Create one at https://sanity.io/manage",
  );
  process.exit(1);
}
if (!DRY_RUN && token === process.env.SANITY_API_READ_TOKEN && !process.env.SANITY_API_WRITE_TOKEN && !process.env.SANITY_AUTH_TOKEN) {
  console.warn("Warning: using SANITY_API_READ_TOKEN for writes — ensure it has create+update on video, otherwise writes will fail.");
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2026-08-22",
  token,
  useCdn: false,
});

// ---------------------------------------------------------------------------
// Provider detection (mirrors lib/video.ts)
// ---------------------------------------------------------------------------
function extractYouTubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      const v = u.searchParams.get("v");
      if (v) return v;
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

function extractVimeoId(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("vimeo.com")) {
      const m = u.pathname.match(/\/(\d+)(?:\/|$)/);
      if (m) return m[1];
      const p2 = u.pathname.match(/\/video\/(\d+)/);
      if (p2) return p2[1];
    }
    return null;
  } catch {
    return null;
  }
}

function detectProvider(url) {
  if (extractYouTubeId(url)) return "youtube";
  if (extractVimeoId(url)) return "vimeo";
  if (url.includes("mediadelivery.net") || url.includes("bunny.net") || url.includes("bunnycdn")) return "bunny";
  return "unknown";
}

function sanitizeId(url) {
  const provider = detectProvider(url);
  let raw = "";
  if (provider === "youtube") raw = extractYouTubeId(url) || "";
  else if (provider === "vimeo") raw = `vimeo-${extractVimeoId(url) || "unknown"}`;
  else if (provider === "bunny") {
    try {
      const u = new URL(url);
      const last = u.pathname.split("/").filter(Boolean).pop() || u.hostname;
      raw = `bunny-${last}`;
    } catch {
      raw = `bunny-${url.slice(0, 30)}`;
    }
  } else {
    try {
      const u = new URL(url);
      raw = u.searchParams.get("v") || u.pathname.split("/").filter(Boolean).pop() || url;
    } catch {
      raw = url;
    }
  }
  const sanitized = raw
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return sanitized || "video";
}

// ---------------------------------------------------------------------------
// Portable Text helpers
// ---------------------------------------------------------------------------
function ptToPlain(notes) {
  if (!Array.isArray(notes)) return "";
  return notes
    .map((b) => (b.children ?? []).map((c) => c.text ?? "").join(""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------------------------------------------------------------------------
// Chunk / chapter builders
// ---------------------------------------------------------------------------
const WORDS_PER_CHUNK = 24;
const MAX_CHUNKS = 40;

function splitIntoChunks(plainText, durationSeconds) {
  if (!plainText) return [];
  const words = plainText.split(/\s+/).filter(Boolean);
  const totalChunks = Math.ceil(words.length / WORDS_PER_CHUNK);
  const interval = totalChunks ? Math.max(1, Math.floor((durationSeconds || 600) / totalChunks)) : 30;
  const chunks = [];
  for (let i = 0, idx = 0; i < words.length; i += WORDS_PER_CHUNK, idx++) {
    const text = words.slice(i, i + WORDS_PER_CHUNK).join(" ");
    const startSeconds = Math.floor(idx * interval);
    // _key must be valid Sanity key: alphanumeric + _-
    chunks.push({ _key: `chunk-${idx}`, startSeconds, text });
  }
  return chunks.slice(0, MAX_CHUNKS);
}

function buildChapters(lesson) {
  const kps = lesson.keyPoints ?? [];
  const title = (lesson.title ?? "Chapter").trim();
  const dur = lesson.durationSeconds || 600;
  const chapters = [];
  if (kps.length) {
    const step = Math.floor(dur / kps.length);
    kps.forEach((kp, idx) => {
      const label = String(kp).slice(0, 80).trim() || `${title} — part ${idx + 1}`;
      chapters.push({ _key: `ch-${idx}`, startSeconds: idx * step, label });
    });
  } else {
    // Fallback: derive from title, ensure two chapters for seek granularity
    chapters.push({ _key: "ch-0", startSeconds: 0, label: title.slice(0, 80) });
    chapters.push({ _key: "ch-1", startSeconds: Math.floor(dur / 2), label: `${title.slice(0, 60)} — continued` });
  }
  // Ensure sorted ascending and unique startSeconds
  chapters.sort((a, b) => a.startSeconds - b.startSeconds);
  return chapters;
}

// ---------------------------------------------------------------------------
// YouTube real ingestion (best-effort, no API key)
// ---------------------------------------------------------------------------
function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ");
}

async function fetchYouTubeTranscript(youtubeId, timeoutMs = 2500) {
  if (!youtubeId) return null;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // Single JSON3 attempt — fastest; XML fallback only if JSON3 empty
    const urls = [
      `https://www.youtube.com/api/timedtext?v=${youtubeId}&lang=en&fmt=json3`,
    ];
    for (const url of urls) {
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          headers: { "User-Agent": "Mozilla/5.0 VertexIngest/1.0" },
        });
        if (!res.ok) continue;
        const text = await res.text();
        if (!text || text.length < 10) continue;

        // JSON3 shape: { events: [{ tStartMs, dDurationMs, segs: [{utf8}] }] }
        if (url.includes("fmt=json3")) {
          try {
            const json = JSON.parse(text);
            const events = json.events ?? [];
            const cues = [];
            for (const ev of events) {
              if (!ev.segs) continue;
              const cueText = ev.segs.map((s) => s.utf8 ?? "").join("").trim();
              if (!cueText) continue;
              const startMs = ev.tStartMs ?? 0;
              cues.push({ startSeconds: Math.floor(startMs / 1000), text: decodeHtmlEntities(cueText) });
            }
            if (cues.length) return cues;
          } catch {
            // fall through to next url
          }
        } else {
          // XML: <text start="0.0" dur="2.5">Hello world</text>
          const regex = /<text[^>]*start="([0-9.]+)"[^>]*>([\s\S]*?)<\/text>/g;
          const cues = [];
          let m;
          while ((m = regex.exec(text)) !== null) {
            const start = parseFloat(m[1]);
            const raw = m[2].replace(/<[^>]+>/g, "").trim();
            const decoded = decodeHtmlEntities(raw);
            if (decoded) cues.push({ startSeconds: Math.floor(start), text: decoded });
          }
          if (cues.length) return cues;
        }
      } catch {
        continue;
      }
    }
    return null;
  } finally {
    clearTimeout(t);
  }
}

function cuesToChunks(cues, maxChunks = MAX_CHUNKS) {
  if (!cues?.length) return [];
  // Merge adjacent cues into ~24-word chunks preserving earliest start
  const allWords = [];
  for (const c of cues) {
    const w = c.text.split(/\s+/).filter(Boolean);
    // tag each word batch with start
    for (let i = 0; i < w.length; i += WORDS_PER_CHUNK) {
      const slice = w.slice(i, i + WORDS_PER_CHUNK);
      const text = slice.join(" ");
      // Use cue start for first word of group, increment slightly for subsequent slices from same cue
      const startSeconds = c.startSeconds + Math.floor((i / WORDS_PER_CHUNK) * 2);
      allWords.push({ startSeconds, text });
    }
  }
  // If still many, merge small adjacent pieces into WORDS_PER_CHUNK chunks
  const merged = [];
  let buf = "";
  let bufStart = allWords[0]?.startSeconds ?? 0;
  for (const item of allWords) {
    const candidate = buf ? `${buf} ${item.text}` : item.text;
    if (candidate.split(/\s+/).length <= WORDS_PER_CHUNK) {
      if (!buf) bufStart = item.startSeconds;
      buf = candidate;
    } else {
      if (buf) merged.push({ _key: `chunk-${merged.length}`, startSeconds: bufStart, text: buf });
      buf = item.text;
      bufStart = item.startSeconds;
    }
    if (merged.length >= maxChunks) break;
  }
  if (buf && merged.length < maxChunks) merged.push({ _key: `chunk-${merged.length}`, startSeconds: bufStart, text: buf });
  // Ensure _key sequence is stable
  return merged.slice(0, maxChunks).map((c, i) => ({ ...c, _key: `chunk-${i}` }));
}

// ---------------------------------------------------------------------------
// videos.json enrichment
// ---------------------------------------------------------------------------
let videosMeta = null;
function loadVideosMeta() {
  const candidates = [
    resolve(__dirname, "../data/videos.json"),
    resolve(__dirname, "../../studio/data/videos.json"),
  ];
  for (const p of candidates) {
    if (existsSync(p)) {
      try {
        const raw = readFileSync(p, "utf-8");
        const json = JSON.parse(raw);
        videosMeta = json;
        // Also build youtubeId -> meta map
        const map = new Map();
        for (const [slug, meta] of Object.entries(json)) {
          if (meta && meta.id) map.set(meta.id, { slug, ...meta });
        }
        return map;
      } catch {
        return new Map();
      }
    }
  }
  return new Map();
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  console.log("Vertex video ingestion — offline pipeline");
  console.log(` Project: ${projectId}  Dataset: ${dataset}  Dry run: ${DRY_RUN ? "yes" : "no"}${LIMIT ? `  Limit: ${LIMIT}` : ""}${FILTER_URL ? `  Filter: ${FILTER_URL}` : ""}`);
  const youtubeMap = loadVideosMeta();
  if (youtubeMap.size) console.log(` Loaded videos.json: ${youtubeMap.size} entries`);

  const lessons = await client.fetch(
    `*[_type=="lesson"]{_id,title,slug,videoUrl,durationSeconds,keyPoints,notes}`,
  );
  console.log(`Found ${lessons.length} lessons`);

  const byUrl = new Map();
  let skippedNoUrl = 0;
  for (const l of lessons) {
    if (!l.videoUrl) { skippedNoUrl++; continue; }
    if (FILTER_URL && l.videoUrl !== FILTER_URL) continue;
    if (!byUrl.has(l.videoUrl)) byUrl.set(l.videoUrl, []);
    byUrl.get(l.videoUrl).push(l);
  }
  if (skippedNoUrl) console.log(`Skipped ${skippedNoUrl} lessons without videoUrl`);
  console.log(`Unique videoUrls: ${byUrl.size}${FILTER_URL ? " (filtered)" : ""}`);

  let entries = Array.from(byUrl.entries());
  if (LIMIT && LIMIT > 0) entries = entries.slice(0, LIMIT);

  let created = 0;
  let failed = 0;
  let syntheticCount = 0;
  let realCount = 0;

  for (const [url, group] of entries) {
    const primary = group[0];
    // Pick primary as lesson with longest notes (richer transcript fallback)
    let best = primary;
    let bestLen = ptToPlain(primary.notes).length;
    for (const g of group) {
      const len = ptToPlain(g.notes).length;
      if (len > bestLen) { best = g; bestLen = len; }
    }
    const provider = detectProvider(url);
    const youtubeId = provider === "youtube" ? extractYouTubeId(url) : null;
    const vid = sanitizeId(url);
    const _id = `video.${vid}`;

    // Duration and title enrichment
    let durationSeconds = best.durationSeconds || 600;
    let title = best.title ?? url;
    if (youtubeId && youtubeMap.has(youtubeId)) {
      const meta = youtubeMap.get(youtubeId);
      if (meta.title) title = meta.title;
      if (meta.duration && !best.durationSeconds) durationSeconds = meta.duration;
    }

    // Build chapters (always from keyPoints/title — clean, per spec)
    const chapters = buildChapters({ ...best, durationSeconds, title });

    // Build chunks: attempt real YouTube transcript, else synthetic
    // Skip network fetch on --dry-run for speed — dry-run uses synthetic only
    let chunks = [];
    let source = "synthetic";
    if (provider === "youtube" && youtubeId && !DRY_RUN) {
      const cues = await fetchYouTubeTranscript(youtubeId).catch(() => null);
      if (cues && cues.length) {
        chunks = cuesToChunks(cues);
        if (chunks.length) {
          source = "real";
          realCount++;
        } else {
          const plain = ptToPlain(best.notes);
          chunks = splitIntoChunks(plain || title || "", durationSeconds);
          syntheticCount++;
        }
      } else {
        const plain = ptToPlain(best.notes);
        chunks = splitIntoChunks(plain || title || "", durationSeconds);
        syntheticCount++;
      }
    } else if (provider === "vimeo" || provider === "bunny" || provider === "unknown") {
      // Vimeo/Bunny require provider-hosted captions; synthetic fallback documented
      const plain = ptToPlain(best.notes);
      chunks = splitIntoChunks(plain || title || "", durationSeconds);
      syntheticCount++;
    } else {
      const plain = ptToPlain(best.notes);
      chunks = splitIntoChunks(plain || title || "", durationSeconds);
      syntheticCount++;
    }

    // Ensure sorted and bounded
    chapters.sort((a, b) => a.startSeconds - b.startSeconds);
    chunks.sort((a, b) => a.startSeconds - b.startSeconds);

    const doc = {
      _id,
      _type: "video",
      videoId: vid,
      url,
      title: String(title).slice(0, 200),
      chapters,
      chunks,
    };

    if (DRY_RUN) {
      console.log(
        ` [dry-run] would upsert ${_id} provider=${provider} source=${source} ${chapters.length} chapters, ${chunks.length} chunks  url=${url}`,
      );
      // Log sample for visibility
      if (chapters.length) console.log(`   chapters[0]: ${chapters[0].startSeconds}s "${chapters[0].label.slice(0, 60)}"`);
      if (chunks.length) console.log(`   chunks[0]: ${chunks[0].startSeconds}s "${chunks[0].text.slice(0, 80)}"`);
      created++;
      continue;
    }

    try {
      await client.createOrReplace(doc);
      created++;
      console.log(` upserted ${_id} provider=${provider} source=${source} (${chapters.length} chapters, ${chunks.length} chunks)  url=${url}`);
    } catch (err) {
      failed++;
      console.error(` failed ${_id} url=${url} — ${err instanceof Error ? err.message : String(err)}`);
    }

    // Tiny throttle to be friendly to API
    await new Promise((r) => setTimeout(r, 80));
  }

  console.log(`\nDone: ${created} video docs ${DRY_RUN ? "(dry-run, not written)" : "upserted"}, ${failed} failed, ${realCount} real transcript, ${syntheticCount} synthetic`);
  if (failed) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

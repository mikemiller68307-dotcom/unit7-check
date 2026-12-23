const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

const ALLOWED_ORIGINS = new Set([
  "https://mikemiller68307-dotcom.github.io",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
]);

const MAX_BODY_BYTES = 8192;
const MAX_CLAIMS = 12;
const MAX_CLAIM_CHARS = 400;
const MAX_WIKI_CHARS = 500;
const RATE_LIMIT_MAX = 25;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const MAX_TRACKED_IPS = 5000;
const NEWS_TIMEOUT_MS = 3500;
const MAX_NEWS_ITEMS = 5;

const STOPWORDS = new Set([
  // DE
  "der", "die", "das", "den", "dem", "des", "ein", "eine", "einer", "einem", "einen", "eines",
  "und", "oder", "aber", "nicht", "kein", "keine", "keinen", "keiner", "ist", "sind", "war", "waren",
  "wird", "werden", "wurde", "wurden", "hat", "haben", "hatte", "hatten", "auf", "in", "im", "am",
  "an", "zu", "zum", "zur", "von", "vom", "mit", "für", "fuer", "bei", "nach", "aus", "über", "ueber",
  "durch", "als", "wie", "auch", "noch", "nur", "schon", "sehr", "mehr", "dass", "daß", "sich", "es",
  "er", "sie", "wir", "ihr", "man", "mein", "meine", "meinen", "dein", "sein", "seine",
  // EN
  "the", "a", "an", "and", "or", "but", "not", "is", "are", "was", "were", "be", "been", "being",
  "have", "has", "had", "do", "does", "did", "of", "to", "in", "on", "at", "by", "for", "with",
  "from", "as", "into", "about", "that", "this", "these", "those", "it", "its", "they", "their",
  "he", "she", "we", "you", "my", "our", "your", "his", "her", "than", "more", "most", "very",
]);

// Per-isolate sliding-window rate limiter (best-effort free-tier abuse protection)
const ipBuckets = new Map();

function checkRateLimit(ip, now) {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  let stamps = ipBuckets.get(ip);
  if (stamps) {
    stamps = stamps.filter((t) => t > cutoff);
  } else {
    stamps = [];
  }

  if (stamps.length >= RATE_LIMIT_MAX) {
    const oldest = stamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    ipBuckets.set(ip, stamps);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  stamps.push(now);
  ipBuckets.set(ip, stamps);

  if (ipBuckets.size > MAX_TRACKED_IPS) {
    for (const [k, v] of ipBuckets) {
      const fresh = v.filter((t) => t > cutoff);
      if (fresh.length === 0) ipBuckets.delete(k);
      else ipBuckets.set(k, fresh);
      if (ipBuckets.size <= MAX_TRACKED_IPS * 0.8) break;
    }
  }

  return { allowed: true, remaining: RATE_LIMIT_MAX - stamps.length, retryAfterSeconds: 0 };
}

function corsHeaders(origin) {
  const headers = {
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function jsonResponse(data, status, origin, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(origin),
      ...extraHeaders,
    },
  });
}

async function readBodyLimited(request, maxBytes) {
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > maxBytes) {
    return { ok: false, error: "payload_too_large" };
  }
  if (!request.body) {
    return { ok: false, error: "empty_body" };
  }
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return { ok: false, error: "payload_too_large" };
    }
    chunks.push(value);
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(combined) };
}

function decodeXmlEntities(str) {
  return String(str || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(parseInt(num, 10)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .trim();
}

function detectClaimLang(text, fallbackLang) {
  const s = String(text || "");
  if (/[äöüßÄÖÜ]/.test(s)) return "de";
  const deHits = (s.match(/\b(der|die|das|und|ist|nicht|ein|eine|mit|für|wurde|liegt|sagte|laut|spielte|gestern|hat|war|sind)\b/gi) || []).length;
  const enHits = (s.match(/\b(the|and|is|are|was|were|said|says|more|than|with|for|that|from|about|have|has|not|this|will|knew|agents)\b/gi) || []).length;
  if (enHits > deHits) return "en";
  if (deHits > enHits) return "de";
  return fallbackLang === "en" ? "en" : "de";
}

function buildNewsQuery(text) {
  const cleaned = String(text || "")
    .replace(/['’]s\b/gi, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const seen = new Set();
  const words = [];
  for (const raw of cleaned.split(" ")) {
    const w = raw.replace(/^-+|-+$/g, "");
    if (!w || w.length < 2) continue;
    const low = w.toLowerCase();
    if (STOPWORDS.has(low) || seen.has(low)) continue;
    seen.add(low);
    words.push(w);
    if (words.length >= 10) break;
  }
  return words.join(" ");
}

function formatPubDate(raw) {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 32);
  return d.toISOString().slice(0, 10);
}

function parseGoogleNewsRss(xml) {
  const items = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = itemRe.exec(xml)) !== null && items.length < MAX_NEWS_ITEMS) {
    const block = m[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const sourceMatch = block.match(/<source(?:\s[^>]*)?>([\s\S]*?)<\/source>/i);

    let title = decodeXmlEntities(titleMatch ? titleMatch[1] : "");
    const url = decodeXmlEntities(linkMatch ? linkMatch[1] : "");
    const pubDate = formatPubDate(decodeXmlEntities(dateMatch ? dateMatch[1] : ""));
    const source = decodeXmlEntities(sourceMatch ? sourceMatch[1] : "");

    if (!title || !url || !url.startsWith("https://")) continue;
    if (source && title.endsWith(" - " + source)) {
      title = title.slice(0, -(source.length + 3)).trim();
    }
    items.push({ title, source: source || "Google News", pubDate, url });
  }
  return items;
}

async function fetchRssLocale(query, locale) {
  const params =
    locale === "en"
      ? "hl=en-US&gl=US&ceid=US:en"
      : "hl=de&gl=DE&ceid=DE:de";
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&${params}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NEWS_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; UNIT7Check/1.0; +https://mikemiller68307-dotcom.github.io/unit7-check/)",
        "Accept": "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
      },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseGoogleNewsRss(xml);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchBingNewsRss(query, locale) {
  const mkt = locale === "en" ? "en-US" : "de-DE";
  const url = `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss&mkt=${mkt}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NEWS_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; UNIT7Check/1.0; +https://mikemiller68307-dotcom.github.io/unit7-check/)",
        "Accept": "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
      },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [];
    const itemRe = /<item>([\s\S]*?)<\/item>/gi;
    let m;
    while ((m = itemRe.exec(xml)) !== null && items.length < MAX_NEWS_ITEMS) {
      const block = m[1];
      const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
      const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
      const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
      const sourceMatch = block.match(/<news:Source>([\s\S]*?)<\/news:Source>/i) || block.match(/<source(?:\s[^>]*)?>([\s\S]*?)<\/source>/i);
      const title = decodeXmlEntities(titleMatch ? titleMatch[1] : "");
      let link = decodeXmlEntities(linkMatch ? linkMatch[1] : "");
      try {
        const u = new URL(link);
        const realUrl = u.searchParams.get("url");
        if (realUrl && realUrl.startsWith("https://")) link = realUrl;
      } catch {}
      const pubDate = formatPubDate(decodeXmlEntities(dateMatch ? dateMatch[1] : ""));
      const source = decodeXmlEntities(sourceMatch ? sourceMatch[1] : "") || "News";
      if (!title || !link || !link.startsWith("https://")) continue;
      items.push({ title, source, pubDate, url: link });
    }
    return items;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchNewsForClaim(text, uiLang) {
  const query = buildNewsQuery(text);
  if (!query || query.split(" ").length < 2) return [];
  const primary = detectClaimLang(text, uiLang);
  let items = await fetchRssLocale(query, primary);
  if (items.length > 0) return items;
  if (primary === "de") {
    items = await fetchRssLocale(query, "en");
    if (items.length > 0) return items;
  }
  return fetchBingNewsRss(query, primary);
}

function extractJsonObject(raw) {
  if (raw && typeof raw === "object") return raw;
  const text = String(raw || "").trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("no_json_object_in_model_output");
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

function buildMessages(lang, claimsWithNews, todayIso) {
  const isEn = lang === "en";
  const systemPrompt = [
    `You are a strict, honest fact-checker for UNIT 7 Check. Today's date is ${todayIso}.`,
    "Evaluate each claim independently using established general world knowledge, any provided wikiContext, and any provided live newsItems (numbered 1..5).",
    "Classify each claim into EXACTLY one status:",
    '- "supported": Clearly established factual truth OR directly corroborated/reported by matching live newsItems (IMPORTANT: live newsItems are fetched today — trust them for recent events even if they happened after your training data!).',
    '- "contradicted": Clearly factually false, scientifically/geographically/historically wrong (ALWAYS use established world knowledge for well-known historical/cultural/scientific facts like wrong person at a famous event, wrong capital, or category impossibility, even if newsItems is empty or unrelated), OR directly refuted/debunked by matching live newsItems.',
    '- "unverified": Personal anecdotes, private everyday events (e.g., "My neighbor ate 3 apples yesterday"), subjective opinions, future predictions, or claims not verifiable from world knowledge, wikiContext, or genuinely matching newsItems.',
    "Rules for matchedNewsIndices:",
    "- Return matchedNewsIndices as an array of integers (e.g., [1, 2]) referring ONLY to newsItems that genuinely report on or directly verify/refute THIS specific claim.",
    "- If newsItems are unrelated, off-topic, or the claim is personal/unverifiable, you MUST return matchedNewsIndices: [].",
    "- NEVER attach unrelated news links and NEVER invent URLs, percentages, statistics, or studies.",
    `- Write "reason" as ONE short, clear, plain-language sentence in ${isEn ? "English" : "German"}.`,
    '- Return ONLY valid JSON with this exact shape: {"results":[{"id":"...","status":"contradicted"|"supported"|"unverified","reason":"...","matchedNewsIndices":[1,2]}]}',
  ].join("\n");

  const payload = claimsWithNews.map((c) => ({
    id: c.id,
    text: c.text,
    ...(c.wikiContext ? { wikiContext: c.wikiContext } : {}),
    ...(c.newsItems.length
      ? {
          newsItems: c.newsItems.map((n, idx) => ({
            index: idx + 1,
            title: n.title,
            source: n.source,
            pubDate: n.pubDate,
          })),
        }
      : {}),
  }));

  return [
    { role: "system", content: systemPrompt },
    { role: "user", content: JSON.stringify({ lang: isEn ? "en" : "de", today: todayIso, claims: payload }) },
  ];
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return jsonResponse({ error: "origin_not_allowed" }, 403, origin);
      }
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return jsonResponse(
        {
          ok: true,
          service: "unit7-check-ai-proxy",
          mode: "workers-ai",
          model: MODEL,
          news: "google-news-rss",
        },
        200,
        origin
      );
    }

    if (url.pathname === "/api/factcheck" && request.method === "POST") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return jsonResponse({ error: "origin_not_allowed" }, 403, origin);
      }

      const rawBody = await readBodyLimited(request, MAX_BODY_BYTES);
      if (!rawBody.ok) {
        const status = rawBody.error === "payload_too_large" ? 413 : 400;
        return jsonResponse({ error: rawBody.error }, status, origin);
      }

      let body;
      try {
        body = JSON.parse(rawBody.text);
      } catch {
        return jsonResponse({ error: "invalid_json" }, 400, origin);
      }

      const lang = body?.lang === "en" ? "en" : "de";
      const rawClaims = Array.isArray(body?.claims) ? body.claims : null;
      if (!rawClaims || rawClaims.length === 0) {
        return jsonResponse({ error: "claims_required" }, 400, origin);
      }
      if (rawClaims.length > MAX_CLAIMS) {
        return jsonResponse({ error: "too_many_claims", max: MAX_CLAIMS }, 400, origin);
      }

      const claims = [];
      for (let i = 0; i < rawClaims.length; i++) {
        const item = rawClaims[i];
        const text = typeof item?.text === "string" ? item.text.trim() : "";
        if (!text) {
          return jsonResponse({ error: "empty_claim", index: i }, 400, origin);
        }
        if (text.length > MAX_CLAIM_CHARS) {
          return jsonResponse({ error: "claim_too_long", index: i, max: MAX_CLAIM_CHARS }, 400, origin);
        }
        const id = typeof item?.id === "string" && item.id.trim() ? item.id.trim().slice(0, 64) : `c${i + 1}`;
        const wikiContext =
          typeof item?.wikiContext === "string" && item.wikiContext.trim()
            ? item.wikiContext.trim().slice(0, MAX_WIKI_CHARS)
            : undefined;
        claims.push({ id, text, wikiContext });
      }

      const ip =
        request.headers.get("CF-Connecting-IP") ||
        (request.headers.get("X-Forwarded-For") || "").split(",")[0].trim() ||
        "unknown";
      const rl = checkRateLimit(ip, Date.now());
      if (!rl.allowed) {
        return jsonResponse(
          {
            error: "rate_limited",
            message:
              lang === "en"
                ? "Hourly free AI limit reached. Wikipedia check is still active."
                : "Stündliches kostenloses KI-Limit erreicht. Wikipedia-Check bleibt aktiv.",
            retryAfterSeconds: rl.retryAfterSeconds,
          },
          429,
          origin,
          { "Retry-After": String(rl.retryAfterSeconds) }
        );
      }

      try {
        // Fetch live Google News RSS in parallel for all claims (capped at 3.5s per fetch)
        const newsLists = await Promise.all(claims.map((c) => fetchNewsForClaim(c.text, lang)));
        const claimsWithNews = claims.map((c, idx) => ({
          ...c,
          newsItems: newsLists[idx] || [],
        }));

        const todayIso = new Date().toISOString().slice(0, 10);
        const aiRes = await env.AI.run(MODEL, {
          messages: buildMessages(lang, claimsWithNews, todayIso),
          temperature: 0,
          max_tokens: 1100,
        });

        const parsed = extractJsonObject(aiRes?.response ?? aiRes);
        const list = Array.isArray(parsed?.results) ? parsed.results : [];
        const byId = new Map();
        for (const r of list) {
          if (r && typeof r.id === "string") byId.set(r.id, r);
        }

        const validStatuses = new Set(["contradicted", "supported", "unverified"]);
        const results = claimsWithNews.map((c) => {
          const match = byId.get(c.id);
          const status = validStatuses.has(match?.status) ? match.status : "unverified";
          const fallbackReason =
            lang === "en"
              ? "Could not be clearly verified."
              : "Konnte nicht eindeutig überprüft werden.";
          const reason =
            typeof match?.reason === "string" && match.reason.trim()
              ? match.reason.trim().slice(0, 280)
              : fallbackReason;

          const indices = Array.isArray(match?.matchedNewsIndices) ? match.matchedNewsIndices : [];
          const seenUrls = new Set();
          const sources = [];
          if (status !== "unverified") {
            for (const rawIdx of indices) {
              const n = Number(rawIdx);
              if (!Number.isInteger(n) || n < 1 || n > c.newsItems.length) continue;
              const item = c.newsItems[n - 1];
              if (!item || seenUrls.has(item.url)) continue;
              seenUrls.add(item.url);
              sources.push({
                title: item.title,
                source: item.source,
                pubDate: item.pubDate,
                url: item.url,
              });
              if (sources.length >= 3) break;
            }
          }

          return { id: c.id, status, reason, sources };
        });

        return jsonResponse(
          { results, model: MODEL, remaining: rl.remaining },
          200,
          origin
        );
      } catch (err) {
        console.error(JSON.stringify({ event: "workers_ai_error", message: String(err) }));
        return jsonResponse({ error: "ai_unavailable" }, 502, origin);
      }
    }

    return jsonResponse({ error: "not_found" }, 404, origin);
  },
};

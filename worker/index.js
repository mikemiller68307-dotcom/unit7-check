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

function buildMessages(lang, claims) {
  const isEn = lang === "en";
  const systemPrompt = [
    "You are a strict, honest fact-checker for UNIT 7 Check.",
    "Evaluate each claim independently using established general world knowledge and any provided wikiContext.",
    "Classify each claim into EXACTLY one status:",
    '- "contradicted": Clearly factually false, scientifically/geographically/historically wrong, or a category impossibility (e.g., a geometric object claimed to be an animal, a ball claimed to be a cube, flat earth, wrong country for a city).',
    '- "supported": Clearly established, widely accepted factual truth (e.g., capitals, basic geometry, biology, geography, verified historical facts).',
    '- "unverified": Personal anecdotes, private everyday events, subjective opinions, future predictions, or claims that cannot be verified from general world knowledge or wikiContext (e.g., "My neighbor ate 3 apples yesterday").',
    "Rules:",
    "- NEVER invent percentages, statistics, studies, or URLs.",
    "- If a claim is about a private/personal event or cannot be verified, you MUST return \"unverified\".",
    `- Write "reason" as ONE short, clear, plain-language sentence in ${isEn ? "English" : "German"}.`,
    '- Return ONLY valid JSON with this exact shape: {"results":[{"id":"...","status":"contradicted"|"supported"|"unverified","reason":"..."}]}',
  ].join("\n");

  const payload = claims.map((c) => ({
    id: c.id,
    text: c.text,
    ...(c.wikiContext ? { wikiContext: c.wikiContext } : {}),
  }));

  return [
    { role: "system", content: systemPrompt },
    { role: "user", content: JSON.stringify({ lang: isEn ? "en" : "de", claims: payload }) },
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
        { ok: true, service: "unit7-check-ai-proxy", mode: "workers-ai", model: MODEL },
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
        const aiRes = await env.AI.run(MODEL, {
          messages: buildMessages(lang, claims),
          temperature: 0,
          max_tokens: 900,
        });

        const parsed = extractJsonObject(aiRes?.response ?? aiRes);
        const list = Array.isArray(parsed?.results) ? parsed.results : [];
        const byId = new Map();
        for (const r of list) {
          if (r && typeof r.id === "string") byId.set(r.id, r);
        }

        const validStatuses = new Set(["contradicted", "supported", "unverified"]);
        const results = claims.map((c) => {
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
          return { id: c.id, status, reason };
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

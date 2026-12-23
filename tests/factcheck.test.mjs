import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const baseDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const fc = require("../factcheck.js");
const engine = require("../engine.js");

function show(label, r) {
  console.log(`\n[${label}] status=${r.status} kind=${r.kind}${r.reason ? " reason=" + r.reason : ""}${r.error ? " error=" + r.error : ""}`);
  for (const e of r.evidence || []) console.log(`   - ${e.title}: „${e.quote}“ <${e.url}>`);
}

// --- Parsing (offline) ---
assert.deepEqual(
  (({ kind, subject, predicate }) => ({ kind, subject, predicate }))(fc.parseStatement("Ein Ball ist ein Würfel", "de")),
  { kind: "identity", subject: "Ball", predicate: "Würfel" }
);
assert.equal(fc.parseStatement("Berlin ist die Hauptstadt von Deutschland", "de").kind, "capital");
assert.equal(fc.parseStatement("Paris liegt in Italien", "de").kind, "location");
assert.equal(fc.parseStatement("A ball is a cube", "en").kind, "identity");
assert.equal(fc.isQuestionOrMeta("Ist ein Ball ein Würfel?"), true);
assert.equal(fc.isQuestionOrMeta("Ein Ball ist ein Würfel"), false);

// --- Honest labels ---
const ball = engine.analyzeText("Ein Ball ist ein Würfel");
assert.ok(ball.statements[0].flags.includes("unverified_claim"), "Ball/Würfel must be 'unverified_claim' before Wikipedia");
assert.ok(!ball.statements[0].flags.includes("neutral"), "must never be neutral");
const q = engine.analyzeText("Ist ein Ball ein Würfel?");
assert.ok(q.statements[0].flags.includes("question_note"));

// --- Singular / plural ---
const appSrc = fs.readFileSync(path.join(baseDir, "app.js"), "utf8");
const m = appSrc.match(/function pluralStatements[\s\S]*?\n  }/);
assert.ok(m, "pluralStatements helper missing");
const pluralStatements = new Function(m[0] + "; return pluralStatements;")();
assert.equal(pluralStatements(1, "de"), "1 Aussage geprüft");
assert.equal(pluralStatements(2, "de"), "2 Aussagen geprüft");
assert.equal(pluralStatements(1, "en"), "1 statement checked");
assert.equal(pluralStatements(2, "en"), "2 statements checked");
console.log("Plural check:", [1, 2].map((n) => pluralStatements(n, "de")).join(" | "), "||", [1, 2].map((n) => pluralStatements(n, "en")).join(" | "));
assert.ok(!/Kontext \/ Neutral|Context \/ Neutral/.test(appSrc), "old 'Kontext / Neutral' label still present");

// --- Static files ---
const sw = fs.readFileSync(path.join(baseDir, "sw.js"), "utf8");
assert.match(sw, /CACHE_NAME = "unit7-check-v6"/);
assert.match(sw, /factcheck\.js/);
assert.match(sw, /skipWaiting/);
assert.match(sw, /clients\.claim/);
const html = fs.readFileSync(path.join(baseDir, "index.html"), "utf8");
assert.match(html, /factcheck\.js/);
assert.match(html, /toggleLiveCheck/);
const css = fs.readFileSync(path.join(baseDir, "styles.css"), "utf8");
assert.match(css, /white-space: nowrap;\s*\n\s*flex-shrink: 0;/);
assert.match(css, /safe-area-inset-top/);

// --- LIVE Wikipedia ---
const live = [
  ["Ein Ball ist ein Würfel", "de", "contradicted"],
  ["Die Erde ist flach", "de", "contradicted"],
  ["Berlin ist die Hauptstadt von Deutschland", "de", "supported"],
  ["Paris liegt in Italien", "de", "contradicted"],
  ["A ball is a cube", "en", "contradicted"]
];
let failures = 0;
for (const [s, l, expected] of live) {
  const r = await fc.wikipediaFactCheck(s, l);
  show(`${s} (${l})`, r);
  try {
    assert.equal(r.status, expected);
    assert.ok(r.evidence.length >= 1, "needs Wikipedia evidence");
    for (const e of r.evidence) {
      assert.ok(e.quote && e.quote.length > 10, "quote missing");
      assert.match(e.url, /^https:\/\/(de|en)\.wikipedia\.org\/wiki\//);
    }
    if (/Ball/.test(s)) {
      const titles = r.evidence.map((e) => e.title).join(" | ");
      assert.match(titles, /Ball/);
      assert.match(titles, /Würfel|Cube/);
    }
    console.log(`   PASS (expected ${expected})`);
  } catch (e) {
    failures++;
    console.log(`   FAIL (expected ${expected}): ${e.message}`);
  }
}

// Extra sanity: true statements must not be contradicted
for (const [s, l] of [["Die Sonne ist ein Stern", "de"], ["Ein Ball ist rund", "de"], ["Ein Hund ist ein Säugetier", "de"], ["Paris ist die Hauptstadt von Frankreich", "de"]]) {
  const r = await fc.wikipediaFactCheck(s, l);
  show(`${s} (${l})`, r);
  if (r.status === "contradicted") { failures++; console.log("   FAIL: false contradiction"); }
  else console.log("   PASS (not contradicted)");
}

if (failures) {
  console.log(`\n${failures} FAILURE(S)`);
  process.exit(1);
}

// 7. v3 proxyFactCheck unit tests (mocked fetch)
{
  const mockFetchOk = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      remaining: 24,
      results: [
        { id: "s1", status: "contradicted", reason: "Ein Würfel ist ein geometrischer Körper, kein Reh." },
        { id: "s2", status: "supported", reason: "Ein Hund ist ein Säugetier." },
        { id: "s3", status: "unverified", reason: "Private Alltagsaussage, nicht überprüfbar." }
      ]
    })
  });
  const out = await FC.proxyFactCheck([
    { id: "s1", text: "Ein Würfel ist ein dreidimensionales reh" },
    { id: "s2", text: "Ein Hund ist ein Säugetier" },
    { id: "s3", text: "Mein Nachbar hat gestern 3 Äpfel gegessen" }
  ], "de", mockFetchOk);
  assert.equal(out.results.s1.status, "contradicted");
  assert.equal(out.results.s2.status, "supported");
  assert.equal(out.results.s3.status, "unverified");
  assert.equal(out.provider, "cloudflare-workers-ai");

  const mockFetch429 = async () => ({
    ok: false,
    status: 429,
    json: async () => ({ error: "rate_limited", message: "Limit erreicht" })
  });
  const rlOut = await FC.proxyFactCheck([{ id: "s1", text: "Test" }], "de", mockFetch429);
  assert.equal(rlOut.rateLimited, true);
  assert.equal(rlOut.message, "Limit erreicht");
}

console.log("\nALL FACTCHECK TESTS PASSED!");

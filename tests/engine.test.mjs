import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const engine = require("../engine.js");

// 1. German abbreviation sentence splitting
const deAbbrevText = "Dr. Müller empfiehlt z. B. ca. 1,5 Mio. € für Projekt Nr. 4 im Jahr 2025. Laut WHO (2025) sinkt das Risiko deutlich.";
const deStmts = engine.splitStatements(deAbbrevText);
assert.equal(deStmts.length, 2, "Should split into exactly 2 sentences without breaking on Dr., z. B., ca., Mio., Nr.");
assert.ok(deStmts[0].includes("Dr. Müller") && deStmts[0].includes("Nr. 4"));
assert.ok(deStmts[1].includes("WHO (2025)"));

// 2. German unsourced facts, absolutes, vagueness, citations, and suspicious URL
const deCheck = engine.analyzeText(
  "Studien zeigen, dass 84 % aller Nutzer diese Methode bevorzugen. " +
  "Das funktioniert immer und garantiert ohne Risiko. " +
  "Viele sagen, es sei angeblich schädlich. " +
  "Weitere Details stehen in der Übersicht unter https://example.com/studie-2025 sowie [Quelle 1] und doi:10.1038/s41586-024-00001-x."
);
assert.equal(deCheck.summary.total, 4);
assert.ok(deCheck.statements[0].flags.includes("unsourced_fact"), "Stmt 1 should be unsourced_fact");
assert.ok(deCheck.statements[0].reasons.numbers.length > 0);
assert.ok(deCheck.statements[0].reasons.studyClaims.length > 0);
assert.ok(deCheck.statements[1].flags.includes("absolute_claim"), "Stmt 2 should be absolute_claim");
assert.ok(deCheck.statements[2].flags.includes("vague_phrasing"), "Stmt 3 should be vague_phrasing");
assert.ok(deCheck.statements[3].flags.includes("source_cited"), "Stmt 4 should be source_cited");
assert.equal(deCheck.sources.dois.length, 1, "Should extract 1 DOI");
assert.equal(deCheck.sources.brackets.length, 1, "Should extract 1 bracketed ref");
assert.equal(deCheck.sources.suspiciousUrls.length, 1, "Should flag example.com as suspicious");

// 3. English checks
const enCheck = engine.analyzeText(
  "Mr. Smith founded the largest battery plant in 2022, growing by 65% in one year. " +
  "Some say it reportedly uses rare metals. " +
  "According to Reuters (2026), output reached 12 GWh [1]."
);
assert.equal(enCheck.summary.total, 3, "English Mr. should not split sentence");
assert.ok(enCheck.statements[0].flags.includes("unsourced_fact"));
assert.ok(enCheck.statements[0].reasons.superlatives.length > 0);
assert.ok(enCheck.statements[1].flags.includes("vague_phrasing"));
assert.ok(enCheck.statements[2].flags.includes("source_cited"));

// 4. Compare A vs B: number/date conflict & negation conflict
const cmpDe = engine.compareTexts(
  "Die Batterie hält 12 Stunden und wurde 2021 vorgestellt. Das Gerät unterstützt kabelloses Laden im Alltag.",
  "Die Batterie hält 18 Stunden und wurde 2023 vorgestellt. Das Gerät unterstützt kein kabelloses Laden im Alltag."
);
assert.ok(cmpDe.numberConflicts.length >= 1, "Should detect number/year conflict (12 vs 18, 2021 vs 2023)");
assert.ok(cmpDe.negationConflicts.length >= 1, "Should detect negation conflict (unterstützt vs unterstützt kein)");

const cmpEn = engine.compareTexts(
  "The vaccine trial enrolled 4,500 patients in 2023. The treatment is safe for children under twelve.",
  "The vaccine trial enrolled 1,200 patients in 2024. The treatment is not safe for children under twelve."
);
assert.ok(cmpEn.numberConflicts.length >= 1, "Should detect EN number/year conflict");
assert.ok(cmpEn.negationConflicts.length >= 1, "Should detect EN negation conflict");

// 5. Manifest & icons check
const baseDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const manifest = JSON.parse(fs.readFileSync(path.join(baseDir, "manifest.webmanifest"), "utf8"));
assert.equal(manifest.name, "UNIT 7 Check");
assert.equal(manifest.display, "standalone");
for (const icon of ["icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"]) {
  assert.ok(fs.existsSync(path.join(baseDir, icon)), "Missing icon: " + icon);
}

console.log("ALL ENGINE & MANIFEST TESTS PASSED!");

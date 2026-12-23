/* UNIT 7 Check — Live-Faktencheck über die Wikipedia-API (0 €, kein API-Key, kein eigener Server)
 * Läuft direkt im Browser (CORS origin=*). Jedes Urteil zeigt das echte Wikipedia-Zitat + Link.
 * Keine Wahrheits-Prozente. Wenn Wikipedia weder klar bestätigt noch widerlegt: nur Kontext.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Unit7FactCheck = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERSION = "6.0.0";
  const cache = new Map();

  function wikiLang(lang) { return lang === "en" ? "en" : "de"; }

  function pageUrl(lang, title) {
    return "https://" + wikiLang(lang) + ".wikipedia.org/wiki/" + encodeURIComponent(String(title).replace(/ /g, "_"));
  }

  async function fetchJson(url, fetchImpl) {
    if (cache.has(url)) return cache.get(url);
    const f = fetchImpl || (typeof fetch !== "undefined" ? fetch : null);
    if (!f) throw new Error("fetch unavailable");
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
    try {
      let res;
      for (let attempt = 0; attempt < 3; attempt++) {
        res = await f(url, { headers: { Accept: "application/json", "Api-User-Agent": "UNIT7Check/2.0 (https://mikemiller68307-dotcom.github.io/unit7-check/)" }, signal: ctrl ? ctrl.signal : undefined });
        if (res.status !== 429 && res.status < 500) break;
        await new Promise(function (r) { setTimeout(r, 800 * (attempt + 1)); });
      }
      if (res.status === 404) { cache.set(url, null); return null; }
      if (!res.ok) throw new Error("HTTP " + res.status);
      const json = await res.json();
      cache.set(url, json);
      return json;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function getSummary(lang, title, fetchImpl) {
    const l = wikiLang(lang);
    const url = "https://" + l + ".wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(String(title).trim().replace(/ /g, "_")) + "?redirect=true";
    const j = await fetchJson(url, fetchImpl);
    if (!j || !j.title) return null;
    return {
      title: j.title,
      type: j.type || "standard",
      description: j.description || "",
      extract: String(j.extract || "").replace(/\s+/g, " ").trim(),
      url: (j.content_urls && j.content_urls.desktop && j.content_urls.desktop.page) || pageUrl(l, j.title)
    };
  }

  async function getFullExtract(lang, title, fetchImpl) {
    const l = wikiLang(lang);
    const url = "https://" + l + ".wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&origin=*&titles=" + encodeURIComponent(title);
    const j = await fetchJson(url, fetchImpl);
    if (!j || !j.query || !j.query.pages) return "";
    const p = Object.values(j.query.pages)[0];
    return p && p.extract ? String(p.extract) : "";
  }

  async function searchTitles(lang, query, fetchImpl, limit) {
    const l = wikiLang(lang);
    const url = "https://" + l + ".wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=" + (limit || 6) + "&srsearch=" + encodeURIComponent(query);
    const j = await fetchJson(url, fetchImpl);
    if (!j || !j.query || !j.query.search) return [];
    return j.query.search.map(function (s) { return s.title; });
  }

  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function cap(s) {
    s = String(s || "").trim();
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }

  // Resolve a term to a real article (handles redirects, disambiguation pages, casing).
  async function resolveArticle(lang, term, fetchImpl) {
    const l = wikiLang(lang);
    const clean = String(term || "").replace(/^[\s"'„“”‚‘’«»]+|[\s"'„“”‚‘’«».,;:!?]+$/g, "").trim();
    if (!clean) return null;
    let sawDisambig = false;
    for (const t of [clean, cap(clean)]) {
      const s = await getSummary(l, t, fetchImpl);
      if (s && s.type !== "disambiguation") return s;
      if (s && s.type === "disambiguation") { sawDisambig = true; break; }
    }
    void sawDisambig;
    const hits = await searchTitles(l, clean, fetchImpl, 8);
    const n = norm(clean);
    const score = function (h) {
      const hn = norm(h);
      if (hn === n) return 0;
      if (/\((geometrie|geometry)\)/.test(hn) && hn.indexOf(n) === 0) return 1;
      if (hn.indexOf(n + " (") === 0) return 2;
      if (hn.indexOf(n) === 0) return 3;
      return 4;
    };
    const ranked = hits.filter(function (h) { return !/begriffskl(ae|ä)rung|\(disambiguation\)/i.test(h); })
      .sort(function (a, b) { return score(a) - score(b); });
    for (const h of ranked) {
      const s = await getSummary(l, h, fetchImpl);
      if (s && s.type !== "disambiguation") return s;
    }
    return null;
  }

  function sentences(text) {
    return String(text || "").replace(/\n+/g, " ").split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ0-9„"(])/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function pickSentence(text, needles) {
    const ss = sentences(text);
    for (const n of needles || []) {
      if (!n) continue;
      const nn = norm(n);
      const hit = ss.find(function (s) { return norm(s).indexOf(nn) !== -1; });
      if (hit) return hit;
    }
    return ss[0] || String(text || "");
  }

  function shapeQuote(article, stems) {
    const inExtract = sentences(article.extract).find(function (x) { return hasStem(x, stems); });
    if (inExtract) return inExtract;
    if (article.description && hasStem(article.description, stems)) return cap(article.description) + ". " + (sentences(article.extract)[0] || "");
    return sentences(article.extract)[0] || article.description;
  }

  function shortQuote(s, max) {
    s = String(s || "").replace(/\s+/g, " ").trim();
    max = max || 330;
    return s.length > max ? s.slice(0, max - 1).replace(/\s+\S*$/, "") + " …" : s;
  }

  function evidence(article, quote, label) {
    if (!article) return null;
    return { title: article.title, label: label || article.title, quote: shortQuote(quote), url: article.url };
  }

  // ---------- Shape knowledge (small, transparent lexicon) ----------
  const SHAPES = {
    round: {
      claim: ["rund", "kugel", "kugelfoermig", "kugelrund", "kreisrund", "round", "sphere", "spherical", "circular", "ovoid"],
      wiki: ["rund", "kugelfoermig", "kugelrund", "kugelform", "sphaerisch", "round", "spherical", "sphere"]
    },
    cube: {
      claim: ["wuerfel", "wuerfelfoermig", "hexaeder", "kubus", "kubisch", "cube", "cubic", "hexahedron"],
      wiki: ["wuerfel", "hexaeder", "polyeder", "vielflaechner", "platonisch", "cube", "cubic", "polyhedron", "square faces"]
    },
    flat: {
      claim: ["flach", "eben", "scheibe", "scheibenfoermig", "flat", "planar", "disc", "disk"],
      wiki: ["flach", "scheibenfoermig", "flat"]
    },
    square: {
      claim: ["quadrat", "quadratisch"],
      wiki: ["quadratisch"]
    }
  };
  const SHAPE_CONFLICTS = [["round", "cube"], ["round", "flat"], ["round", "square"], ["cube", "flat"]];

  function wordsOf(text) {
    return norm(text).split(/[^a-z0-9]+/).filter(Boolean);
  }

  function hasStem(text, stems) {
    const n = norm(text);
    const words = wordsOf(text);
    return stems.some(function (st) {
      if (/[ -]/.test(st)) return n.indexOf(st) !== -1;
      return words.some(function (w) { return w === st || (st.length >= 4 && w.indexOf(st) === 0 && w.length <= st.length + 5); });
    });
  }

  function claimShape(pred) {
    const p = String(pred || "").trim();
    if (wordsOf(p).length > 3) return null;
    for (const k of Object.keys(SHAPES)) {
      if (hasStem(p, SHAPES[k].claim)) return k;
    }
    return null;
  }

  function wikiShapes(article) {
    const text = (article.description || "") + ". " + sentences(article.extract).slice(0, 2).join(" ");
    return Object.keys(SHAPES).filter(function (k) { return hasStem(text, SHAPES[k].wiki); });
  }

  function shapesConflict(a, b) {
    return SHAPE_CONFLICTS.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); });
  }

  // ---------- Countries (location / capital claims) ----------
  const COUNTRIES = [
    ["Deutschland", "Germany", ["deutschland", "bundesrepublik deutschland", "germany", "german"]],
    ["Frankreich", "France", ["frankreich", "franzoesisch", "franzoesischen", "france", "french"]],
    ["Italien", "Italy", ["italien", "italienisch", "italy", "italian"]],
    ["Spanien", "Spain", ["spanien", "spanisch", "spain", "spanish"]],
    ["Österreich", "Austria", ["oesterreich", "austria", "austrian"]],
    ["Schweiz", "Switzerland", ["schweiz", "switzerland", "swiss"]],
    ["Portugal", "Portugal", ["portugal", "portuguese"]],
    ["Niederlande", "Netherlands", ["niederlande", "holland", "netherlands", "dutch"]],
    ["Belgien", "Belgium", ["belgien", "belgium"]],
    ["Polen", "Poland", ["polen", "poland"]],
    ["Tschechien", "Czech Republic", ["tschechien", "czech"]],
    ["Griechenland", "Greece", ["griechenland", "greece"]],
    ["Türkei", "Turkey", ["tuerkei", "tuerkiye", "turkey"]],
    ["Russland", "Russia", ["russland", "russia", "russian"]],
    ["Vereinigtes Königreich", "United Kingdom", ["vereinigtes koenigreich", "grossbritannien", "england", "united kingdom", "britain"]],
    ["Irland", "Ireland", ["irland", "ireland"]],
    ["Dänemark", "Denmark", ["daenemark", "denmark"]],
    ["Schweden", "Sweden", ["schweden", "sweden"]],
    ["Norwegen", "Norway", ["norwegen", "norway"]],
    ["Finnland", "Finland", ["finnland", "finland"]],
    ["Ungarn", "Hungary", ["ungarn", "hungary"]],
    ["USA", "United States", ["usa", "vereinigten staaten", "vereinigte staaten", "united states"]],
    ["Kanada", "Canada", ["kanada", "canada"]],
    ["Mexiko", "Mexico", ["mexiko", "mexico"]],
    ["Brasilien", "Brazil", ["brasilien", "brazil"]],
    ["Argentinien", "Argentina", ["argentinien", "argentina"]],
    ["China", "China", ["china", "chinesisch", "chinese"]],
    ["Japan", "Japan", ["japan", "japanisch", "japanese"]],
    ["Indien", "India", ["indien", "india"]],
    ["Australien", "Australia", ["australien", "australia"]],
    ["Ägypten", "Egypt", ["aegypten", "egypt"]],
    ["Ukraine", "Ukraine", ["ukraine"]],
    ["Rumänien", "Romania", ["rumaenien", "romania"]],
    ["Kroatien", "Croatia", ["kroatien", "croatia"]],
    ["Luxemburg", "Luxembourg", ["luxemburg", "luxembourg"]]
  ];

  function countriesIn(text) {
    const n = " " + norm(text).replace(/[^a-z0-9]+/g, " ") + " ";
    const found = [];
    COUNTRIES.forEach(function (c, i) {
      if (c[2].some(function (a) { return n.indexOf(" " + a + " ") !== -1 || n.indexOf(" " + a + "s ") !== -1; })) found.push(i);
    });
    return found;
  }

  function findCountry(text) {
    const f = countriesIn(text);
    return f.length ? f[0] : -1;
  }

  function countryName(idx, lang) { return COUNTRIES[idx][wikiLang(lang) === "en" ? 1 : 0]; }

  function countriesInLead(article) {
    const parts = sentences(article.extract).slice(0, 2).concat([article.description || ""]);
    const found = new Set();
    parts.forEach(function (s) {
      if (!/(hauptstadt|liegt|gelegen|located|capital|city in|stadt in|land der|state of|staat|republik|republic|kingdom|koenigreich| in )/i.test(s)) return;
      countriesIn(s).forEach(function (i) { found.add(i); });
    });
    return Array.from(found);
  }

  // ---------- Parsing ----------
  const ART_DE = "(?:ein|eine|einen|einem|einer|eines|der|die|das|den|dem|des)";
  const ART_EN = "(?:a|an|the)";

  function stripArticle(s, lang) {
    const re = wikiLang(lang) === "en" ? new RegExp("^" + ART_EN + "\\s+", "i") : new RegExp("^" + ART_DE + "\\s+", "i");
    return String(s || "").trim().replace(re, "").trim();
  }

  function cleanStatement(s) {
    return String(s || "").replace(/\s+/g, " ").trim().replace(/[.!]+$/, "").trim();
  }

  function parseStatement(statement, lang) {
    const l = wikiLang(lang);
    const s = cleanStatement(statement);
    let m;
    if (l === "de") {
      m = s.match(/^(?:(?:der|die|das|ein|eine)\s+)?(.{1,60}?)\s+(?:ist|war)\s+(?:die|der)?\s*Hauptstadt\s+(?:von|der|des)\s+(.+)$/i);
      if (m) return { kind: "capital", subject: stripArticle(m[1], l), object: stripArticle(m[2], l) };
      m = s.match(/^(?:(?:der|die|das)\s+)?(.{1,60}?)\s+(?:liegt|liegen|befindet sich|befinden sich)\s+(?:in|im|in der|in den)\s+(.+)$/i);
      if (m) return { kind: "location", subject: stripArticle(m[1], l), object: stripArticle(m[2], l) };
      m = s.match(/^(.{1,60}?)\s+(ist|sind|war|waren)\s+(nicht\s+|kein\s+|keine\s+|keinen\s+)?(.+)$/i);
      if (m && !/^(es|das|dies|man)$/i.test(m[1].trim())) {
        const pred = m[4].trim();
        const predNoArt = pred.replace(new RegExp("^" + ART_DE + "\\s+", "i"), "");
        return { kind: "identity", subject: stripArticle(m[1], l), predicate: predNoArt, negated: !!m[3], hadArticle: predNoArt !== pred };
      }
    } else {
      m = s.match(/^(?:the\s+)?(.{1,60}?)\s+(?:is|was)\s+the\s+capital\s+of\s+(.+)$/i);
      if (m) return { kind: "capital", subject: stripArticle(m[1], l), object: stripArticle(m[2], l) };
      m = s.match(/^(?:the\s+)?(.{1,60}?)\s+(?:is|are|was)\s+(?:located\s+)?in\s+(.+)$/i);
      if (m) return { kind: "location", subject: stripArticle(m[1], l), object: stripArticle(m[2], l) };
      m = s.match(/^(.{1,60}?)\s+(is|are|was|were)\s+(not\s+)?(.+)$/i);
      if (m && !/^(it|this|that|there)$/i.test(m[1].trim())) {
        const pred = m[4].trim();
        const predNoArt = pred.replace(new RegExp("^" + ART_EN + "\\s+", "i"), "");
        return { kind: "identity", subject: stripArticle(m[1], l), predicate: predNoArt, negated: !!m[3], hadArticle: predNoArt !== pred };
      }
    }
    const ym = s.match(/\b(1[0-9]{3}|20[0-2][0-9])\b/);
    if (ym && /\b(wurde|wurden|gegründet|geboren|gestorben|entdeckt|gebaut|erschien|founded|born|died|discovered|built|established|released|published)\b/i.test(s)) {
      const subj = s.replace(/^(?:(?:der|die|das|the)\s+)/i, "").split(/\s+(?:wurde|wurden|war|ist|was|were|is)\b/)[0];
      return { kind: "year", subject: stripArticle(subj, l), year: ym[1] };
    }
    return { kind: "general", subject: null };
  }

  function detectLang(statement) {
    const s = String(statement || "");
    if (/\b(is|are|the|was)\b/i.test(s) && !/\b(ist|sind|der|die|das)\b/i.test(s)) return "en";
    return "de";
  }

  function isQuestionOrMeta(statement) {
    const s = String(statement || "").trim();
    if (/\?["'“”]?$/.test(s)) return true;
    if (/^(hallo|hi|hey|guten (tag|morgen|abend)|hello|thanks|thank you|danke|servus|moin)\b/i.test(s) && s.length < 60) return true;
    if (/^(hier (ist|sind|kommt)|im folgenden|zusammenfassung|zusammengefasst|fazit|kurz gesagt|here (is|are)|in summary|to summari[sz]e|in short|tl;dr)\b/i.test(s) && s.length < 90) return true;
    return false;
  }

  const STOP = new Set("der die das ein eine einen einem einer und oder aber ist sind war waren wird werden wurde wurden hat haben hatte mit von zu im in am an auf für fuer als auch sich nicht bei nach aus über ueber durch wie was wer the a an and or but is are was were be been with of to in on for as also not by at from about which that this it its".split(" "));

  function keyTerms(statement) {
    const ws = String(statement || "").replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter(Boolean);
    const caps = ws.filter(function (w, i) { return /^[A-ZÄÖÜ]/.test(w) && !STOP.has(w.toLowerCase()) && i > 0 || (/^[A-ZÄÖÜ]/.test(w) && i === 0 && !STOP.has(w.toLowerCase()) && w.length > 2); });
    const rest = ws.filter(function (w) { return w.length > 4 && !STOP.has(w.toLowerCase()) && caps.indexOf(w) === -1; });
    return caps.concat(rest).slice(0, 4);
  }

  function result(base) {
    return Object.assign({ status: "context", kind: "general", evidence: [], note: "", subject: null, predicate: null }, base);
  }

  function mentionsTerm(text, term) {
    const t = norm(term).trim();
    if (!t) return false;
    if (t.indexOf(" ") !== -1) return norm(text).indexOf(t) !== -1;
    const stem = t.length > 5 ? t.replace(/(en|er|es|e|s|n)$/, "") : t;
    return wordsOf(text).some(function (w) { return w === t || (stem.length >= 4 && w.indexOf(stem) === 0 && w.length <= stem.length + 3); });
  }

  function negatedAround(text, term) {
    const t = norm(term);
    return sentences(text).some(function (s) {
      const n = norm(s);
      const i = n.indexOf(t);
      if (i === -1) return false;
      return /\b(nicht|kein|keine|nie|not|never)\b/.test(n.slice(Math.max(0, i - 40), i));
    });
  }

  async function wikipediaFactCheck(statement, lang, options) {
    const opts = options || {};
    const l = lang === "en" || lang === "de" ? lang : detectLang(statement);
    const fetchImpl = opts.fetch;
    const parsed = parseStatement(statement, l);
    if (isQuestionOrMeta(statement)) return result({ status: "skipped", kind: "question", lang: l });
    try {
      if (parsed.kind === "identity") return await checkIdentity(statement, parsed, l, fetchImpl);
      if (parsed.kind === "capital" || parsed.kind === "location") return await checkPlace(statement, parsed, l, fetchImpl);
      if (parsed.kind === "year") return await checkYear(statement, parsed, l, fetchImpl);
      return await checkGeneral(statement, l, fetchImpl);
    } catch (e) {
      return result({ status: "unavailable", kind: parsed.kind, error: String(e && e.message || e), lang: l });
    }
  }

  async function checkIdentity(statement, p, l, fetchImpl) {
    const base = { kind: "identity", subject: p.subject, predicate: p.predicate, lang: l, negated: !!p.negated };
    const subj = await resolveArticle(l, p.subject, fetchImpl);
    if (!subj) {
      const g = await checkGeneral(statement, l, fetchImpl);
      return Object.assign(g, base, { status: g.evidence.length ? "context" : "not_found" });
    }
    let pred = null;
    const predWords = wordsOf(p.predicate);
    if (predWords.length <= 3 && (p.hadArticle || /^[A-ZÄÖÜ]/.test(p.predicate) || l === "en"))
      pred = await resolveArticle(l, p.predicate, fetchImpl);

    const ev = [];
    const subjN = norm(p.subject);
    const claimed = claimShape(p.predicate);

    // Earth + flat: use Wikipedia's own article about the flat-Earth conception
    if ((subjN === "erde" || subjN === "earth") && claimed === "flat") {
      const feTitle = l === "de" ? "Flache Erde" : "Flat Earth";
      const fe = await getSummary(l, feTitle, fetchImpl);
      const full = await getFullExtract(l, feTitle, fetchImpl);
      ev.push(evidence(subj, pickSentence(subj.extract, [l === "de" ? "Planet" : "planet"]), subj.title));
      if (fe) {
        let q;
        if (l === "de") {
          const fs = sentences(full);
          const globe = fs.find(function (s) { return /Erdkugel/.test(s); }) || "";
          const conspiracy = fs.find(function (s) { return /Verschwörungstheorie/.test(s); }) || "";
          q = (globe + " " + conspiracy).trim() || fe.extract;
        } else {
          q = pickSentence(fe.extract, ["disproven"]);
        }
        ev.push(evidence(fe, q, fe.title));
      }
      return result(Object.assign(base, { status: p.negated ? "supported" : "contradicted", reason: "shape", evidence: ev.filter(Boolean) }));
    }

    // Shape conflict between subject description and claimed shape
    const subjShapes = wikiShapes(subj);
    const predShapes = pred ? wikiShapes(pred) : [];
    if (claimed) {
      const conflictSubj = subjShapes.find(function (s) { return shapesConflict(s, claimed); });
      const predConflicts = predShapes.some(function (s) { return subjShapes.some(function (x) { return shapesConflict(s, x); }); });
      if (conflictSubj || (predConflicts && subjShapes.indexOf(claimed) === -1)) {
        const shapeForQuote = conflictSubj || subjShapes[0];
        ev.push(evidence(subj, shapeQuote(subj, shapeForQuote ? SHAPES[shapeForQuote].wiki : []), subj.title));
        if (pred && norm(pred.title) !== norm(subj.title)) ev.push(evidence(pred, pickSentence(pred.extract, [p.predicate]), pred.title));
        return result(Object.assign(base, { status: p.negated ? "supported" : "contradicted", reason: "shape", evidence: ev.filter(Boolean) }));
      }
      if (subjShapes.indexOf(claimed) !== -1) {
        ev.push(evidence(subj, shapeQuote(subj, SHAPES[claimed].wiki), subj.title));
        return result(Object.assign(base, { status: p.negated ? "contradicted" : "supported", reason: "shape", evidence: ev.filter(Boolean) }));
      }
    }

    // Direct confirmation: subject lead explicitly contains the predicate
    const predCore = p.predicate.trim();
    const subjText = (subj.description || "") + ". " + subj.extract;
    const pw = predCore.split(/\s+/).filter(function (w) { return !STOP.has(w.toLowerCase()); });
    const allMentioned = pw.length > 0 && pw.every(function (w) { return mentionsTerm(subjText, w); });
    if (allMentioned) {
      const neg = negatedAround(subj.extract, pw[0]);
      ev.push(evidence(subj, pickSentence((subj.description && mentionsTerm(subj.description, pw[0]) && !mentionsTerm(subj.extract, pw[0]) ? subj.description + ". " : "") + subj.extract, pw), subj.title));
      if (!neg) return result(Object.assign(base, { status: p.negated ? "contradicted" : "supported", evidence: ev.filter(Boolean) }));
    }

    // Definition mismatch for "X ist ein Y" (Y = concrete noun with its own article)
    if (pred && p.hadArticle && !p.negated && norm(pred.title.split(" (")[0]) !== norm(subj.title.split(" (")[0])) {
      const predTitleCore = pred.title.split(" (")[0];
      const subjMentionsPred = mentionsTerm(subjText, predCore) || mentionsTerm(subj.extract, predTitleCore);
      const predMentionsSubj = mentionsTerm(pred.extract + " " + pred.description, p.subject);
      // Only a hint, never a verdict: "Hund ist ein Säugetier" is true although neither lead
      // mentions the other. Show both definitions side by side for the human to compare.
      if (!subjMentionsPred && !predMentionsSubj) base.definitionDiffers = true;
    }

    // Otherwise: context only, never an invented verdict
    ev.push(evidence(subj, pickSentence(subj.extract, [predCore]), subj.title));
    if (pred && norm(pred.title) !== norm(subj.title)) ev.push(evidence(pred, pickSentence(pred.extract, [predCore]), pred.title));
    return result(Object.assign(base, { status: "context", evidence: ev.filter(Boolean) }));
  }

  async function checkPlace(statement, p, l, fetchImpl) {
    const base = { kind: p.kind, subject: p.subject, predicate: p.object, lang: l };
    const subj = await resolveArticle(l, p.subject, fetchImpl);
    if (!subj) return checkGeneral(statement, l, fetchImpl);
    const claimedIdx = findCountry(p.object);
    const leadCountries = countriesInLead(subj);
    const lead = sentences(subj.extract).slice(0, 2).join(" ");

    if (claimedIdx !== -1 && leadCountries.length) {
      if (leadCountries.indexOf(claimedIdx) !== -1) {
        if (p.kind === "capital") {
          const capSentence = sentences(subj.extract).concat([subj.description || ""]).find(function (s) { return /hauptstadt|capital/i.test(s); });
          if (!capSentence) return result(Object.assign(base, { status: "context", evidence: [evidence(subj, lead, subj.title)] }));
          return result(Object.assign(base, { status: "supported", evidence: [evidence(subj, capSentence, subj.title)] }));
        }
        return result(Object.assign(base, { status: "supported", evidence: [evidence(subj, pickSentence(subj.extract, [countryName(claimedIdx, "de"), countryName(claimedIdx, "en")]), subj.title)] }));
      }
      const quote = pickSentence(subj.extract, ["Hauptstadt", "capital", "liegt", "located"]);
      return result(Object.assign(base, {
        status: "contradicted",
        evidence: [evidence(subj, quote, subj.title)],
        foundCountries: leadCountries.map(function (i) { return countryName(i, l); }),
        claimedCountry: countryName(claimedIdx, l)
      }));
    }
    if (mentionsTerm(subj.extract + " " + subj.description, p.object)) {
      return result(Object.assign(base, { status: "supported", evidence: [evidence(subj, pickSentence(subj.extract, [p.object]), subj.title)] }));
    }
    return result(Object.assign(base, { status: "context", evidence: [evidence(subj, lead, subj.title)] }));
  }

  async function checkYear(statement, p, l, fetchImpl) {
    const base = { kind: "year", subject: p.subject, predicate: p.year, lang: l };
    const subj = await resolveArticle(l, p.subject, fetchImpl);
    if (!subj) return checkGeneral(statement, l, fetchImpl);
    const full = await getFullExtract(l, subj.title, fetchImpl);
    const text = (subj.extract + ". " + full).replace(/\n+/g, " ");
    const re = new RegExp("\\b" + p.year + "\\b");
    const sent = sentences(text).find(function (s) { return re.test(s); });
    return result(Object.assign(base, { status: "context", yearFound: !!sent, evidence: [evidence(subj, sent || subj.extract, subj.title)] }));
  }

  async function checkGeneral(statement, l, fetchImpl) {
    const terms = keyTerms(statement);
    const base = { kind: "general", lang: l };
    if (!terms.length) return result(Object.assign(base, { status: "not_found" }));
    const hits = await searchTitles(l, terms.join(" "), fetchImpl, 4);
    const ev = [];
    for (const h of hits) {
      if (ev.length >= 2) break;
      const s = await getSummary(l, h, fetchImpl);
      if (s && s.type !== "disambiguation" && s.extract) ev.push(evidence(s, pickSentence(s.extract, terms), s.title));
    }
    if (!ev.length) return result(Object.assign(base, { status: "not_found" }));
    return result(Object.assign(base, { status: "context", evidence: ev }));
  }


  // ---------- v3: Free 0 € Cloudflare Workers AI proxy (no user key needed) ----------
  const PROXY_URL = "https://unit7-check-ai-proxy.unit7-check.workers.dev/api/factcheck";

  async function proxyFactCheck(claims, lang, fetchImpl, endpointUrl) {
    const f = fetchImpl || fetch;
    const url = endpointUrl || PROXY_URL;
    const l = wikiLang(lang);
    const payloadClaims = (claims || []).slice(0, 12).map(function (c, i) {
      const item = {
        id: String(c.id || ("c" + (i + 1))),
        text: String(c.text || "").trim().slice(0, 400)
      };
      if (c.wikiContext && String(c.wikiContext).trim()) {
        item.wikiContext = String(c.wikiContext).trim().slice(0, 450);
      }
      return item;
    }).filter(function (c) { return c.text.length > 0; });

    if (!payloadClaims.length) {
      return { provider: "cloudflare-workers-ai", model: "workers-ai", results: {} };
    }

    const res = await f(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: l, claims: payloadClaims })
    });

    if (res.status === 429) {
      let msg = "";
      try { const j429 = await res.json(); msg = j429.message || ""; } catch (e) {}
      return { provider: "cloudflare-workers-ai", model: "workers-ai", rateLimited: true, message: msg, results: {} };
    }
    if (!res.ok) throw new Error("HTTP " + res.status);

    const j = await res.json();
    const out = {};
    (j.results || []).forEach(function (r) {
      if (!r || !r.id) return;
      const st = r.status === "contradicted" || r.status === "supported" ? r.status : "unverified";
      const sources = Array.isArray(r.sources)
        ? r.sources.filter(function (s) {
            return s && typeof s.url === "string" && s.url.indexOf("https://") === 0 && typeof s.title === "string" && s.title.trim();
          }).slice(0, 3).map(function (s) {
            return {
              title: String(s.title).trim().slice(0, 200),
              source: String(s.source || "News").trim().slice(0, 80),
              pubDate: String(s.pubDate || "").trim().slice(0, 32),
              url: String(s.url).trim()
            };
          })
        : [];
      out[String(r.id)] = {
        status: st,
        verdict: st === "unverified" ? "uncertain" : st,
        reason: String(r.reason || "").replace(/\d+([.,]\d+)?\s*%/g, "").trim().slice(0, 280),
        sources: sources
      };
    });
    return {
      provider: "cloudflare-workers-ai",
      model: j.model || "workers-ai",
      remaining: typeof j.remaining === "number" ? j.remaining : null,
      results: out
    };
  }

  // ---------- Optional AI deep check (BYOK, key stays on the user's device) ----------
  const AI_ENDPOINTS = {
    groq: "https://api.groq.com/openai/v1/chat/completions",
    openrouter: "https://openrouter.ai/api/v1/chat/completions"
  };
  const AI_DEFAULT_MODELS = { groq: "openai/gpt-oss-120b", openrouter: "openrouter/auto" };

  async function aiFactCheck(statements, lang, config, fetchImpl) {
    const provider = config.provider === "openrouter" ? "openrouter" : "groq";
    const model = (config.model || "").trim() || AI_DEFAULT_MODELS[provider];
    const l = wikiLang(lang);
    const sys = "You are a careful fact-checking assistant. For each numbered statement decide: supported, contradicted, or uncertain. " +
      "Give a short honest reason (max 25 words). Never output percentages or confidence scores. If unsure, answer uncertain. " +
      "Write reasons in " + (l === "de" ? "German" : "English") + ". Return ONLY JSON: {\"results\":[{\"index\":1,\"verdict\":\"supported|contradicted|uncertain\",\"reason\":\"...\"}]}";
    const user = statements.map(function (s, i) { return (i + 1) + ". " + s; }).join("\n");
    const f = fetchImpl || fetch;
    const res = await f(AI_ENDPOINTS[provider], {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + config.key },
      body: JSON.stringify({ model: model, temperature: 0, messages: [{ role: "system", content: sys }, { role: "user", content: user }] })
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const j = await res.json();
    let content = j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content || "" : "";
    const m = content.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(m ? m[0] : content);
    const out = {};
    (parsed.results || []).forEach(function (r) {
      const v = String(r.verdict || "").toLowerCase();
      out[Number(r.index)] = {
        verdict: v === "supported" || v === "contradicted" ? v : "uncertain",
        reason: String(r.reason || "").replace(/\d+([.,]\d+)?\s*%/g, "").slice(0, 240)
      };
    });
    return { model: model, provider: provider, results: out };
  }

  return {
    VERSION: VERSION,
    wikipediaFactCheck: wikipediaFactCheck,
    parseStatement: parseStatement,
    detectLang: detectLang,
    isQuestionOrMeta: isQuestionOrMeta,
    PROXY_URL: PROXY_URL,
    proxyFactCheck: proxyFactCheck,
    aiFactCheck: aiFactCheck,
    AI_DEFAULT_MODELS: AI_DEFAULT_MODELS,
    _clearCache: function () { cache.clear(); }
  };
});

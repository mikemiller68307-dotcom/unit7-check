/* UNIT 7 Check — Deterministic Local Verification & Comparison Engine
 * 100% client-side, zero network calls, zero fabricated truth percentages.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Unit7Engine = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MULTI_ABBREV_RE = /\b(z\.\s*B\.|u\.\s*a\.|d\.\s*h\.|v\.\s*a\.|i\.\s*d\.\s*R\.|o\.\s*ä\.|s\.\s*o\.|s\.\s*u\.|u\.\s*U\.|m\.\s*E\.|e\.\s*g\.|i\.\s*e\.)/gi;
  const SINGLE_ABBREV_RE = /\b(bzw|ca|Dr|Prof|Nr|Mio|Mrd|inkl|exkl|vgl|Abb|Tab|usw|etc|Mr|Mrs|Ms|St|vs|Fig|No|Inc|Ltd|Corp|Co|Vol|Ed|Jan|Feb|Mär|Mrz|Apr|Jun|Jul|Aug|Sep|Sept|Okt|Oct|Nov|Dez|Dec|Abs|Art|Bd|Jg|Hrsg)\./gi;
  const ORDINAL_DATE_RE = /\b(\d{1,2})\.\s*(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Jahrhundert|Jh)\b/gi;
  const NUMERIC_DATE_RE = /\b\d{1,2}\.\d{1,2}\.(?:\d{2,4})?/g;
  const DECIMAL_OR_THOUSAND_RE = /\b\d+(?:\.\d+)+\b/g;

  const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"{}|\\^\x60\[\]]+/gi;
  const DOI_RE = /\b(?:doi:\s*)?(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)/gi;
  const BRACKET_REF_RE = /\[(?:(?:Quelle|Source|Ref|vgl\.?)\s*[^\]]{1,40}|\d+(?:\s*[-,–]\s*\d+)*)\]/gi;
  const PAREN_CITE_RE = /\((?:(?:vgl\.|cf\.|Quelle:|Source:)\s*)?[A-ZÄÖÜ][A-Za-zÄÖÜäöüß&\-\s.]{1,32},?\s*(?:19|20)\d{2}[a-z]?\)/g;
  const NAMED_YEAR_CITE_RE = /\b(?:laut|gemäß|nach Angaben (?:der|des|von)|according to|per)\s+(?:(?:dem|der|den|the)\s+)?[A-ZÄÖÜ][A-Za-zÄÖÜäöüß0-9\-&]{1,28}(?:\s+[A-ZÄÖÜ][A-Za-zÄÖÜäöüß0-9\-&]{1,28}){0,3}\s*\((?:19|20)\d{2}\)/g;
  const EXPLICIT_SOURCE_LABEL_RE = /\b(?:Quelle|Source)\s*:\s*[^.\n;]{3,80}/gi;

  const PLACEHOLDER_HOSTS = new Set([
    "example.com", "www.example.com", "example.org", "www.example.org",
    "example.net", "test.com", "localhost", "127.0.0.1", "domain.com",
    "website.com", "your-site.com", "yoursite.com", "sample.com", "placeholder.com"
  ]);

  const NUMBER_FACT_RE = /\b(?:\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(?:%|€|\$|(?:Prozent|percent|EUR|Euro|USD|Dollar|Mio\.?|Mrd\.?|Millionen?|Milliarden?|billion|million|thousand|km|kg|mg|Jahre|Jahren|years|Monate|months)\b)|\b(?:19\d{2}|20\d{2})\b|(?:€|\$)\s*\d+(?:[.,]\d+)*/gi;
  const SUPERLATIVE_RE = /\b(erster|erste|erstes|größter|größte|größtes|einziger|einzige|einziges|weltweit|meistverkauft\w*|schnellster|schnellste|höchster|höchste|niedrigster|niedrigste|bekanntester|bekannteste|first|largest|biggest|only|world's|worldwide|fastest|highest|lowest|best-selling|most popular)\b/gi;
  const STUDY_AUTHORITY_RE = /\b(Studien zeigen|Forschungen belegen|Untersuchungen zeigen|laut Experten|Experten sind sich einig|wissenschaftlich bewiesen|statistisch gesehen|statistisch belegt|Beweise zeigen|studies show|research shows|research proves|experts agree|experts say|scientifically proven|proven by science|data shows|evidence proves|statistics show)\b/gi;
  const ABSOLUTE_RE = /\b(immer|nie|niemals|garantiert|100\s*%|100\s*Prozent|zweifellos|beweist eindeutig|ausnahmslos|unmöglich|definitiv|alle Menschen|jeder Mensch|always|never|guaranteed|100\s*percent|undeniably|proves beyond doubt|impossible|every single|without exception|definitely|proves)\b/gi;
  const VAGUE_RE = /\b(viele sagen|manche behaupten|oft|häufig|angeblich|möglicherweise|vermutlich|scheinbar|etwaige|Experten meinen|Kritiker sagen|man sagt|es heißt|einige Quellen|some say|many experts|many people|reportedly|allegedly|apparently|often|possibly|supposedly|it is said|presumably|critics say|some sources)\b/gi;

  const NEGATION_RE = /\b(nicht|kein|keine|keinen|keinem|keiner|keines|nie|niemals|falsch|unmöglich|widerlegt|stimmt nicht|weder|unzutreffend|not|never|no|cannot|can't|doesn't|don't|didn't|isn't|aren't|wasn't|weren't|won't|false|impossible|debunked|none|neither|incorrect|untrue)\b/gi;

  const STOPWORDS = new Set([
    "aber","alle","allem","allen","aller","alles","also","ander","andere","anderem","anderen","anderer","anderes","auch","auf","aus","bei","beim","bin","bis","bist","da","dabei","dadurch","dafür","dagegen","daher","damit","danach","dann","darauf","daraus","darin","darum","darunter","das","dass","davon","davor","dazu","dein","deine","dem","den","denn","der","deren","des","deshalb","dessen","dich","die","dies","diese","diesem","diesen","dieser","dieses","dir","doch","dort","durch","ein","eine","einem","einen","einer","eines","einige","einigen","einiger","einiges","einmal","er","es","etwa","etwas","euch","euer","eure","für","gegen","gewesen","hab","habe","haben","hat","hatte","hatten","hier","hin","hinter","ich","ihm","ihn","ihnen","ihr","ihre","ihrem","ihren","ihrer","ihres","im","in","indem","ins","ist","ja","jede","jedem","jeden","jeder","jedes","jedoch","jetzt","kann","kannst","kein","keine","keinem","keinen","keiner","keines","können","könnte","machen","man","manche","manchem","manchen","mancher","manches","mein","meine","meinem","meinen","meiner","meines","mich","mir","mit","muss","musste","nach","nicht","nichts","noch","nun","nur","ob","oder","ohne","sehr","sein","seine","seinem","seinen","seiner","seines","selbst","sich","sie","sind","so","solche","solchem","solchen","solcher","solches","soll","sollte","sondern","sonst","über","um","und","uns","unser","unsere","unter","viel","vom","von","vor","während","war","waren","warst","was","weg","weil","weiter","welche","welchem","welchen","welcher","welches","wenn","wer","werde","werden","wie","wieder","will","wir","wird","wirst","wo","wollen","wollte","würde","würden","zu","zum","zur","zwar","zwischen",
    "about","above","after","again","against","all","am","an","and","any","are","as","at","be","because","been","before","being","below","between","both","but","by","can","could","did","do","does","doing","down","during","each","few","for","from","further","had","has","have","having","he","her","here","hers","herself","him","himself","his","how","if","in","into","is","it","its","itself","just","me","more","most","my","myself","no","nor","not","now","of","off","on","once","only","or","other","our","ours","ourselves","out","over","own","same","she","should","so","some","such","than","that","the","their","theirs","them","themselves","then","there","these","they","this","those","through","to","too","under","until","up","very","was","we","were","what","when","where","which","while","who","whom","why","will","with","would","you","your","yours","yourself","yourselves","also","many","much","often","still","even","may","might","must","shall","one","two","said","says","say","according"
  ]);

  function cleanTrailingPunctuation(str) {
    return str.replace(/[.,;:!?)'"»”]+$/, "");
  }

  function unique(arr) {
    return Array.from(new Set(arr));
  }

  function collectMatches(text, regex) {
    const out = [];
    const re = new RegExp(regex.source, regex.flags);
    let m;
    while ((m = re.exec(text)) !== null) {
      out.push(m[0].trim());
      if (m.index === re.lastIndex) re.lastIndex++;
    }
    return unique(out);
  }

  function splitStatements(rawText) {
    if (!rawText || typeof rawText !== "string") return [];
    const normalized = rawText.replace(/\r\n?/g, "\n").trim();
    if (!normalized) return [];

    const lines = normalized.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const statements = [];

    for (const rawLine of lines) {
      const line = rawLine.replace(/^(?:[-•*–—]|(?:\d{1,2}[.)]))\s+/, "").trim();
      if (!line) continue;

      const tokens = [];
      const mask = (str) => {
        const idx = tokens.length;
        tokens.push(str);
        return "\uE000" + idx + "\uE001";
      };

      let protectedLine = line
        .replace(URL_RE, (m) => mask(m))
        .replace(DOI_RE, (m) => mask(m))
        .replace(MULTI_ABBREV_RE, (m) => mask(m))
        .replace(ORDINAL_DATE_RE, (m) => mask(m))
        .replace(NUMERIC_DATE_RE, (m) => mask(m))
        .replace(DECIMAL_OR_THOUSAND_RE, (m) => mask(m))
        .replace(SINGLE_ABBREV_RE, (m) => mask(m));

      const parts = protectedLine.split(/(?<=[.!?…])\s+/);

      for (const part of parts) {
        const restored = part
          .replace(/\uE000(\d+)\uE001/g, (_, i) => tokens[Number(i)])
          .trim();
        if (restored.length >= 3) {
          statements.push(restored);
        }
      }
    }

    return statements;
  }

  function auditUrl(rawUrl) {
    const cleaned = cleanTrailingPunctuation(rawUrl);
    const normalizedUrl = /^https?:\/\//i.test(cleaned) ? cleaned : "https://" + cleaned;
    const reasons = [];
    let status = "ok";

    if (/\.{3}|…/.test(cleaned)) {
      status = "broken";
      reasons.push("truncated");
    }

    try {
      const parsed = new URL(normalizedUrl);
      const host = parsed.hostname.toLowerCase();
      if (PLACEHOLDER_HOSTS.has(host) || host.endsWith(".example") || host.endsWith(".invalid")) {
        status = "suspicious";
        reasons.push("placeholder_domain");
      }
      if (!host.includes(".") && host !== "localhost") {
        status = "broken";
        reasons.push("invalid_host");
      }
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        status = "suspicious";
        reasons.push("unusual_protocol");
      }
    } catch (_err) {
      status = "broken";
      reasons.push("malformed_url");
    }

    return {
      url: cleaned,
      normalizedUrl,
      status,
      reasons
    };
  }

  function extractCitationsFromText(text) {
    const rawUrls = collectMatches(text, URL_RE).map(cleanTrailingPunctuation);
    const urls = unique(rawUrls).map(auditUrl);

    const dois = [];
    const doiRe = new RegExp(DOI_RE.source, DOI_RE.flags);
    let dm;
    while ((dm = doiRe.exec(text)) !== null) {
      dois.push(cleanTrailingPunctuation(dm[1]));
    }

    const brackets = collectMatches(text, BRACKET_REF_RE);
    const parenCites = collectMatches(text, PAREN_CITE_RE);
    const namedYear = collectMatches(text, NAMED_YEAR_CITE_RE);
    const explicitLabels = collectMatches(text, EXPLICIT_SOURCE_LABEL_RE);
    const named = unique([].concat(parenCites, namedYear, explicitLabels));

    const all = unique([
      ...urls.map((u) => u.url),
      ...unique(dois).map((d) => "doi:" + d),
      ...brackets,
      ...named
    ]);

    return {
      urls,
      dois: unique(dois),
      brackets,
      named,
      all,
      suspiciousUrls: urls.filter((u) => u.status !== "ok")
    };
  }

  function isQuestionOrMeta(text) {
    const s = String(text || "").trim();
    if (/\?["'“”]?$/.test(s)) return true;
    if (/^(hallo|hi|hey|guten (tag|morgen|abend)|hello|thanks|thank you|danke|servus|moin)\b/i.test(s) && s.length < 60) return true;
    if (/^(hier (ist|sind|kommt)|im folgenden|zusammenfassung|zusammengefasst|fazit|kurz gesagt|here (is|are)|in summary|to summari[sz]e|in short|tl;dr)\b/i.test(s) && s.length < 90) return true;
    return false;
  }

  function analyzeStatement(text, index) {
    const citations = extractCitationsFromText(text);
    const hasSource = citations.all.length > 0;

    const numbers = collectMatches(text, NUMBER_FACT_RE);
    const superlatives = collectMatches(text, SUPERLATIVE_RE);
    const studyClaims = collectMatches(text, STUDY_AUTHORITY_RE);
    const absolutes = collectMatches(text, ABSOLUTE_RE);
    const vague = collectMatches(text, VAGUE_RE);

    const flags = [];
    if (hasSource) {
      flags.push("source_cited");
    }

    const hasFactualCue = numbers.length > 0 || superlatives.length > 0 || studyClaims.length > 0;
    if (!hasSource && hasFactualCue) {
      flags.push("unsourced_fact");
    }

    if (absolutes.length > 0) {
      flags.push("absolute_claim");
    }

    if (vague.length > 0) {
      flags.push("vague_phrasing");
    }

    if (flags.length === 0) {
      // Honest label: a declarative sentence without a source is an unverified claim,
      // never "neutral". Only questions / greetings / meta lines are "question_note".
      flags.push(isQuestionOrMeta(text) ? "question_note" : "unverified_claim");
    }

    let primaryStatus = flags.includes("question_note") ? "question_note" : "unverified_claim";
    if (flags.includes("unsourced_fact")) primaryStatus = "unsourced_fact";
    else if (flags.includes("absolute_claim")) primaryStatus = "absolute_claim";
    else if (flags.includes("vague_phrasing")) primaryStatus = "vague_phrasing";
    else if (flags.includes("source_cited")) primaryStatus = "source_cited";

    return {
      id: "stmt-" + (index + 1),
      index: index + 1,
      text,
      citations,
      flags,
      primaryStatus,
      reasons: {
        numbers,
        superlatives,
        studyClaims,
        absolutes,
        vague
      },
      numericTokens: extractNumericTokens(text)
    };
  }

  function analyzeText(rawText) {
    const rawStatements = splitStatements(rawText);
    const statements = rawStatements.map((s, i) => analyzeStatement(s, i));
    const sources = extractCitationsFromText(rawText || "");

    const withSource = statements.filter((s) => s.flags.includes("source_cited")).length;
    const unsourcedFacts = statements.filter((s) => s.flags.includes("unsourced_fact")).length;
    const absoluteClaims = statements.filter((s) => s.flags.includes("absolute_claim")).length;
    const vagueClaims = statements.filter((s) => s.flags.includes("vague_phrasing")).length;
    const neutralCount = statements.filter((s) => s.flags.includes("question_note")).length;
    const unverifiedCount = statements.filter((s) => s.flags.includes("unverified_claim")).length;
    const flaggedTotal = statements.filter((s) =>
      s.flags.includes("unsourced_fact") ||
      s.flags.includes("absolute_claim") ||
      s.flags.includes("vague_phrasing")
    ).length;

    return {
      text: rawText || "",
      statements,
      sources,
      summary: {
        total: statements.length,
        withSource,
        unsourcedFacts,
        absoluteClaims,
        vagueClaims,
        flaggedTotal,
        neutralCount,
        unverifiedCount,
        sourceCount: sources.all.length,
        suspiciousUrlCount: sources.suspiciousUrls.length
      }
    };
  }

  function extractKeywords(text) {
    const cleaned = (text || "")
      .toLowerCase()
      .replace(URL_RE, " ")
      .replace(/[^a-zäöüß0-9\s-]/gi, " ");
    const words = cleaned.split(/\s+/).filter((w) => {
      if (w.length < 3) return false;
      if (/^\d+$/.test(w)) return false;
      if (STOPWORDS.has(w)) return false;
      return true;
    });
    return unique(words);
  }

  function parseLocalizedNumber(numStr) {
    let s = numStr.trim();
    if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) {
      return Number(s.replace(/\./g, ""));
    }
    if (/^\d{1,3}(?:,\d{3})+$/.test(s)) {
      return Number(s.replace(/,/g, ""));
    }
    if (/^\d+,\d+$/.test(s)) {
      return Number(s.replace(",", "."));
    }
    return Number(s.replace(/,/g, ""));
  }

  function extractNumericTokens(text) {
    const tokens = [];
    const seen = new Set();

    const patterns = [
      { kind: "percent", re: /(\d+(?:[.,]\d+)?)\s*(?:%|(?:Prozent|percent)\b)/gi },
      { kind: "currency", re: /(?:(€|\$|EUR|USD)\s*(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)|(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(?:€|\$|(?:EUR|Euro|USD|Dollar)\b))/gi },
      { kind: "year", re: /\b((?:19|20)\d{2})\b/g },
      { kind: "number", re: /\b(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(Mio\.?|Mrd\.?|Millionen?|Milliarden?|million|billion|km|kg|mg|Jahre|Jahren|years|Monate|months|Stunden|hours|Tage|days)?\b/gi }
    ];

    for (const { kind, re } of patterns) {
      let m;
      while ((m = re.exec(text)) !== null) {
        const raw = m[0].trim();
        let numPart = m[1];
        if (kind === "currency") {
          numPart = m[2] || m[3];
        }
        const value = parseLocalizedNumber(numPart);
        if (!Number.isFinite(value)) continue;
        const key = kind + ":" + value;
        if (kind === "number") {
          if (seen.has("year:" + value) || seen.has("percent:" + value) || seen.has("currency:" + value)) {
            continue;
          }
        }
        if (seen.has(key)) continue;
        seen.add(key);
        tokens.push({ raw, value, kind });
      }
    }

    return tokens;
  }

  function detectNegation(text) {
    const matches = collectMatches(text, NEGATION_RE);
    return { negated: matches.length > 0, cues: matches };
  }

  function keywordOverlap(kwA, kwB) {
    if (!kwA.length || !kwB.length) return { shared: [], jaccard: 0 };
    const setB = new Set(kwB);
    const shared = kwA.filter((w) => setB.has(w));
    const unionSize = new Set([...kwA, ...kwB]).size;
    return { shared, jaccard: unionSize > 0 ? shared.length / unionSize : 0 };
  }

  function compareTexts(textA, textB) {
    const analysisA = analyzeText(textA);
    const analysisB = analyzeText(textB);

    const kwA = analysisA.statements.map((s) => extractKeywords(s.text));
    const kwB = analysisB.statements.map((s) => extractKeywords(s.text));
    const negA = analysisA.statements.map((s) => detectNegation(s.text));
    const negB = analysisB.statements.map((s) => detectNegation(s.text));

    const numberConflicts = [];
    const negationConflicts = [];
    const matchedA = new Set();
    const matchedB = new Set();
    const overlappingPairs = [];

    for (let i = 0; i < analysisA.statements.length; i++) {
      for (let j = 0; j < analysisB.statements.length; j++) {
        const stmtA = analysisA.statements[i];
        const stmtB = analysisB.statements[j];
        const { shared, jaccard } = keywordOverlap(kwA[i], kwB[j]);

        const isRelated = shared.length >= 2 || (shared.length >= 1 && jaccard >= 0.25);
        if (!isRelated) continue;

        matchedA.add(i);
        matchedB.add(j);

        if (overlappingPairs.length < 30) {
          overlappingPairs.push({
            a: stmtA,
            b: stmtB,
            sharedKeywords: shared,
            similarity: Number(jaccard.toFixed(2))
          });
        }

        const numsA = stmtA.numericTokens;
        const numsB = stmtB.numericTokens;
        if (numsA.length > 0 && numsB.length > 0) {
          const diffs = [];
          for (const na of numsA) {
            const sameKindB = numsB.filter((nb) => nb.kind === na.kind);
            if (!sameKindB.length) continue;
            const exactMatch = sameKindB.some((nb) => nb.value === na.value);
            if (!exactMatch) {
              for (const nb of sameKindB) {
                if (!numsA.some((x) => x.kind === nb.kind && x.value === nb.value)) {
                  diffs.push({ kind: na.kind, aRaw: na.raw, bRaw: nb.raw, aValue: na.value, bValue: nb.value });
                }
              }
            }
          }
          if (diffs.length > 0) {
            numberConflicts.push({
              a: stmtA,
              b: stmtB,
              sharedKeywords: shared,
              diffs: diffs.slice(0, 4)
            });
          }
        }

        if (negA[i].negated !== negB[j].negated && (shared.length >= 2 || jaccard >= 0.28)) {
          negationConflicts.push({
            a: stmtA,
            b: stmtB,
            sharedKeywords: shared,
            negatedSide: negA[i].negated ? "A" : "B",
            cues: negA[i].negated ? negA[i].cues : negB[j].cues
          });
        }
      }
    }

    const onlyInA = analysisA.statements.filter((_, i) => !matchedA.has(i));
    const onlyInB = analysisB.statements.filter((_, j) => !matchedB.has(j));

    return {
      a: analysisA,
      b: analysisB,
      numberConflicts,
      negationConflicts,
      overlappingPairs,
      onlyInA,
      onlyInB,
      metrics: {
        statementsA: analysisA.statements.length,
        statementsB: analysisB.statements.length,
        citationsA: analysisA.sources.all.length,
        citationsB: analysisB.sources.all.length,
        numberConflictCount: numberConflicts.length,
        negationConflictCount: negationConflicts.length,
        overlapCount: overlappingPairs.length,
        onlyInACount: onlyInA.length,
        onlyInBCount: onlyInB.length
      }
    };
  }

  return {
    VERSION: "2.0.0",
    splitStatements,
    auditUrl,
    extractCitationsFromText,
    extractNumericTokens,
    analyzeText,
    compareTexts,
    isQuestionOrMeta
  };
});

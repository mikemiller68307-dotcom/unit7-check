/* UNIT 7 Check — PWA Application Logic (100% client-side, DE/EN) */
(function () {
  "use strict";

  const Engine = window.Unit7Engine;
  const FactCheck = window.Unit7FactCheck;
  const STORAGE_KEY = "unit7_check_history_v1";
  const LANG_KEY = "unit7_check_lang_v1";
  const LIVE_KEY = "unit7_check_live_wiki_v2";
  const AI_KEY = "unit7_check_ai_settings_v2";

  const I18N = {
    de: {
      brandSub: "THE HUMAN LAYER · KOSTENLOS",
      installBtn: "Installieren",
      tabCheck: "Prüfen",
      tabCompare: "Vergleich",
      tabSources: "Quellen",
      tabHistory: "Verlauf",
      checkTitle: "KI-Antwort prüfen",
      checkDesc: "Füge eine Antwort von ChatGPT, Gemini, Claude oder Grok ein. UNIT 7 zerlegt sie lokal in einzelne Aussagen und zeigt dir sofort, wo Zahlen, Studien oder Behauptungen ohne Beleg stehen.",
      tryDemo: "Sofort testen:",
      demo1Label: "Demo 1: Gesundheit & Studie",
      demo2Label: "Demo 2: Finanzen & Abkürzungen",
      optionalTitle: "Titel (optional)",
      optionalTitlePlaceholder: "z. B. ChatGPT-Antwort zu Vitamin D",
      pasteAiLabel: "KI-Antwort hier einfügen",
      pasteAiPlaceholder: "Antwort aus ChatGPT, Claude, Gemini oder Grok hier einfügen...",
      runCheckBtn: "Jetzt prüfen",
      saveHistoryBtn: "Speichern",
      clearBtn: "Leeren",
      compareTitle: "Antwort A vs. Antwort B",
      compareDesc: "Vergleiche zwei KI-Antworten (z. B. ChatGPT gegen Claude) oder zwei verschiedene Durchläufe. UNIT 7 erkennt Zahlen-Abweichungen, Jahreszahlen-Konflikte und Widersprüche.",
      compareDemoLabel: "Demo-Vergleich laden",
      compareLabelA: "Antwort A (z. B. ChatGPT)",
      compareLabelB: "Antwort B (z. B. Claude / Gemini)",
      comparePlaceholderA: "Erste Antwort hier einfügen...",
      comparePlaceholderB: "Zweite Antwort hier einfügen...",
      runCompareBtn: "Vergleichen",
      sourcesTitle: "Quellen-Check",
      sourcesDesc: "Listet alle Links, DOIs und Quellenhinweise auf, warnt vor Platzhalter- oder abgeschnittenen URLs und trennt belegte von unbelegten Aussagen.",
      offlineNoticeTitle: "Offline-Check:",
      offlineNoticeBody: "Der Quellen-Check öffnet keine Links selbst. KIs erfinden manchmal echt aussehende Links — öffne wichtige URLs immer kurz selbst.",
      sourcesInputLabel: "Text auf Quellen prüfen",
      sourcesInputPlaceholder: "Text mit Links, DOIs oder [Quelle 1]-Hinweisen einfügen...",
      runSourcesBtn: "Quellen prüfen",
      syncFromCheckBtn: "Text aus Prüfen übernehmen",
      historyTitle: "Verlauf",
      historyDesc: "Privat im Speicher deines Geräts — nichts wird auf eigenen Servern gespeichert.",
      clearAllHistoryBtn: "Alles löschen",
      aboutTitle: "Über UNIT 7 Check",
      aboutWhatDoesTitle: "Was diese App macht",
      aboutWhatDoesBody: "UNIT 7 Check zerlegt KI-Antworten lokal auf deinem Gerät in einzelne Aussagen und macht transparent sichtbar, wo Zahlen, Studien-Behauptungen, starke Verallgemeinerungen, vage Formulierungen, Quellen oder Widersprüche zwischen zwei Antworten stecken.",
      aboutWhatNotTitle: "Was diese App bewusst NICHT macht",
      aboutNot1: "Keine erfundenen „87 % Wahrheit“-Prozente und kein automatisches „Wahr / Lüge“-Urteil.",
      aboutNot2: "Kein Konto, kein Tracking, keine Werbung — für 0 €. Ist der Live-Faktencheck aktiv, werden die Aussagen ohne Speicherung oder Tracking an Wikipedia und den kostenlosen UNIT 7 Cloudflare-Worker gesendet. Schaltest du ihn aus, bleibt alles 100 % lokal offline.",
      aboutNot3: "Kein Ersatz für dein eigenes Urteil: Du bleibst der Human Layer.",
      installGuideTitle: "Als App auf dem Handy installieren",
      installNowBtn: "Jetzt auf diesem Gerät installieren",
      installAndroidHint: "<strong>Android (Chrome / Edge):</strong> Menü (⋮) → „App installieren“ oder „Zum Startbildschirm hinzufügen“.",
      installIosHint: "<strong>iPhone / iPad (Safari):</strong> Unten auf das Teilen-Symbol (↑) tippen → „Zum Home-Bildschirm“.",

      flagSource: "Quelle genannt",
      flagUnsourced: "Unbelegte Faktenbehauptung",
      flagAbsolute: "Starke Verallgemeinerung",
      flagVague: "Vage Formulierung",
      flagNeutral: "Frage / Hinweis",
      flagUnverified: "Ungeprüfte Behauptung",
      wikiContradicted: "Widerspruch zu Wikipedia",
      wikiSupported: "Durch Wikipedia-Auszug gestützt",
      wikiContext: "Wikipedia-Kontext zum Nachprüfen",
      wikiPending: "Wikipedia wird abgefragt …",
      wikiUnavailable: "Wikipedia gerade nicht erreichbar — nur lokale Prüfung.",
      wikiNotFound: "Kein passender Wikipedia-Artikel gefunden.",
      wikiDiffers: "Die Wikipedia-Beschreibungen von Subjekt und Begriff unterscheiden sich — bitte selbst vergleichen.",
      wikiYearMissing: "Die genannte Jahreszahl taucht im Wikipedia-Artikel nicht auf — bitte selbst prüfen.",
      wikiSource: "Wikipedia",
      liveToggle: "Live-Faktencheck (Wikipedia + News + 0 € KI)",
      liveNewsLabel: "📰 Live-News-Quellen",
      liveOffline: "Offline — Live-Faktencheck pausiert, nur lokale Prüfung.",
      livePrivacy: "Sendet Aussagen anonym an Wikipedia & UNIT 7 KI-Check (keine Speicherung, abschaltbar).",
      statContradicted: "Widerspruch",
      statSupported: "Bestätigt / gestützt",
      statUnverified: "Ungeprüft / ohne Beleg",
      filterContradicted: "Widerspruch",
      filterUnverified: "Ungeprüft",
      aiTitle: "KI-Check (optional)",
      aiDesc: "Nicht nötig: Der kostenlose 0 € KI- & Wikipedia-Check läuft bereits automatisch mit. Wer möchte, kann hier optional seinen eigenen Groq- oder OpenRouter-Schlüssel als Override hinterlegen (bleibt nur auf diesem Gerät).",
      aiProvider: "Anbieter",
      aiKey: "Eigener API-Schlüssel",
      aiModel: "Modell",
      aiEnable: "KI-Tiefenprüfung beim Prüfen mitlaufen lassen",
      aiSave: "Speichern",
      aiDelete: "Löschen",
      aiSaved: "Gespeichert — nur auf diesem Gerät.",
      aiDeleted: "Schlüssel gelöscht.",
      aiNoKey: "Bitte zuerst einen API-Schlüssel eintragen.",
      aiLabel: "KI-Check",
      aiPillContra: "Widerspruch (KI-Check)",
      aiPillSupport: "Bestätigt (KI-Check)",
      aiPillUnverified: "Ungeprüft (KI-Check)",
      aiProxyBadge: "UNIT 7 · 0 € KI-Check",
      aiRateLimited: "Stündliches kostenloses KI-Limit erreicht — Wikipedia-Check läuft weiter.",
      aiSupported: "Bestätigt (KI-Check)",
      aiContradicted: "Widerspruch (KI-Check)",
      aiUncertain: "Ungeprüfte Behauptung",
      aiError: "KI-Check fehlgeschlagen",
      aiPending: "KI-Check läuft …",
      aiRunBtn: "KI-Tiefenprüfung",

      statTotal: "Aussagen geprüft",
      statTotalOne: "Aussage geprüft",
      statWithSource: "Mit Quelle",
      statUnsourced: "Fakten ohne Beleg",
      statVagueAbs: "Vage / stark",
      summaryCaveat: "Keine automatische Wahrheitsgarantie — aber bei den markierten Aussagen solltest du genau hinschauen.",
      filterAll: "Alle",
      filterUnsourced: "Ohne Beleg",
      filterSource: "Mit Quelle",
      filterVagueAbs: "Vage / Stark",

      reasonNumbers: "Zahlen/Daten",
      reasonSuperlatives: "Superlativ",
      reasonStudies: "Studien-/Experten-Bezug",
      reasonAbsolutes: "Absolut-Wort",
      reasonVague: "Vage Formulierung",
      reasonDetected: "Erkannt:",
      reasonNoSource: "kein Beleg verlinkt",

      verdictOk: "Geprüft / OK",
      verdictMissing: "Beleg fehlt",
      verdictDoubtful: "Zweifelhaft",
      verdictOpen: "Offen",
      notePlaceholder: "Eigene kurze Notiz (optional)...",
      verifyGoogle: "Selbst googeln",

      cmpStmtsA: "Aussagen A",
      cmpStmtsB: "Aussagen B",
      cmpNumConflicts: "Zahlen-Abweichungen",
      cmpNegConflicts: "Widerspruch-Signale",
      cmpNumSection: "Zahlen- & Jahres-Abweichungen",
      cmpNegSection: "Widerspruch-Signale (Bejahung vs. Verneinung)",
      cmpOverlapSection: "Gemeinsame Themen (in beiden)",
      cmpOnlyA: "Nur in Antwort A",
      cmpOnlyB: "Nur in Antwort B",
      cmpNoNumConflicts: "Keine offensichtlichen Zahlen- oder Jahres-Abweichungen erkannt.",
      cmpNoNegConflicts: "Keine offensichtlichen Bejahung/Verneinung-Widersprüche erkannt.",
      cmpNone: "Keine Einträge.",
      cmpTopic: "Gemeinsames Thema:",
      cmpNegCue: "Verneinung in",
      cmpCitationsNote: "Quellenhinweise: Antwort A = {a} · Antwort B = {b}",

      srcFoundTitle: "Gefundene Quellen & Verweise",
      srcNoneFound: "Keine expliziten URLs, DOIs oder Quellenmarker im Text gefunden.",
      srcUrlOk: "Format OK — bitte selbst öffnen",
      srcUrlSuspicious: "Verdächtig (Platzhalter-Domain)",
      srcUrlBroken: "Defekt / abgeschnitten",
      srcWithHeader: "Aussagen mit Quellenhinweis",
      srcWithoutHeader: "Aussagen ohne jeden Beleg",

      historyEmptyTitle: "Noch nichts gespeichert",
      historyEmptyDesc: "Prüfe eine KI-Antwort oder starte einen Vergleich und tippe auf „Speichern“, um den Bericht lokal hier abzulegen.",
      historyTypeCheck: "Einzel-Check",
      historyTypeCompare: "Vergleich A vs. B",
      btnOpen: "Öffnen",
      btnCopyReport: "Text kopieren",
      btnExportJson: "JSON",
      btnDelete: "Löschen",

      toastEmpty: "Bitte zuerst einen Text einfügen.",
      toastCompareEmpty: "Bitte sowohl Antwort A als auch Antwort B einfügen.",
      toastSaved: "Im lokalen Verlauf gespeichert.",
      toastCopied: "Bericht in die Zwischenablage kopiert.",
      toastDeleted: "Eintrag gelöscht.",
      toastClearedAll: "Verlauf komplett geleert.",
      toastSynced: "Text aus „Prüfen“ übernommen.",
      toastNoCheckText: "Im Tab „Prüfen“ steht noch kein Text.",
      confirmClearAll: "Wirklich alle gespeicherten Einträge aus diesem Browser löschen?"
    },
    en: {
      brandSub: "THE HUMAN LAYER · FREE CHECK",
      installBtn: "Install",
      tabCheck: "Check",
      tabCompare: "Compare",
      tabSources: "Sources",
      tabHistory: "History",
      checkTitle: "Check an AI answer",
      checkDesc: "Paste any answer from ChatGPT, Gemini, Claude, or Grok. UNIT 7 splits it locally into individual statements and highlights unsourced numbers, study claims, absolutes, and vague phrasing.",
      tryDemo: "Try instantly:",
      demo1Label: "Demo 1: Health & study claim",
      demo2Label: "Demo 2: Finance & abbreviations",
      optionalTitle: "Title (optional)",
      optionalTitlePlaceholder: "e.g. ChatGPT answer on Vitamin D",
      pasteAiLabel: "Paste AI answer here",
      pasteAiPlaceholder: "Paste an answer from ChatGPT, Claude, Gemini, or Grok...",
      runCheckBtn: "Check now",
      saveHistoryBtn: "Save",
      clearBtn: "Clear",
      compareTitle: "Answer A vs. Answer B",
      compareDesc: "Compare two AI answers (e.g. ChatGPT vs. Claude) or two runs. UNIT 7 highlights number/date conflicts and polarity contradictions.",
      compareDemoLabel: "Load demo comparison",
      compareLabelA: "Answer A (e.g. ChatGPT)",
      compareLabelB: "Answer B (e.g. Claude / Gemini)",
      comparePlaceholderA: "Paste first answer here...",
      comparePlaceholderB: "Paste second answer here...",
      runCompareBtn: "Compare",
      sourcesTitle: "Source Audit",
      sourcesDesc: "Lists all URLs, DOIs, and citation markers, flags placeholder or truncated links, and separates cited from unsourced statements.",
      offlineNoticeTitle: "Offline check:",
      offlineNoticeBody: "The source check does not open links itself. AIs often invent plausible-looking links — always open important URLs yourself.",
      sourcesInputLabel: "Text to audit for sources",
      sourcesInputPlaceholder: "Paste text containing URLs, DOIs, or [1] / [Source 1] markers...",
      runSourcesBtn: "Audit sources",
      syncFromCheckBtn: "Use text from Check",
      historyTitle: "History",
      historyDesc: "Stored privately on your device — nothing is stored on our own servers.",
      clearAllHistoryBtn: "Clear all",
      aboutTitle: "About UNIT 7 Check",
      aboutWhatDoesTitle: "What this app does",
      aboutWhatDoesBody: "UNIT 7 Check breaks AI answers into individual statements locally on your device and transparently flags unsourced numbers, study claims, absolutes, vague wording, citations, and conflicts between two answers.",
      aboutWhatNotTitle: "What this app deliberately does NOT do",
      aboutNot1: "No fabricated '87% true' scores and no automatic 'True / Lie' verdicts.",
      aboutNot2: "No account, no tracking, no ads — for €0. When Live fact-check is on, claims are sent to Wikipedia and the free UNIT 7 Cloudflare Worker without storing or tracking them. Switching it off keeps everything 100% local offline.",
      aboutNot3: "Not a replacement for your own judgment: you stay the Human Layer.",
      installGuideTitle: "Install as an app on your phone",
      installNowBtn: "Install on this device now",
      installAndroidHint: "<strong>Android (Chrome / Edge):</strong> Menu (⋮) → 'Install app' or 'Add to Home screen'.",
      installIosHint: "<strong>iPhone / iPad (Safari):</strong> Tap the Share icon (↑) → 'Add to Home Screen'.",

      flagSource: "Source cited",
      flagUnsourced: "Unsourced factual claim",
      flagAbsolute: "Absolute claim",
      flagVague: "Vague phrasing",
      flagNeutral: "Question / Note",
      flagUnverified: "Unverified claim",
      wikiContradicted: "Contradicts Wikipedia",
      wikiSupported: "Supported by Wikipedia excerpt",
      wikiContext: "Wikipedia context to verify",
      wikiPending: "Checking Wikipedia …",
      wikiUnavailable: "Wikipedia is currently unreachable — local check only.",
      wikiNotFound: "No matching Wikipedia article found.",
      wikiDiffers: "The Wikipedia descriptions of subject and term differ — please compare them yourself.",
      wikiYearMissing: "The stated year does not appear in the Wikipedia article — please check yourself.",
      wikiSource: "Wikipedia",
      liveToggle: "Live fact-check (Wikipedia + News + free AI)",
      liveNewsLabel: "📰 Live news sources",
      liveOffline: "Offline — live fact-check paused, local check only.",
      livePrivacy: "Sends claims anonymously to Wikipedia & UNIT 7 AI check (no storage, toggleable).",
      statContradicted: "Contradicted",
      statSupported: "Supported",
      statUnverified: "Unverified / unsourced",
      filterContradicted: "Contradiction",
      filterUnverified: "Unverified",
      aiTitle: "AI check (optional)",
      aiDesc: "Not required: the free €0 AI & Wikipedia check already runs automatically. Optionally, you can enter your own Groq or OpenRouter key as an override (stays only on this device).",
      aiProvider: "Provider",
      aiKey: "Your own API key",
      aiModel: "Model",
      aiEnable: "Run AI deep check together with Check",
      aiSave: "Save",
      aiDelete: "Delete",
      aiSaved: "Saved — only on this device.",
      aiDeleted: "Key deleted.",
      aiNoKey: "Please enter an API key first.",
      aiLabel: "AI check",
      aiPillContra: "Contradicted (AI check)",
      aiPillSupport: "Supported (AI check)",
      aiPillUnverified: "Unverified (AI check)",
      aiProxyBadge: "UNIT 7 · free AI check",
      aiRateLimited: "Hourly free AI limit reached — Wikipedia check stays active.",
      aiSupported: "Supported (AI check)",
      aiContradicted: "Contradicted (AI check)",
      aiUncertain: "Unverified claim",
      aiError: "AI check failed",
      aiPending: "AI check running …",
      aiRunBtn: "AI deep check",

      statTotal: "Statements checked",
      statTotalOne: "Statement checked",
      statWithSource: "With source",
      statUnsourced: "Unsourced facts",
      statVagueAbs: "Vague / absolute",
      summaryCaveat: "No automatic truth guarantee — but these highlighted statements are where you should look closely.",
      filterAll: "All",
      filterUnsourced: "Unsourced",
      filterSource: "With source",
      filterVagueAbs: "Vague / Absolute",

      reasonNumbers: "Numbers/dates",
      reasonSuperlatives: "Superlative",
      reasonStudies: "Study/authority cue",
      reasonAbsolutes: "Absolute wording",
      reasonVague: "Vague wording",
      reasonDetected: "Detected:",
      reasonNoSource: "no source attached",

      verdictOk: "Checked / OK",
      verdictMissing: "Missing source",
      verdictDoubtful: "Doubtful",
      verdictOpen: "Open",
      notePlaceholder: "Short personal note (optional)...",
      verifyGoogle: "Verify on Google",

      cmpStmtsA: "Statements A",
      cmpStmtsB: "Statements B",
      cmpNumConflicts: "Number conflicts",
      cmpNegConflicts: "Contradiction signals",
      cmpNumSection: "Number & Date Conflicts",
      cmpNegSection: "Contradiction Signals (Affirmative vs. Negative)",
      cmpOverlapSection: "Overlapping Topics (in both)",
      cmpOnlyA: "Only in Answer A",
      cmpOnlyB: "Only in Answer B",
      cmpNoNumConflicts: "No obvious number or date conflicts detected.",
      cmpNoNegConflicts: "No obvious affirmative/negative contradictions detected.",
      cmpNone: "No items.",
      cmpTopic: "Shared topic:",
      cmpNegCue: "Negation in",
      cmpCitationsNote: "Citations detected: Answer A = {a} · Answer B = {b}",

      srcFoundTitle: "Sources & References Found",
      srcNoneFound: "No explicit URLs, DOIs, or citation markers found in this text.",
      srcUrlOk: "Format OK — open manually to verify",
      srcUrlSuspicious: "Suspicious (placeholder domain)",
      srcUrlBroken: "Broken / truncated",
      srcWithHeader: "Statements with source reference",
      srcWithoutHeader: "Statements without any source",

      historyEmptyTitle: "Nothing saved yet",
      historyEmptyDesc: "Check an AI answer or run a comparison and tap 'Save' to store the report privately on this device.",
      historyTypeCheck: "Single Check",
      historyTypeCompare: "Compare A vs. B",
      btnOpen: "Open",
      btnCopyReport: "Copy text",
      btnExportJson: "JSON",
      btnDelete: "Delete",

      toastEmpty: "Please paste some text first.",
      toastCompareEmpty: "Please paste both Answer A and Answer B.",
      toastSaved: "Saved to local history.",
      toastCopied: "Report copied to clipboard.",
      toastDeleted: "Entry deleted.",
      toastClearedAll: "History cleared.",
      toastSynced: "Copied text from Check tab.",
      toastNoCheckText: "There is no text in the Check tab yet.",
      confirmClearAll: "Delete all saved checks from this browser?"
    }
  };

  const DEMOS = {
    de: {
      demo1: {
        title: "Demo: Vitamin D & Schlaf (KI-Antwort)",
        text: "Studien zeigen, dass 84 % aller Erwachsenen in Deutschland im Winter einen starken Vitamin-D-Mangel haben.\nDie tägliche Einnahme von 5.000 IE garantiert immer besseren Schlaf innerhalb von 7 Tagen.\nViele sagen, dass künstliches Licht abends angeblich alle Vitamine abbaut.\nLaut Robert Koch-Institut (2024) hängt der tatsächliche Bedarf stark von Jahreszeit und Aufenthalt im Freien ab [Quelle 1].\nEine Übersicht liefert auch doi:10.1038/s41586-024-00001-x."
      },
      demo2: {
        title: "Demo: E-Auto-Markt & Abkürzungen",
        text: "Dr. Weber schätzt, dass z. B. ca. 1,2 Mio. € für Ladepark Nr. 4 im Jahr 2025 investiert wurden.\nDamit sei die Firma weltweit der erste Anbieter mit 100 % Ausfallsicherheit.\nManche behaupten, dass die Förderquote möglicherweise bald sinkt.\nWeitere Zahlen stehen unter https://example.com/ladepark-studie-2025 (bitte prüfen!)."
      },
      compare: {
        a: "Das neue E-Bike-Modell wurde 2022 vorgestellt und schafft eine Reichweite von 95 km.\nDer Akku kostet 420 € als Ersatzteil.\nDas Fahrrad unterstützt schnelles Laden über USB-C im Alltag.\nDer Rahmen besteht laut Hersteller aus Aluminium.",
        b: "Das neue E-Bike-Modell wurde 2024 vorgestellt und schafft eine Reichweite von 140 km.\nDer Akku kostet 680 € als Ersatzteil.\nDas Fahrrad unterstützt kein schnelles Laden über USB-C im Alltag.\nZusätzlich ist ein GPS-Tracker ab Werk verbaut."
      }
    },
    en: {
      demo1: {
        title: "Demo: Vitamin D & Sleep (AI Answer)",
        text: "Studies show that 84% of adults in northern Europe suffer from severe vitamin D deficiency in winter.\nTaking 5,000 IU daily always guarantees better sleep within 7 days.\nSome say artificial evening light reportedly destroys vitamins in the body.\nAccording to WHO (2024), actual needs depend heavily on season and sun exposure [1].\nFurther background is listed under doi:10.1038/s41586-024-00001-x."
      },
      demo2: {
        title: "Demo: EV Market & Abbreviations",
        text: "Mr. Vance estimates e.g. $1.2 million was invested into Station No. 4 in 2025.\nThis makes the company the world's largest operator with 100 percent uptime.\nMany experts reportedly expect subsidies to drop soon.\nMore figures are linked at https://example.com/ev-report-2025."
      },
      compare: {
        a: "The new commuter e-bike launched in 2022 with a battery range of 95 km.\nA replacement battery costs $420.\nThe bike supports fast charging over USB-C for daily trips.\nThe frame is made from lightweight aluminum.",
        b: "The new commuter e-bike launched in 2024 with a battery range of 140 km.\nA replacement battery costs $680.\nThe bike does not support fast charging over USB-C for daily trips.\nIt also includes a built-in GPS tracker."
      }
    }
  };

  let lang = localStorage.getItem(LANG_KEY) === "en" ? "en" : "de";
  let currentCheck = null;
  let currentCompare = null;
  let currentSources = null;
  let deferredInstallPrompt = null;

  function pluralStatements(n, l) {
    if (l === "de") return n + (n === 1 ? " Aussage geprüft" : " Aussagen geprüft");
    return n + (n === 1 ? " statement checked" : " statements checked");
  }

  function t(key) {
    return (I18N[lang] && I18N[lang][key]) || I18N.de[key] || key;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      el.classList.add("hidden");
    }, 2600);
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_e) {
      return [];
    }
  }

  function saveHistory(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 60)));
    } catch (_e) {
      // ignore quota errors
    }
    updateHistoryBadges();
  }

  function updateHistoryBadges() {
    const count = loadHistory().length;
    ["historyBadgeDesktop", "historyBadgeMobile"].forEach(function (id) {
      const badge = document.getElementById(id);
      if (!badge) return;
      if (count > 0) {
        badge.textContent = String(count);
        badge.classList.remove("hidden");
      } else {
        badge.classList.add("hidden");
      }
    });
  }

  function applyI18n() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      const val = t(key);
      if (val.indexOf("<strong>") !== -1) {
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-placeholder");
      el.setAttribute("placeholder", t(key));
    });
    document.getElementById("btnLang").textContent = lang === "de" ? "DE · EN" : "EN · DE";

    if (currentCheck) renderCheckResults();
    if (currentCompare) renderCompareResults();
    if (currentSources) renderSourcesResults();
    renderHistory();
  }

  function switchTab(tab) {
    document.querySelectorAll(".tab-panel").forEach(function (p) {
      p.classList.remove("active");
    });
    const panel = document.getElementById("panel-" + tab);
    if (panel) panel.classList.add("active");

    document.querySelectorAll(".nav-tab").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tab);
    });

    if (tab === "history") renderHistory();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function flagLabel(flag) {
    switch (flag) {
      case "source_cited": return { text: t("flagSource"), cls: "pill-source" };
      case "unsourced_fact": return { text: t("flagUnsourced"), cls: "pill-unsourced" };
      case "absolute_claim": return { text: t("flagAbsolute"), cls: "pill-absolute" };
      case "vague_phrasing": return { text: t("flagVague"), cls: "pill-vague" };
      case "unverified_claim": return { text: t("flagUnverified"), cls: "pill-unverified" };
      case "question_note": return { text: t("flagNeutral"), cls: "pill-neutral" };
      default: return { text: t("flagNeutral"), cls: "pill-neutral" };
    }
  }

  function buildReasonText(stmt) {
    const parts = [];
    if (stmt.reasons.numbers.length) parts.push(t("reasonNumbers") + ": " + stmt.reasons.numbers.join(", "));
    if (stmt.reasons.superlatives.length) parts.push(t("reasonSuperlatives") + ": " + stmt.reasons.superlatives.join(", "));
    if (stmt.reasons.studyClaims.length) parts.push(t("reasonStudies") + ": „" + stmt.reasons.studyClaims.join("“, „") + "“");
    if (stmt.reasons.absolutes.length) parts.push(t("reasonAbsolutes") + ": " + stmt.reasons.absolutes.join(", "));
    if (stmt.reasons.vague.length) parts.push(t("reasonVague") + ": " + stmt.reasons.vague.join(", "));
    if (!parts.length) return "";
    const suffix = stmt.flags.indexOf("unsourced_fact") !== -1 ? " — " + t("reasonNoSource") : "";
    return t("reasonDetected") + " " + parts.join(" · ") + suffix;
  }

  // ---------- v2: Wikipedia live fact-check + optional AI ----------
  let checkRunId = 0;

  function liveEnabled() {
    const el = document.getElementById("toggleLiveCheck");
    return !!(el && el.checked);
  }

  function updateLiveStatus() {
    const el = document.getElementById("liveStatus");
    if (!el) return;
    if (typeof navigator.onLine === "boolean" && !navigator.onLine) el.textContent = t("liveOffline");
    else el.textContent = liveEnabled() ? t("livePrivacy") : "";
  }

  function loadAiSettings() {
    try { return JSON.parse(localStorage.getItem(AI_KEY) || "{}") || {}; } catch (e) { return {}; }
  }

  function aiConfigured() {
    const a = loadAiSettings();
    return !!(a.key && a.enabled);
  }

  function wikiLangFor(text) {
    // Use the UI language, but switch if the text is clearly in the other language.
    const de = (text.match(/\b(der|die|das|und|ist|nicht|ein|eine|mit|für|wurde|liegt)\b/gi) || []).length;
    const en = (text.match(/\b(the|and|is|not|a|an|with|for|was|of|in)\b/gi) || []).length;
    if (lang === "de" && en > de + 1) return "en";
    if (lang === "en" && de > en + 1) return "de";
    return lang;
  }

  async function runLiveChecks(runId) {
    if (!currentCheck) return;
    const stmts = currentCheck.result.statements;
    const wl = wikiLangFor(currentCheck.text);
    currentCheck.wikiLang = wl;
    const queue = stmts.filter(function (s) { return s.flags.indexOf("question_note") === -1; });
    queue.forEach(function (s) { currentCheck.wiki[s.id] = { status: "pending" }; });
    const useProxy = !aiConfigured() && typeof FactCheck.proxyFactCheck === "function" && queue.length > 0;
    if (useProxy) {
      currentCheck.ai = { pending: true, source: "proxy", results: {} };
    }
    renderCheckResults();
    let idx = 0;
    async function worker() {
      while (idx < queue.length) {
        const s = queue[idx++];
        const r = await FactCheck.wikipediaFactCheck(s.text, wl);
        if (runId !== checkRunId || !currentCheck) return;
        currentCheck.wiki[s.id] = r;
        renderCheckResults();
      }
    }
    await Promise.all([worker(), worker()]);

    if (useProxy && runId === checkRunId && currentCheck) {
      const claimsPayload = queue.slice(0, 12).map(function (s) {
        const w = currentCheck.wiki[s.id];
        const wikiCtx = w && w.evidence && w.evidence.length
          ? w.evidence.map(function (e) { return e.title + ": " + e.quote; }).join(" | ").slice(0, 420)
          : "";
        return { id: s.id, text: s.text, wikiContext: wikiCtx };
      });
      try {
        const out = await FactCheck.proxyFactCheck(claimsPayload, wl);
        if (runId !== checkRunId || !currentCheck) return;
        if (out.rateLimited) {
          currentCheck.ai = { pending: false, source: "proxy", rateLimited: true, message: out.message || t("aiRateLimited"), results: {} };
        } else {
          currentCheck.ai = { pending: false, source: "proxy", results: out.results || {}, model: out.model, provider: out.provider };
        }
      } catch (e) {
        if (runId !== checkRunId || !currentCheck) return;
        currentCheck.ai = { pending: false, source: "proxy", unavailable: true, results: {} };
      }
      renderCheckResults();
    }
  }

  async function runAiCheck(runId) {
    if (!currentCheck || !FactCheck) return;
    const a = loadAiSettings();
    if (!a.key) { showToast(t("aiNoKey")); return; }
    const stmts = currentCheck.result.statements.filter(function (s) { return s.flags.indexOf("question_note") === -1; }).slice(0, 40);
    currentCheck.ai = { pending: true, results: {} };
    renderCheckResults();
    try {
      const out = await FactCheck.aiFactCheck(stmts.map(function (s) { return s.text; }), lang, a);
      if (runId !== checkRunId || !currentCheck) return;
      const mapped = {};
      stmts.forEach(function (s, i) { if (out.results[i + 1]) mapped[s.id] = out.results[i + 1]; });
      currentCheck.ai = { pending: false, results: mapped, model: out.model, provider: out.provider };
    } catch (e) {
      if (runId !== checkRunId || !currentCheck) return;
      currentCheck.ai = { pending: false, error: String(e && e.message || e), results: {} };
    }
    renderCheckResults();
  }

  function wikiState(stmt) {
    if (!currentCheck || !currentCheck.wiki) return null;
    return currentCheck.wiki[stmt.id] || null;
  }

  function aiState(stmt) {
    if (!currentCheck || !currentCheck.ai || !currentCheck.ai.results) return null;
    const r = currentCheck.ai.results[stmt.id];
    if (!r) return null;
    const st = r.status || (r.verdict === "contradicted" || r.verdict === "supported" ? r.verdict : "unverified");
    return { status: st, verdict: r.verdict || st, reason: r.reason || "", sources: Array.isArray(r.sources) ? r.sources : [] };
  }

  function combinedStatus(stmt) {
    const w = wikiState(stmt);
    const a = aiState(stmt);
    if (w && w.status === "contradicted") return { status: "contradicted", via: "wiki" };
    if (a && a.status === "contradicted") return { status: "contradicted", via: "ai" };
    if (w && w.status === "supported") return { status: "supported", via: "wiki" };
    if (a && a.status === "supported") return { status: "supported", via: "ai" };
    return { status: "unverified", via: null };
  }

  function isUnverified(stmt) {
    const c = combinedStatus(stmt);
    if (c.status === "supported" || c.status === "contradicted") return false;
    if (stmt.flags.indexOf("question_note") !== -1) return false;
    return stmt.flags.indexOf("source_cited") === -1;
  }

  function renderWikiBox(stmt) {
    const w = wikiState(stmt);
    if (!w) return "";
    if (w.status === "skipped") return "";
    if (w.status === "pending") return '<div class="wiki-box wiki-pending"><div class="wiki-head">' + escapeHtml(t("wikiPending")) + "</div></div>";
    if (w.status === "unavailable") return '<div class="wiki-box wiki-pending"><div class="wiki-head">' + escapeHtml(t("wikiUnavailable")) + "</div></div>";
    const ev = w.evidence || [];
    if (w.status === "not_found" || !ev.length) return '<div class="wiki-box wiki-pending"><div class="wiki-head">' + escapeHtml(t("wikiNotFound")) + "</div></div>";
    let head, cls;
    if (w.status === "contradicted") { head = "✕ " + t("wikiContradicted"); cls = "wiki-contradicted"; }
    else if (w.status === "supported") { head = "✓ " + t("wikiSupported"); cls = "wiki-supported"; }
    else { head = "ℹ " + t("wikiContext"); cls = "wiki-context"; }
    const notes = [];
    if (w.status === "contradicted" && w.foundCountries && w.foundCountries.length) {
      notes.push(lang === "de"
        ? "Behauptet: " + w.claimedCountry + " · Wikipedia nennt: " + w.foundCountries.join(", ")
        : "Claimed: " + w.claimedCountry + " · Wikipedia says: " + w.foundCountries.join(", "));
    }
    if (w.definitionDiffers && w.status === "context") notes.push(t("wikiDiffers"));
    if (w.kind === "year" && w.yearFound === false) notes.push(t("wikiYearMissing"));
    const quotes = ev.map(function (e) {
      return '<blockquote class="wiki-quote">„' + escapeHtml(e.quote) + '“<cite>— <a href="' + escapeHtml(e.url) + '" target="_blank" rel="noopener noreferrer">' +
        escapeHtml(t("wikiSource")) + ": " + escapeHtml(e.title) + " ↗</a></cite></blockquote>";
    }).join("");
    return '<div class="wiki-box ' + cls + '"><div class="wiki-head">' + escapeHtml(head) + "</div>" +
      notes.map(function (n) { return '<p class="wiki-note">' + escapeHtml(n) + "</p>"; }).join("") +
      '<div class="wiki-evidence' + (ev.length > 1 ? " two" : "") + '">' + quotes + "</div></div>";
  }

  function renderAiBox(stmt) {
    if (!currentCheck || !currentCheck.ai) return "";
    const ai = currentCheck.ai;
    if (stmt.flags.indexOf("question_note") !== -1) return "";
    if (ai.pending) return '<div class="ai-result">' + escapeHtml(t("aiPending")) + "</div>";
    if (ai.rateLimited) return '<div class="ai-result">' + escapeHtml(ai.message || t("aiRateLimited")) + "</div>";
    if (ai.unavailable) return "";
    if (ai.error) return '<div class="ai-result">' + escapeHtml(t("aiError")) + " (" + escapeHtml(ai.error) + ")</div>";
    const r = aiState(stmt);
    if (!r) return "";
    const icon = r.status === "contradicted" ? "✕ " : r.status === "supported" ? "✓ " : "ℹ ";
    const label = r.status === "supported" ? t("aiSupported") : r.status === "contradicted" ? t("aiContradicted") : t("aiUncertain");
    const cls = r.status === "contradicted" ? " ai-contradicted" : r.status === "supported" ? " ai-supported" : "";
    const sourceTag = ai.source === "proxy" ? t("aiProxyBadge") : (ai.provider + " / " + ai.model);
    let newsHtml = "";
    if (r.sources && r.sources.length) {
      const itemsHtml = r.sources.map(function (src) {
        const meta = src.pubDate ? src.source + " · " + src.pubDate : src.source;
        return '<a class="news-source-link" href="' + escapeHtml(src.url) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="news-source-meta">' + escapeHtml(meta) + '</span>' +
          '<span class="news-source-title">' + escapeHtml(src.title) + ' ↗</span></a>';
      }).join("");
      newsHtml = '<div class="news-sources"><div class="news-sources-head">' + escapeHtml(t("liveNewsLabel")) + '</div><div class="news-source-list">' + itemsHtml + '</div></div>';
    }
    return '<div class="ai-result' + cls + '"><strong>' + escapeHtml(icon + label) + ":</strong> " + escapeHtml(r.reason) +
      ' <span class="muted">(' + escapeHtml(sourceTag) + ")</span>" + newsHtml + "</div>";
  }

  function runCheck(existingReviews) {
    const text = document.getElementById("checkTextInput").value.trim();
    if (!text) {
      showToast(t("toastEmpty"));
      return;
    }
    const title = document.getElementById("checkTitleInput").value.trim();
    const result = Engine.analyzeText(text);
    const reviews = existingReviews ? Object.assign({}, existingReviews) : {};
    result.statements.forEach(function (s) {
      if (!reviews[s.id]) reviews[s.id] = { verdict: "open", note: "" };
    });
    currentCheck = { title: title, text: text, result: result, reviews: reviews, filter: "all", wiki: {}, ai: null };
    const runId = ++checkRunId;
    document.getElementById("btnSaveCheck").disabled = false;
    renderCheckResults();
    updateLiveStatus();
    if (FactCheck && liveEnabled() && !(typeof navigator.onLine === "boolean" && !navigator.onLine)) {
      runLiveChecks(runId);
    }
    if (aiConfigured()) runAiCheck(runId);

    const srcInput = document.getElementById("sourcesTextInput");
    if (!srcInput.value.trim()) {
      srcInput.value = text;
      currentSources = { text: text, result: result };
      renderSourcesResults();
    }
  }

  function renderCheckResults() {
    const container = document.getElementById("checkResultsContainer");
    if (!currentCheck) {
      container.classList.add("hidden");
      container.innerHTML = "";
      return;
    }
    container.classList.remove("hidden");
    const result = currentCheck.result;
    const reviews = currentCheck.reviews;
    const filter = currentCheck.filter;
    const sum = result.summary;
    const vagueAbsCount = result.statements.filter(function (s) {
      return s.flags.indexOf("vague_phrasing") !== -1 || s.flags.indexOf("absolute_claim") !== -1;
    }).length;

    const contradictedCount = result.statements.filter(function (s) { return combinedStatus(s).status === "contradicted"; }).length;
    const supportedCount = result.statements.filter(function (s) { return combinedStatus(s).status === "supported"; }).length;
    const unverifiedTotal = result.statements.filter(isUnverified).length;
    const wikiUsed = !!(currentCheck.wiki && Object.keys(currentCheck.wiki).length) || !!(currentCheck.ai && currentCheck.ai.results && Object.keys(currentCheck.ai.results).length);

    const parts = [pluralStatements(sum.total, lang)];
    if (wikiUsed) {
      parts.push(contradictedCount + " " + (lang === "de" ? (contradictedCount === 1 ? "Widerspruch" : "Widersprüche") : (contradictedCount === 1 ? "contradiction" : "contradictions")));
      parts.push(supportedCount + " " + t("statSupported"));
    }
    parts.push(sum.withSource + " " + (lang === "de" ? "mit Quelle" : "with source"));
    parts.push(unverifiedTotal + " " + (lang === "de" ? (unverifiedTotal === 1 ? "ungeprüfte Behauptung" : "ungeprüfte Behauptungen") : (unverifiedTotal === 1 ? "unverified claim" : "unverified claims")));
    parts.push(vagueAbsCount + " " + (lang === "de" ? "vage/starke Behauptungen" : "vague/absolute claims"));
    const headline = parts.join(" · ");

    let activeFilter = filter;
    function matchesFilter(s, f) {
      if (f === "contradicted") return combinedStatus(s).status === "contradicted";
      if (f === "unsourced") return isUnverified(s);
      if (f === "source") return s.flags.indexOf("source_cited") !== -1;
      if (f === "vague_abs") return s.flags.indexOf("vague_phrasing") !== -1 || s.flags.indexOf("absolute_claim") !== -1;
      return true;
    }
    let filtered = result.statements.filter(function (s) { return matchesFilter(s, activeFilter); });
    if (activeFilter !== "all" && filtered.length === 0 && result.statements.length > 0) {
      activeFilter = "all";
      currentCheck.filter = "all";
      filtered = result.statements;
    }

    const cardsHtml = filtered.map(function (stmt) {
      const rev = reviews[stmt.id] || { verdict: "open", note: "" };
      const comb = combinedStatus(stmt);
      let pills = "";
      let cardStatus = stmt.primaryStatus;
      if (comb.status === "contradicted") {
        pills += '<span class="pill pill-wiki-contra">' + escapeHtml(comb.via === "wiki" ? t("wikiContradicted") : t("aiPillContra")) + "</span>";
        cardStatus = "wiki_contradicted";
      } else if (comb.status === "supported") {
        pills += '<span class="pill pill-wiki-support">' + escapeHtml(comb.via === "wiki" ? t("wikiSupported") : t("aiPillSupport")) + "</span>";
        cardStatus = "wiki_supported";
      }
      const shownFlags = stmt.flags.filter(function (f) {
        // Once Wikipedia or AI verifies/contradicts a claim, don't also call it "unverified".
        return !((comb.status === "supported" || comb.status === "contradicted") && (f === "unverified_claim" || f === "unsourced_fact"));
      });
      pills += shownFlags.map(function (f) {
        const info = flagLabel(f);
        return '<span class="pill ' + info.cls + '">' + escapeHtml(info.text) + "</span>";
      }).join("");
      if (isUnverified(stmt) && shownFlags.indexOf("unverified_claim") === -1 && stmt.flags.indexOf("question_note") === -1 && comb.status !== "contradicted") {
        pills += '<span class="pill pill-unverified">' + escapeHtml(t("flagUnverified")) + "</span>";
      }
      const reasonLine = buildReasonText(stmt);
      const searchUrl = "https://www.google.com/search?q=" + encodeURIComponent(stmt.text.slice(0, 180) + " -site:youtube.com -site:youtu.be -site:tiktok.com");
      const sid = escapeHtml(stmt.id);

      return [
        '<article class="stmt-card status-' + escapeHtml(cardStatus) + '" data-stmt-id="' + sid + '">',
        '  <div class="stmt-top">',
        '    <span class="stmt-index">#' + stmt.index + "</span>",
        '    <div class="badge-row">' + pills + "</div>",
        "  </div>",
        '  <p class="stmt-text">' + escapeHtml(stmt.text) + "</p>",
        reasonLine ? '  <div class="stmt-reasons">' + escapeHtml(reasonLine) + "</div>" : "",
        "  " + renderWikiBox(stmt),
        "  " + renderAiBox(stmt),
        '  <div class="stmt-controls">',
        '    <div class="review-group" role="group" aria-label="Bewertung">',
        '      <button type="button" class="review-btn ' + (rev.verdict === "ok" ? "active" : "") + '" data-verdict="ok" data-stmt="' + sid + '">' + escapeHtml(t("verdictOk")) + "</button>",
        '      <button type="button" class="review-btn ' + (rev.verdict === "missing_source" ? "active" : "") + '" data-verdict="missing_source" data-stmt="' + sid + '">' + escapeHtml(t("verdictMissing")) + "</button>",
        '      <button type="button" class="review-btn ' + (rev.verdict === "doubtful" ? "active" : "") + '" data-verdict="doubtful" data-stmt="' + sid + '">' + escapeHtml(t("verdictDoubtful")) + "</button>",
        '      <button type="button" class="review-btn ' + (rev.verdict === "open" ? "active" : "") + '" data-verdict="open" data-stmt="' + sid + '">' + escapeHtml(t("verdictOpen")) + "</button>",
        "    </div>",
        '    <a class="btn-verify-link" href="' + searchUrl + '" target="_blank" rel="noopener noreferrer">↗ ' + escapeHtml(t("verifyGoogle")) + "</a>",
        "  </div>",
        '  <input type="text" class="note-input" data-note-stmt="' + sid + '" value="' + escapeHtml(rev.note || "") + '" placeholder="' + escapeHtml(t("notePlaceholder")) + '" />',
        "</article>"
      ].join("\n");
    }).join("");

    container.innerHTML = [
      '<div class="card summary-card">',
      '  <p class="summary-headline">' + escapeHtml(headline) + "</p>",
      '  <p class="summary-caveat">' + escapeHtml(t("summaryCaveat")) + "</p>",
      '  <div class="stat-grid">',
      '    <div class="stat-box"><div class="stat-num">' + sum.total + '</div><div class="stat-label">' + escapeHtml(sum.total === 1 ? t("statTotalOne") : t("statTotal")) + "</div></div>",
      wikiUsed
        ? '    <div class="stat-box"><div class="stat-num" style="color:var(--c-contradict)">' + contradictedCount + '</div><div class="stat-label">' + escapeHtml(t("statContradicted")) + "</div></div>"
        : '    <div class="stat-box"><div class="stat-num c-source">' + sum.withSource + '</div><div class="stat-label">' + escapeHtml(t("statWithSource")) + "</div></div>",
      '    <div class="stat-box"><div class="stat-num c-unsourced">' + unverifiedTotal + '</div><div class="stat-label">' + escapeHtml(t("statUnverified")) + "</div></div>",
      wikiUsed
        ? '    <div class="stat-box"><div class="stat-num c-source">' + supportedCount + '</div><div class="stat-label">' + escapeHtml(t("statSupported")) + "</div></div>"
        : '    <div class="stat-box"><div class="stat-num c-vague">' + vagueAbsCount + '</div><div class="stat-label">' + escapeHtml(t("statVagueAbs")) + "</div></div>",
      "  </div>",
      '  <div class="filter-bar">',
      '    <button type="button" class="filter-chip ' + (activeFilter === "all" ? "active" : "") + '" data-filter="all">' + escapeHtml(t("filterAll")) + " (" + sum.total + ")</button>",
      wikiUsed ? '    <button type="button" class="filter-chip ' + (activeFilter === "contradicted" ? "active" : "") + '" data-filter="contradicted"' + (contradictedCount === 0 ? " disabled" : "") + '>' + escapeHtml(t("filterContradicted")) + " (" + contradictedCount + ")</button>" : "",
      '    <button type="button" class="filter-chip ' + (activeFilter === "unsourced" ? "active" : "") + '" data-filter="unsourced"' + (unverifiedTotal === 0 ? " disabled" : "") + '>' + escapeHtml(t("filterUnverified")) + " (" + unverifiedTotal + ")</button>",
      '    <button type="button" class="filter-chip ' + (activeFilter === "source" ? "active" : "") + '" data-filter="source"' + (sum.withSource === 0 ? " disabled" : "") + '>' + escapeHtml(t("filterSource")) + " (" + sum.withSource + ")</button>",
      '    <button type="button" class="filter-chip ' + (activeFilter === "vague_abs" ? "active" : "") + '" data-filter="vague_abs"' + (vagueAbsCount === 0 ? " disabled" : "") + '>' + escapeHtml(t("filterVagueAbs")) + " (" + vagueAbsCount + ")</button>",
      "  </div>",
      loadAiSettings().key && !aiConfigured() ? '  <div class="action-row" style="margin-top:10px;"><button type="button" class="btn-secondary" id="btnAiRunManual">✦ ' + escapeHtml(t("aiRunBtn")) + "</button></div>" : "",
      "</div>",
      cardsHtml || '<div class="empty-state">' + escapeHtml(t("cmpNone")) + "</div>"

    ].join("\n");

    const aiManual = container.querySelector("#btnAiRunManual");
    if (aiManual) aiManual.addEventListener("click", function () { runAiCheck(checkRunId); });

    container.querySelectorAll(".filter-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentCheck.filter = btn.getAttribute("data-filter");
        renderCheckResults();
      });
    });

    container.querySelectorAll(".review-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const sid = btn.getAttribute("data-stmt");
        const verdict = btn.getAttribute("data-verdict");
        if (!currentCheck.reviews[sid]) currentCheck.reviews[sid] = { verdict: "open", note: "" };
        currentCheck.reviews[sid].verdict = verdict;
        renderCheckResults();
      });
    });

    container.querySelectorAll(".note-input").forEach(function (inp) {
      inp.addEventListener("input", function () {
        const sid = inp.getAttribute("data-note-stmt");
        if (!currentCheck.reviews[sid]) currentCheck.reviews[sid] = { verdict: "open", note: "" };
        currentCheck.reviews[sid].note = inp.value;
      });
    });
  }

  function runCompare() {
    const textA = document.getElementById("compareTextA").value.trim();
    const textB = document.getElementById("compareTextB").value.trim();
    if (!textA || !textB) {
      showToast(t("toastCompareEmpty"));
      return;
    }
    const result = Engine.compareTexts(textA, textB);
    currentCompare = { textA: textA, textB: textB, result: result };
    document.getElementById("btnSaveCompare").disabled = false;
    renderCompareResults();
  }

  function renderCompareResults() {
    const container = document.getElementById("compareResultsContainer");
    if (!currentCompare) {
      container.classList.add("hidden");
      container.innerHTML = "";
      return;
    }
    container.classList.remove("hidden");
    const result = currentCompare.result;
    const m = result.metrics;
    const citationsLine = t("cmpCitationsNote")
      .replace("{a}", String(m.citationsA))
      .replace("{b}", String(m.citationsB));

    const numConflictsHtml = result.numberConflicts.length
      ? result.numberConflicts.map(function (c) {
          const chips = c.diffs.map(function (d) {
            return '<span class="pill pill-unsourced">A: ' + escapeHtml(d.aRaw) + " ≠ B: " + escapeHtml(d.bRaw) + "</span>";
          }).join("");
          return [
            '<div class="conflict-card num-conflict">',
            '  <div class="history-meta">' + escapeHtml(t("cmpTopic")) + " <strong>" + escapeHtml(c.sharedKeywords.slice(0, 5).join(", ")) + "</strong></div>",
            '  <div class="diff-chips">' + chips + "</div>",
            '  <div class="conflict-sides">',
            '    <div class="side-box"><span class="side-tag">A #' + c.a.index + "</span><div>" + escapeHtml(c.a.text) + "</div></div>",
            '    <div class="side-box"><span class="side-tag">B #' + c.b.index + "</span><div>" + escapeHtml(c.b.text) + "</div></div>",
            "  </div>",
            "</div>"
          ].join("\n");
        }).join("")
      : '<div class="card"><span class="muted">' + escapeHtml(t("cmpNoNumConflicts")) + "</span></div>";

    const negConflictsHtml = result.negationConflicts.length
      ? result.negationConflicts.map(function (c) {
          return [
            '<div class="conflict-card">',
            '  <div class="history-meta">' + escapeHtml(t("cmpTopic")) + " <strong>" + escapeHtml(c.sharedKeywords.slice(0, 5).join(", ")) + '</strong> · <span class="pill pill-danger">' + escapeHtml(t("cmpNegCue")) + " " + c.negatedSide + ": „" + escapeHtml(c.cues.join(", ")) + "“</span></div>",
            '  <div class="conflict-sides">',
            '    <div class="side-box"><span class="side-tag">A #' + c.a.index + "</span><div>" + escapeHtml(c.a.text) + "</div></div>",
            '    <div class="side-box"><span class="side-tag">B #' + c.b.index + "</span><div>" + escapeHtml(c.b.text) + "</div></div>",
            "  </div>",
            "</div>"
          ].join("\n");
        }).join("")
      : '<div class="card"><span class="muted">' + escapeHtml(t("cmpNoNegConflicts")) + "</span></div>";

    const onlyAHtml = result.onlyInA.length
      ? result.onlyInA.map(function (s) {
          return '<div class="side-box" style="margin-bottom:8px;"><span class="side-tag">A #' + s.index + "</span><div>" + escapeHtml(s.text) + "</div></div>";
        }).join("")
      : '<p class="muted">' + escapeHtml(t("cmpNone")) + "</p>";

    const onlyBHtml = result.onlyInB.length
      ? result.onlyInB.map(function (s) {
          return '<div class="side-box" style="margin-bottom:8px;"><span class="side-tag">B #' + s.index + "</span><div>" + escapeHtml(s.text) + "</div></div>";
        }).join("")
      : '<p class="muted">' + escapeHtml(t("cmpNone")) + "</p>";

    const overlapHtml = result.overlappingPairs.length
      ? result.overlappingPairs.slice(0, 10).map(function (p) {
          return [
            '<div class="card" style="padding:12px;">',
            '  <div class="history-meta">' + escapeHtml(t("cmpTopic")) + " " + escapeHtml(p.sharedKeywords.slice(0, 6).join(", ")) + "</div>",
            '  <div class="conflict-sides">',
            '    <div class="side-box"><span class="side-tag">A #' + p.a.index + "</span><div>" + escapeHtml(p.a.text) + "</div></div>",
            '    <div class="side-box"><span class="side-tag">B #' + p.b.index + "</span><div>" + escapeHtml(p.b.text) + "</div></div>",
            "  </div>",
            "</div>"
          ].join("\n");
        }).join("")
      : '<div class="card"><span class="muted">' + escapeHtml(t("cmpNone")) + "</span></div>";

    container.innerHTML = [
      '<div class="card summary-card">',
      '  <div class="stat-grid">',
      '    <div class="stat-box"><div class="stat-num">' + m.statementsA + '</div><div class="stat-label">' + escapeHtml(t("cmpStmtsA")) + "</div></div>",
      '    <div class="stat-box"><div class="stat-num">' + m.statementsB + '</div><div class="stat-label">' + escapeHtml(t("cmpStmtsB")) + "</div></div>",
      '    <div class="stat-box"><div class="stat-num c-unsourced">' + m.numberConflictCount + '</div><div class="stat-label">' + escapeHtml(t("cmpNumConflicts")) + "</div></div>",
      '    <div class="stat-box"><div class="stat-num c-contradict">' + m.negationConflictCount + '</div><div class="stat-label">' + escapeHtml(t("cmpNegConflicts")) + "</div></div>",
      "  </div>",
      '  <p class="summary-caveat" style="margin-bottom:0;">' + escapeHtml(citationsLine) + "</p>",
      "</div>",
      '<h2 class="sub-heading">' + escapeHtml(t("cmpNumSection")) + " (" + m.numberConflictCount + ")</h2>",
      numConflictsHtml,
      '<h2 class="sub-heading">' + escapeHtml(t("cmpNegSection")) + " (" + m.negationConflictCount + ")</h2>",
      negConflictsHtml,
      '<h2 class="sub-heading">' + escapeHtml(t("cmpOverlapSection")) + " (" + m.overlapCount + ")</h2>",
      overlapHtml,
      '<div class="side-columns">',
      '  <div class="card"><h3 style="margin-top:0;">' + escapeHtml(t("cmpOnlyA")) + " (" + m.onlyInACount + ")</h3>" + onlyAHtml + "</div>",
      '  <div class="card"><h3 style="margin-top:0;">' + escapeHtml(t("cmpOnlyB")) + " (" + m.onlyInBCount + ")</h3>" + onlyBHtml + "</div>",
      "</div>"
    ].join("\n");
  }

  function runSources() {
    const text = document.getElementById("sourcesTextInput").value.trim();
    if (!text) {
      showToast(t("toastEmpty"));
      return;
    }
    const result = Engine.analyzeText(text);
    currentSources = { text: text, result: result };
    renderSourcesResults();
  }

  function renderSourcesResults() {
    const container = document.getElementById("sourcesResultsContainer");
    if (!currentSources) {
      container.classList.add("hidden");
      container.innerHTML = "";
      return;
    }
    container.classList.remove("hidden");
    const result = currentSources.result;
    const src = result.sources;

    const items = [];
    src.urls.forEach(function (u) {
      const badge = u.status === "ok"
        ? '<span class="pill pill-source">' + escapeHtml(t("srcUrlOk")) + "</span>"
        : u.status === "suspicious"
          ? '<span class="pill pill-unsourced">' + escapeHtml(t("srcUrlSuspicious")) + "</span>"
          : '<span class="pill pill-danger">' + escapeHtml(t("srcUrlBroken")) + "</span>";
      const safeHref = /^https?:\/\//i.test(u.normalizedUrl) ? u.normalizedUrl : "#";
      items.push('<div class="source-item"><a href="' + escapeHtml(safeHref) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(u.url) + "</a>" + badge + "</div>");
    });
    src.dois.forEach(function (doi) {
      items.push('<div class="source-item"><a href="https://doi.org/' + encodeURIComponent(doi) + '" target="_blank" rel="noopener noreferrer">doi:' + escapeHtml(doi) + '</a><span class="pill pill-source">DOI</span></div>');
    });
    src.brackets.forEach(function (b) {
      items.push('<div class="source-item"><span>' + escapeHtml(b) + '</span><span class="pill pill-vague">Ref</span></div>');
    });
    src.named.forEach(function (n) {
      items.push('<div class="source-item"><span>' + escapeHtml(n) + '</span><span class="pill pill-source">Named</span></div>');
    });

    const withSrc = result.statements.filter(function (s) {
      return s.flags.indexOf("source_cited") !== -1;
    });
    const withoutSrc = result.statements.filter(function (s) {
      return s.flags.indexOf("source_cited") === -1;
    });

    const withSrcHtml = withSrc.length
      ? withSrc.map(function (s) {
          return '<div class="side-box" style="margin-bottom:8px;"><span class="side-tag">#' + s.index + "</span><div>" + escapeHtml(s.text) + "</div></div>";
        }).join("")
      : '<p class="muted">' + escapeHtml(t("cmpNone")) + "</p>";

    const withoutSrcHtml = withoutSrc.length
      ? withoutSrc.map(function (s) {
          return '<div class="side-box" style="margin-bottom:8px;"><span class="side-tag">#' + s.index + "</span><div>" + escapeHtml(s.text) + "</div></div>";
        }).join("")
      : '<p class="muted">' + escapeHtml(t("cmpNone")) + "</p>";

    container.innerHTML = [
      '<div class="card">',
      '  <h2 style="margin-top:0;font-size:1.05rem;">' + escapeHtml(t("srcFoundTitle")) + " (" + items.length + ")</h2>",
      items.length ? items.join("\n") : '<p class="muted">' + escapeHtml(t("srcNoneFound")) + "</p>",
      "</div>",
      '<div class="side-columns">',
      '  <div class="card"><h3 style="margin-top:0;color:var(--c-source);">' + escapeHtml(t("srcWithHeader")) + " (" + withSrc.length + ")</h3>" + withSrcHtml + "</div>",
      '  <div class="card"><h3 style="margin-top:0;color:var(--c-unsourced);">' + escapeHtml(t("srcWithoutHeader")) + " (" + withoutSrc.length + ")</h3>" + withoutSrcHtml + "</div>",
      "</div>"
    ].join("\n");
  }

  function formatRecordReport(rec) {
    const lines = [];
    lines.push("UNIT 7 CHECK — LOKALER PRÜFBERICHT / LOCAL REPORT");
    lines.push("Titel: " + rec.title);
    lines.push("Datum: " + new Date(rec.savedAt).toLocaleString(lang === "de" ? "de-DE" : "en-US"));
    lines.push("Typ: " + (rec.type === "check" ? "Single Check" : "Compare A vs B"));
    lines.push("----------------------------------------");

    if (rec.type === "check") {
      const res = Engine.analyzeText(rec.text);
      lines.push("Aussagen: " + res.summary.total + " | Mit Quelle: " + res.summary.withSource + " | Fakten ohne Beleg: " + res.summary.unsourcedFacts);
      lines.push("");
      res.statements.forEach(function (s) {
        const rev = (rec.reviews && rec.reviews[s.id]) || { verdict: "open", note: "" };
        lines.push("#" + s.index + " [" + s.flags.join(", ") + "] (Human: " + rev.verdict + ")");
        lines.push("   " + s.text);
        if (rev.note) lines.push("   Notiz: " + rev.note);
      });
    } else {
      const res = Engine.compareTexts(rec.textA, rec.textB);
      lines.push("Aussagen A: " + res.metrics.statementsA + " | Aussagen B: " + res.metrics.statementsB);
      lines.push("Zahlen-Abweichungen: " + res.metrics.numberConflictCount + " | Widerspruch-Signale: " + res.metrics.negationConflictCount);
      lines.push("");
      res.numberConflicts.forEach(function (c) {
        lines.push("[ZAHLEN-KONFLIKT] A: " + c.a.text + " || B: " + c.b.text);
      });
      res.negationConflicts.forEach(function (c) {
        lines.push("[WIDERSPRUCH] A: " + c.a.text + " || B: " + c.b.text);
      });
    }
    return lines.join("\n");
  }

  function renderHistory() {
    const container = document.getElementById("historyListContainer");
    const items = loadHistory();
    const clearBtn = document.getElementById("btnClearAllHistory");
    clearBtn.classList.toggle("hidden", items.length === 0);

    if (!items.length) {
      container.innerHTML = [
        '<div class="empty-state">',
        '  <h3 style="margin-top:0;color:var(--text);">' + escapeHtml(t("historyEmptyTitle")) + "</h3>",
        '  <p style="margin-bottom:0;">' + escapeHtml(t("historyEmptyDesc")) + "</p>",
        "</div>"
      ].join("\n");
      return;
    }

    container.innerHTML = items.map(function (rec) {
      const dateStr = new Date(rec.savedAt).toLocaleString(lang === "de" ? "de-DE" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short"
      });
      const typeBadge = rec.type === "check"
        ? '<span class="pill pill-source">' + escapeHtml(t("historyTypeCheck")) + "</span>"
        : '<span class="pill pill-vague">' + escapeHtml(t("historyTypeCompare")) + "</span>";
      const rid = escapeHtml(rec.id);

      return [
        '<article class="history-card">',
        '  <div class="stmt-top">',
        '    <span class="history-meta">' + escapeHtml(dateStr) + "</span>",
        "    " + typeBadge,
        "  </div>",
        '  <h3 class="history-title">' + escapeHtml(rec.title) + "</h3>",
        '  <div class="history-meta">' + escapeHtml(rec.summaryLine || "") + "</div>",
        '  <div class="history-actions">',
        '    <button type="button" class="btn-secondary btn-sm" data-h-open="' + rid + '">' + escapeHtml(t("btnOpen")) + "</button>",
        '    <button type="button" class="btn-ghost btn-sm" data-h-copy="' + rid + '">' + escapeHtml(t("btnCopyReport")) + "</button>",
        '    <button type="button" class="btn-ghost btn-sm" data-h-json="' + rid + '">' + escapeHtml(t("btnExportJson")) + "</button>",
        '    <button type="button" class="btn-danger-outline btn-sm" data-h-del="' + rid + '">' + escapeHtml(t("btnDelete")) + "</button>",
        "  </div>",
        "</article>"
      ].join("\n");
    }).join("");

    container.querySelectorAll("[data-h-open]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-h-open");
        const rec = loadHistory().find(function (x) { return x.id === id; });
        if (!rec) return;
        if (rec.type === "check") {
          document.getElementById("checkTitleInput").value = rec.title || "";
          document.getElementById("checkTextInput").value = rec.text || "";
          runCheck(rec.reviews || {});
          switchTab("check");
        } else {
          document.getElementById("compareTextA").value = rec.textA || "";
          document.getElementById("compareTextB").value = rec.textB || "";
          runCompare();
          switchTab("compare");
        }
      });
    });

    container.querySelectorAll("[data-h-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-h-copy");
        const rec = loadHistory().find(function (x) { return x.id === id; });
        if (!rec) return;
        const txt = formatRecordReport(rec);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            showToast(t("toastCopied"));
          }).catch(function () {
            showToast(t("toastCopied"));
          });
        }
      });
    });

    container.querySelectorAll("[data-h-json]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-h-json");
        const rec = loadHistory().find(function (x) { return x.id === id; });
        if (!rec) return;
        const blob = new Blob([JSON.stringify(rec, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "unit7-check-" + rec.id + ".json";
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      });
    });

    container.querySelectorAll("[data-h-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-h-del");
        saveHistory(loadHistory().filter(function (x) { return x.id !== id; }));
        renderHistory();
        showToast(t("toastDeleted"));
      });
    });
  }

  function init() {
    document.querySelectorAll(".nav-tab").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-tab"));
      });
    });

    document.getElementById("btnLang").addEventListener("click", function () {
      lang = lang === "de" ? "en" : "de";
      localStorage.setItem(LANG_KEY, lang);
      applyI18n();
    });

    const backdrop = document.getElementById("infoModalBackdrop");
    document.getElementById("btnInfo").addEventListener("click", function () {
      backdrop.classList.remove("hidden");
    });
    document.getElementById("btnCloseInfo").addEventListener("click", function () {
      backdrop.classList.add("hidden");
    });
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) backdrop.classList.add("hidden");
    });

    document.getElementById("btnDemo1").addEventListener("click", function () {
      const d = DEMOS[lang].demo1;
      document.getElementById("checkTitleInput").value = d.title;
      document.getElementById("checkTextInput").value = d.text;
      runCheck();
    });
    document.getElementById("btnDemo2").addEventListener("click", function () {
      const d = DEMOS[lang].demo2;
      document.getElementById("checkTitleInput").value = d.title;
      document.getElementById("checkTextInput").value = d.text;
      runCheck();
    });
    document.getElementById("btnRunCheck").addEventListener("click", function () { runCheck(); });
    document.getElementById("btnClearCheck").addEventListener("click", function () {
      document.getElementById("checkTitleInput").value = "";
      document.getElementById("checkTextInput").value = "";
      currentCheck = null;
      document.getElementById("btnSaveCheck").disabled = true;
      renderCheckResults();
    });
    document.getElementById("btnSaveCheck").addEventListener("click", function () {
      if (!currentCheck) return;
      const sum = currentCheck.result.summary;
      const autoTitle = currentCheck.title || currentCheck.text.split(/\s+/).slice(0, 7).join(" ") + "…";
      const rec = {
        id: "chk-" + Date.now(),
        type: "check",
        savedAt: new Date().toISOString(),
        title: autoTitle,
        text: currentCheck.text,
        reviews: currentCheck.reviews,
        summaryLine: sum.total + " Aussagen · " + sum.withSource + " Quelle · " + sum.unsourcedFacts + " unbelegt"
      };
      const hist = loadHistory();
      hist.unshift(rec);
      saveHistory(hist);
      showToast(t("toastSaved"));
    });

    document.getElementById("btnCompareDemo").addEventListener("click", function () {
      const d = DEMOS[lang].compare;
      document.getElementById("compareTextA").value = d.a;
      document.getElementById("compareTextB").value = d.b;
      runCompare();
    });
    document.getElementById("btnRunCompare").addEventListener("click", function () { runCompare(); });
    document.getElementById("btnClearCompare").addEventListener("click", function () {
      document.getElementById("compareTextA").value = "";
      document.getElementById("compareTextB").value = "";
      currentCompare = null;
      document.getElementById("btnSaveCompare").disabled = true;
      renderCompareResults();
    });
    document.getElementById("btnSaveCompare").addEventListener("click", function () {
      if (!currentCompare) return;
      const m = currentCompare.result.metrics;
      const rec = {
        id: "cmp-" + Date.now(),
        type: "compare",
        savedAt: new Date().toISOString(),
        title: "Vergleich: " + currentCompare.textA.split(/\s+/).slice(0, 6).join(" ") + "…",
        textA: currentCompare.textA,
        textB: currentCompare.textB,
        summaryLine: "A:" + m.statementsA + " / B:" + m.statementsB + " · " + m.numberConflictCount + " Zahlen-Konflikte · " + m.negationConflictCount + " Widersprüche"
      };
      const hist = loadHistory();
      hist.unshift(rec);
      saveHistory(hist);
      showToast(t("toastSaved"));
    });

    document.getElementById("btnRunSources").addEventListener("click", function () { runSources(); });
    document.getElementById("btnSyncSources").addEventListener("click", function () {
      const checkTxt = document.getElementById("checkTextInput").value.trim();
      if (!checkTxt) {
        showToast(t("toastNoCheckText"));
        return;
      }
      document.getElementById("sourcesTextInput").value = checkTxt;
      runSources();
      showToast(t("toastSynced"));
    });
    document.getElementById("btnClearSources").addEventListener("click", function () {
      document.getElementById("sourcesTextInput").value = "";
      currentSources = null;
      renderSourcesResults();
    });

    document.getElementById("btnClearAllHistory").addEventListener("click", function () {
      if (window.confirm(t("confirmClearAll"))) {
        saveHistory([]);
        renderHistory();
        showToast(t("toastClearedAll"));
      }
    });

    const btnInstallHeader = document.getElementById("btnInstallHeader");
    const btnInstallModal = document.getElementById("btnInstallModal");

    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      btnInstallHeader.classList.remove("hidden");
      btnInstallModal.classList.remove("hidden");
    });

    function triggerInstall() {
      if (!deferredInstallPrompt) {
        backdrop.classList.remove("hidden");
        return;
      }
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(function () {
        deferredInstallPrompt = null;
        btnInstallHeader.classList.add("hidden");
        btnInstallModal.classList.add("hidden");
      });
    }

    btnInstallHeader.addEventListener("click", triggerInstall);
    btnInstallModal.addEventListener("click", triggerInstall);

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function () {});
      });
    }

    const liveToggle = document.getElementById("toggleLiveCheck");
    if (liveToggle) {
      const savedLive = localStorage.getItem(LIVE_KEY);
      liveToggle.checked = savedLive === null ? true : savedLive === "1";
      if (typeof navigator.onLine === "boolean" && !navigator.onLine) liveToggle.checked = false;
      liveToggle.addEventListener("change", function () {
        localStorage.setItem(LIVE_KEY, liveToggle.checked ? "1" : "0");
        updateLiveStatus();
        if (currentCheck) runCheck(currentCheck.reviews);
      });
      window.addEventListener("offline", function () { liveToggle.checked = false; updateLiveStatus(); });
      window.addEventListener("online", function () {
        if (localStorage.getItem(LIVE_KEY) !== "0") liveToggle.checked = true;
        updateLiveStatus();
      });
    }

    const aiProvider = document.getElementById("aiProvider");
    const aiKeyInput = document.getElementById("aiKey");
    const aiModel = document.getElementById("aiModel");
    const aiEnabled = document.getElementById("aiEnabled");
    const aiState = document.getElementById("aiState");
    function fillAiForm() {
      const a = loadAiSettings();
      aiProvider.value = a.provider === "openrouter" ? "openrouter" : "groq";
      aiKeyInput.value = a.key || "";
      aiModel.value = a.model || "";
      aiModel.placeholder = FactCheck ? FactCheck.AI_DEFAULT_MODELS[aiProvider.value] : "";
      aiEnabled.checked = !!a.enabled;
      aiState.textContent = a.key ? (lang === "de" ? "Schlüssel auf diesem Gerät gespeichert." : "Key stored on this device.") : "";
    }
    if (aiProvider) {
      fillAiForm();
      aiProvider.addEventListener("change", function () {
        aiModel.placeholder = FactCheck ? FactCheck.AI_DEFAULT_MODELS[aiProvider.value] : "";
      });
      document.getElementById("btnAiSave").addEventListener("click", function () {
        const key = aiKeyInput.value.trim();
        if (!key) { aiState.textContent = t("aiNoKey"); return; }
        localStorage.setItem(AI_KEY, JSON.stringify({ provider: aiProvider.value, key: key, model: aiModel.value.trim(), enabled: aiEnabled.checked }));
        aiState.textContent = t("aiSaved");
        if (currentCheck) renderCheckResults();
      });
      document.getElementById("btnAiDelete").addEventListener("click", function () {
        localStorage.removeItem(AI_KEY);
        fillAiForm();
        aiState.textContent = t("aiDeleted");
        if (currentCheck) { currentCheck.ai = null; renderCheckResults(); }
      });
    }

    applyI18n();
    updateLiveStatus();
    updateHistoryBadges();
  }

  document.addEventListener("DOMContentLoaded", init);
})();

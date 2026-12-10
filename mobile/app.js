/* Français Avancé, PWA version. Everything runs on the phone: no server, no account. */
(() => {
  "use strict";

  const D = window.FA_DATA;
  const PERSONS = D.persons;
  const CLASS_LABEL = {
    verb: "Verbe", connector: "Connecteur", idiom: "Expression", formal: "Soutenu", academic: "Académique",
  };
  const CLASS_PLURAL = {
    verb: "Verbes", connector: "Connecteurs", idiom: "Expressions", formal: "Soutenu", academic: "Académique",
  };
  const CLASS_FOCUS = {
    verb: "les conjugaisons de verbes", connector: "les connecteurs logiques",
    idiom: "les expressions idiomatiques", formal: "le vocabulaire soutenu", academic: "le vocabulaire académique",
  };
  const TENSES = ["présent", "imparfait", "futur simple", "conditionnel présent", "subjonctif présent", "passé composé"];
  const VERB_NAMES = Object.keys(D.verbs);
  const TOTAL_ENTRIES = VERB_NAMES.length + D.vocab.length;
  const FA_LESSONS = window.FA_LESSONS || [];

  // ------------------------------------------------------------------ storage
  const memory = {};
  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem("fa.v1." + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) {
        return key in memory ? memory[key] : fallback;
      }
    },
    set(key, value) {
      memory[key] = value;
      try { localStorage.setItem("fa.v1." + key, JSON.stringify(value)); } catch (e) { /* private mode */ }
    },
  };

  let progress = store.get("progress", {});   // item_key -> {c, l, s, k, u, du, ls}
  let writing = store.get("writing", []);     // [{date, topic, text, ...metrics, duration}]
  let activity = store.get("activity", {});   // "YYYY-MM-DD" -> number of actions

  const save = () => {
    store.set("progress", progress);
    store.set("writing", writing);
    store.set("activity", activity);
  };

  // ------------------------------------------------------------------ settings & weekly plan
  const ACTIVITIES = {
    verbs: { emoji: "🔤", icon: "target", label: "Conjugaison", short: "Verbes" },
    vocab: { emoji: "🧩", icon: "layers", label: "Vocabulaire", short: "Vocab" },
    lesson: { emoji: "📘", icon: "bulb", label: "Fiche de grammaire", short: "Fiche" },
    writing: { emoji: "✍️", icon: "pen", label: "Écriture", short: "Écrire" },
    listening: { emoji: "🎧", icon: "headphones", label: "Écoute", short: "Écoute" },
  };
  const WEEKDAYS = [[1, "Lundi"], [2, "Mardi"], [3, "Mercredi"], [4, "Jeudi"], [5, "Vendredi"], [6, "Samedi"], [0, "Dimanche"]];
  const VOCAB_CLASSES = [...new Set(D.vocab.map((v) => v.class))];
  const DEFAULT_SETTINGS = {
    plan: { 1: ["verbs", "vocab"], 2: ["verbs", "lesson"], 3: ["vocab", "writing"], 4: ["verbs", "listening"], 5: ["vocab", "lesson"], 6: ["writing", "listening"], 0: [] },
    tenses: TENSES.slice(),
    drillCount: 5,      // questions per session
    vocabClasses: VOCAB_CLASSES.slice(),
    level: "B2",
    dailyGoal: 50,      // XP per day
    sound: true,
    haptics: true,
  };
  const SESSION_SIZES = [5, 10, 15];
  const loadSettings = () => {
    const s = { ...DEFAULT_SETTINGS, ...store.get("settings", {}) };
    s.plan = { ...DEFAULT_SETTINGS.plan, ...(s.plan || {}) };
    if (!SESSION_SIZES.includes(s.drillCount)) s.drillCount = 5; // older versions used 3
    return s;
  };
  let settings = loadSettings();
  let done = store.get("done", {});              // "YYYY-MM-DD" -> {verbs: true, ...}
  let lessonsRead = store.get("lessonsRead", {}); // lesson id -> date first completed

  const saveSettings = () => store.set("settings", settings);
  const todayPlan = () => settings.plan[new Date().getDay()] || [];
  function markDone(kind) {
    const d = today();
    if (done[d]?.[kind]) return;
    (done[d] ||= {})[kind] = true;
    store.set("done", done);
    if (todayPlan().includes(kind) && todayPlan().every((k) => done[d][k])) {
      setTimeout(() => toast("🎉 Programme du jour terminé !"), 900);
    }
  }

  // ------------------------------------------------------------------ helpers
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => isoDate();
  const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
  const norm = (s) => String(s || "").toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, " ").trim();
  const pct = (x) => `${Math.round(x * 100)}%`;
  const fmtDate = (iso) => {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  };
  const verbKey = (verb, tense, person) => `verb::${verb}::${tense}::${person}`;
  const ico = (name, cls = "") => `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const catPill = (cls) => `<span class="pill cat c-${esc(cls)}">${esc(CLASS_LABEL[cls] || cls)}</span>`;

  // ------------------------------------------------------------------ progress
  function recordAttempt(key, cls, label, correct) {
    const d = today();
    const p = progress[key] || { c: cls, l: label, s: 0, k: 0, u: false, du: "", ls: d };
    p.s += 1;
    if (correct) p.k += 1;
    p.ls = d;
    let unlockedNow = false;
    if (!p.u && p.k >= 1) {
      p.u = true;
      p.du = d;
      unlockedNow = true;
    }
    progress[key] = p;
    activity[d] = (activity[d] || 0) + 1;
    return unlockedNow;
  }

  function weightFor(key) {
    const p = progress[key];
    if (!p) return 3.0; // never seen: prioritise
    const acc = p.k / Math.max(p.s, 1);
    return Math.max(0.3, 2.0 - acc * 1.7); // weak items come back more often
  }

  function weightedSample(items, keyOf, n) {
    const pool = items.slice();
    const weights = pool.map((it) => weightFor(keyOf(it)));
    const out = [];
    while (out.length < n && pool.length) {
      const total = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * total;
      let i = 0;
      while (i < pool.length - 1 && (r -= weights[i]) > 0) i++;
      out.push(pool.splice(i, 1)[0]);
      weights.splice(i, 1);
    }
    return out;
  }

  const ALL_VERB_ITEMS = [];
  for (const verb of VERB_NAMES) {
    for (const tense of TENSES) {
      const forms = D.verbs[verb].t[tense];
      if (!forms) continue;
      PERSONS.forEach((person, i) => ALL_VERB_ITEMS.push({ verb, tense, person, form: forms[i] }));
    }
  }

  function sampleVerbDrills(onlyVerb = null, n = settings.drillCount) {
    let items = ALL_VERB_ITEMS.filter((it) => settings.tenses.includes(it.tense));
    if (!items.length) items = ALL_VERB_ITEMS;
    if (onlyVerb) {
      items = items.filter((it) => it.verb === onlyVerb);
      const locked = items.filter((it) => !progress[verbKey(it.verb, it.tense, it.person)]?.u);
      if (locked.length >= n) items = locked;
    }
    return weightedSample(items, (it) => verbKey(it.verb, it.tense, it.person), n);
  }

  function sampleVocab(cls, n = settings.drillCount) {
    let items = cls === "all" ? D.vocab.filter((v) => settings.vocabClasses.includes(v.class)) : D.vocab.filter((v) => v.class === cls);
    if (!items.length) items = D.vocab;
    return weightedSample(items, (v) => `vocab::${v.word}`, n);
  }

  // Deterministic "random" for picks that must stay the same all day.
  function seeded(str) {
    let h = 2166136261;
    for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
    return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
  }

  // The day's verb, words and grammar sheet are chosen once per day and remembered.
  function dailyPicks() {
    const d = today();
    const cached = store.get("daily", null);
    if (cached?.date === d && D.verbs[cached.verb] && FA_LESSONS.some((l) => l.id === cached.lesson)) return cached;
    const rnd = seeded(d);
    const unlockedVerbs = new Set(Object.entries(progress).filter(([k, p]) => k.startsWith("verb::") && p.u).map(([k]) => k.split("::")[1]));
    const recent = new Set(store.get("recentVerbs", []));
    let verbPool = VERB_NAMES.filter((v) => !unlockedVerbs.has(v) && !recent.has(v));
    if (!verbPool.length) verbPool = VERB_NAMES.filter((v) => !recent.has(v));
    if (!verbPool.length) verbPool = VERB_NAMES;
    const verb = verbPool[Math.floor(rnd() * verbPool.length)];
    store.set("recentVerbs", [verb, ...recent].slice(0, 30));

    let wordPool = D.vocab.filter((v) => settings.vocabClasses.includes(v.class) && !progress[`vocab::${v.word}`]?.u);
    if (wordPool.length < 3) wordPool = D.vocab.filter((v) => settings.vocabClasses.includes(v.class));
    if (wordPool.length < 3) wordPool = D.vocab;
    const words = [];
    while (words.length < 3 && wordPool.length) words.push(wordPool.splice(Math.floor(rnd() * wordPool.length), 1)[0].word);

    const unread = FA_LESSONS.filter((l) => !lessonsRead[l.id]);
    const lesson = (unread[0] || FA_LESSONS[Math.floor(rnd() * FA_LESSONS.length)]).id;
    const picks = { date: d, verb, words, lesson };
    store.set("daily", picks);
    return picks;
  }

  function dailyFocus() {
    const byClass = {};
    for (const p of Object.values(progress)) {
      if (!p.s) continue;
      (byClass[p.c] ||= []).push(p.k / p.s);
    }
    const classes = Object.entries(byClass).map(([c, a]) => [c, a.reduce((x, y) => x + y, 0) / a.length]);
    if (!classes.length) return { warn: false, text: "Pratique mixte pour commencer : les verbes de base sont un bon point de départ." };
    classes.sort((a, b) => a[1] - b[1]);
    const [c, acc] = classes[0];
    if (acc < 0.5) return { warn: true, text: `🎯 Aujourd'hui, concentre-toi sur ${CLASS_FOCUS[c] || c} (précision : ${pct(acc)}).` };
    return { warn: false, text: "✅ Ton niveau est équilibré : continue avec une pratique mixte." };
  }

  // ------------------------------------------------------------------ answer checking
  // "suis parti(e)" -> ["suis parti", "suis partie"]; handles several (...) groups.
  function variantsOf(form) {
    const parts = form.split(/\(([^)]*)\)/);
    let acc = [""];
    parts.forEach((part, i) => {
      if (i % 2 === 0) acc = acc.map((a) => a + part);
      else acc = acc.flatMap((a) => [a, a + part]);
    });
    return acc.map(norm);
  }

  const PRONOUNS = {
    "je": ["je ", "j'"], "tu": ["tu "], "il/elle/on": ["il ", "elle ", "on "],
    "nous": ["nous "], "vous": ["vous "], "ils/elles": ["ils ", "elles "],
  };

  function stripPronoun(ans, person) {
    let a = ans;
    for (const q of ["que ", "qu'"]) if (a.startsWith(q)) { a = a.slice(q.length); break; }
    for (const p of PRONOUNS[person] || []) if (a.startsWith(p)) { a = a.slice(p.length); break; }
    return a.trim();
  }

  function checkVerb(drill, raw) {
    const ans = stripPronoun(norm(raw), drill.person);
    const variants = variantsOf(drill.form);
    if (ans && variants.includes(ans)) return { ok: true };
    if (ans && variants.some((v) => fold(v) === fold(ans))) return { ok: false, hint: "Presque ! Attention aux accents." };
    return { ok: false };
  }

  function checkVocab(item, raw) {
    const ans = norm(raw).replace(/^to /, "");
    const ref = norm(item.translation);
    if (!ans) return false;
    if (ref.includes(ans) || ans.includes(ref.replace(/^to /, ""))) return true;
    return ans.split(/[\s/,;]+/).some((w) => w.length > 3 && ref.includes(w));
  }

  // ------------------------------------------------------------------ dictionary model
  function dictionaryEntries() {
    const entries = [];
    for (const v of D.vocab) {
      const p = progress[`vocab::${v.word}`];
      if (!p?.u) continue;
      entries.push({ id: `vocab::${v.word}`, kind: "vocab", word: v.word, cls: v.class, en: v.translation, example: v.example_sentence, date: p.du, seen: p.s, correct: p.k });
    }
    const verbs = {};
    for (const [key, p] of Object.entries(progress)) {
      if (!key.startsWith("verb::")) continue;
      const verb = key.split("::")[1];
      if (!D.verbs[verb]) continue;
      const e = (verbs[verb] ||= { id: `verb::${verb}`, kind: "verb", word: verb, cls: "verb", en: D.verbs[verb].en, date: "", seen: 0, correct: 0, unlockedForms: 0 });
      e.seen += p.s;
      e.correct += p.k;
      if (p.u) {
        e.unlockedForms += 1;
        if (!e.date || p.du < e.date) e.date = p.du;
      }
    }
    for (const e of Object.values(verbs)) if (e.unlockedForms > 0) entries.push(e);
    return entries;
  }

  function verbFormsTotal(verb) {
    return TENSES.filter((t) => D.verbs[verb].t[t]).length * PERSONS.length;
  }

  // ------------------------------------------------------------------ text metrics
  const CONNECTORS = Array.from(new Set([
    "néanmoins", "cependant", "en revanche", "par ailleurs", "de surcroît", "dans la mesure où",
    "étant donné que", "de ce fait", "quoique", "bien que", "afin que", "de sorte que", "en dépit de",
    "au fur et à mesure", "dans l'ensemble", "toutefois", "en outre", "par conséquent", "ainsi",
    "de plus", "or", "en effet", "notamment", "certes",
  ]));
  const tokens = (s) => (norm(s).match(/[a-zà-ÿœæ]+/g) || []);

  function analyzeText(text) {
    const words = (text.toLowerCase().match(/[a-zà-ÿœæ'’]+/gi) || []);
    const sentences = text.split(/[.!?…]+/).map((s) => s.trim()).filter(Boolean);
    const wc = words.length;
    const sc = Math.max(sentences.length, 1);
    const padded = ` ${tokens(text).join(" ")} `;
    let connectors = 0;
    for (const c of CONNECTORS) {
      const needle = ` ${tokens(c).join(" ")} `;
      let i = padded.indexOf(needle);
      while (i !== -1) { connectors++; i = padded.indexOf(needle, i + needle.length - 1); }
    }
    return {
      word_count: wc,
      sentence_count: sc,
      avg_sentence_length: Math.round((wc / sc) * 10) / 10,
      lexical_diversity: wc ? Math.round((new Set(words.map(norm)).size / wc) * 100) / 100 : 0,
      connector_count: connectors,
    };
  }

  function feedbackFor(m) {
    const tips = [];
    if (m.word_count < 60) tips.push("✏️ Développe davantage tes idées (vise 80 à 120 mots).");
    if (m.avg_sentence_length < 10) tips.push("🔗 Tes phrases sont courtes : essaie des subordonnées (bien que, dans la mesure où…).");
    if (m.avg_sentence_length > 30) tips.push("✂️ Certaines phrases sont très longues : découpe-les pour plus de clarté.");
    if (m.lexical_diversity < 0.5 && m.word_count > 30) tips.push("📚 Varie davantage ton vocabulaire.");
    if (m.connector_count === 0) tips.push("🧩 Ajoute au moins un connecteur soutenu (néanmoins, par ailleurs, étant donné que…).");
    if (!tips.length) tips.push("🎉 Très bon texte : structure, longueur et vocabulaire sont solides !");
    return tips;
  }

  // ------------------------------------------------------------------ speech
  let frVoice = null;
  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    const voices = speechSynthesis.getVoices();
    frVoice = voices.find((v) => v.lang === "fr-FR") || voices.find((v) => v.lang?.startsWith("fr")) || null;
  }
  if ("speechSynthesis" in window) {
    pickVoice();
    speechSynthesis.addEventListener?.("voiceschanged", pickVoice);
  }
  function speak(text) {
    if (!("speechSynthesis" in window)) return toast("La synthèse vocale n'est pas disponible ici.");
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\(e\)|\(s\)|\(e\)s/g, ""));
    u.lang = "fr-FR";
    if (frVoice) u.voice = frVoice;
    u.rate = 0.9;
    speechSynthesis.speak(u);
  }

  // ------------------------------------------------------------------ UI chrome
  const view = $("#view");
  const titleEl = $("#view-title");
  let cleanup = null;

  let toastTimer = null;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2800);
  }

  function openSheet(html, onMount) {
    const sheet = $("#sheet");
    $("#sheet-body").innerHTML = html;
    sheet.hidden = false;
    document.body.style.overflow = "hidden";
    onMount?.($("#sheet-body"));
  }
  function closeSheet() {
    $("#sheet").hidden = true;
    document.body.style.overflow = "";
  }
  $("#sheet").addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeSheet(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#sheet").hidden) closeSheet(); });

  function updateHeaderCount() {
    const n = dictionaryEntries().length;
    $("#tb-dico").textContent = n;
    $("#unlock-count").setAttribute("aria-label", `Dictionnaire : ${n} entrées`);
  }

  // ------------------------------------------------------------------ GAME (XP, levels, badges, rewards)
  let game = { xp: 0, daily: {}, badges: {}, bestCombo: 0, sessions: 0, perfect: 0, ...store.get("game", {}) };
  const saveGame = () => store.set("game", game);
  const xpNeed = (n) => 25 * n * (n - 1); // total XP needed to reach level n (1: 0, 2: 50, 3: 150, 4: 300…)
  function levelInfo(xp = game.xp) {
    let n = 1;
    while (xp >= xpNeed(n + 1)) n++;
    const span = xpNeed(n + 1) - xpNeed(n);
    return { level: n, cur: xp - xpNeed(n), span, frac: (xp - xpNeed(n)) / span };
  }
  const todayXP = () => game.daily[today()] || 0;
  const pending = []; // celebrations (level up, goal, badges) waiting to be shown

  function addXP(n) {
    if (!n) return;
    const levelBefore = levelInfo().level;
    const goalBefore = todayXP() >= settings.dailyGoal;
    game.xp += n;
    game.daily[today()] = todayXP() + n;
    saveGame();
    updateHeaderCount();
    const levelAfter = levelInfo().level;
    if (levelAfter > levelBefore) pending.push({ emoji: "🚀", title: `Niveau ${levelAfter} !`, sub: "Tu montes en puissance. Continue comme ça." });
    if (!goalBefore && todayXP() >= settings.dailyGoal) pending.push({ emoji: "🎯", title: "Objectif du jour atteint !", sub: `${settings.dailyGoal} XP aujourd'hui. Respect.` });
    checkBadges();
  }

  const BADGES = [
    { id: "first", emoji: "🐣", name: "Premiers pas", desc: "Termine ta première session", test: (c) => c.sessions >= 1 },
    { id: "streak3", emoji: "🔥", name: "En feu", desc: "3 jours de suite", test: (c) => c.streak >= 3 },
    { id: "streak7", emoji: "⚡", name: "Inarrêtable", desc: "7 jours de suite", test: (c) => c.streak >= 7 },
    { id: "streak30", emoji: "🏆", name: "Légende", desc: "30 jours de suite", test: (c) => c.streak >= 30 },
    { id: "words10", emoji: "📖", name: "Collection", desc: "10 entrées dans ton dico", test: (c) => c.words >= 10 },
    { id: "words50", emoji: "📚", name: "Bibliothèque", desc: "50 entrées dans ton dico", test: (c) => c.words >= 50 },
    { id: "perfect", emoji: "🎯", name: "Sans faute", desc: "Une session parfaite", test: (c) => c.perfect >= 1 },
    { id: "combo10", emoji: "🌀", name: "Combo x10", desc: "10 bonnes réponses d'affilée", test: (c) => c.bestCombo >= 10 },
    { id: "xp500", emoji: "✨", name: "500 XP", desc: "Gagne 500 XP au total", test: (c) => c.xp >= 500 },
    { id: "xp2000", emoji: "💎", name: "2000 XP", desc: "Gagne 2000 XP au total", test: (c) => c.xp >= 2000 },
    { id: "writer", emoji: "✍️", name: "Plume", desc: "Écris ton premier texte", test: (c) => c.texts >= 1 },
    { id: "scholar", emoji: "🧠", name: "Grammar nerd", desc: "Termine 5 fiches", test: (c) => c.lessons >= 5 },
    { id: "owl", emoji: "🦉", name: "Oiseau de nuit", desc: "Pratique après 23 h", test: (c) => c.hour >= 23 || c.hour < 4 },
    { id: "early", emoji: "🌅", name: "Lève-tôt", desc: "Pratique avant 8 h", test: (c) => c.hour >= 5 && c.hour < 8 },
    { id: "level5", emoji: "🚀", name: "Niveau 5", desc: "Atteins le niveau 5", test: (c) => c.level >= 5 },
  ];

  function checkBadges() {
    const c = {
      sessions: game.sessions, perfect: game.perfect, bestCombo: game.bestCombo, xp: game.xp, level: levelInfo().level,
      streak: streak(), words: dictionaryEntries().length, texts: writing.length,
      lessons: Object.keys(lessonsRead).length, hour: new Date().getHours(),
    };
    for (const b of BADGES) {
      if (game.badges[b.id] || !b.test(c)) continue;
      game.badges[b.id] = today();
      pending.push({ emoji: b.emoji, title: `Badge débloqué : ${b.name}`, sub: b.desc });
    }
    saveGame();
  }

  // Short synthesized sounds (no audio files, works offline).
  let audio = null;
  function sfx(kind) {
    if (!settings.sound) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      const notes = { ok: [659, 988], bad: [247, 185], win: [523, 659, 784, 1047] }[kind] || [];
      const t0 = audio.currentTime + 0.01;
      notes.forEach((f, i) => {
        const o = audio.createOscillator();
        const g = audio.createGain();
        o.type = kind === "bad" ? "triangle" : "sine";
        o.frequency.value = f;
        const t = t0 + i * 0.09;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + 0.22);
      });
    } catch (e) { /* no audio on this device */ }
  }
  const buzz = (pattern) => { try { if (settings.haptics && navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* ignore */ } };

  function confetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = document.createElement("canvas");
    c.className = "confetti";
    const dpr = window.devicePixelRatio || 1;
    c.width = innerWidth * dpr;
    c.height = innerHeight * dpr;
    document.body.appendChild(c);
    const ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);
    const colors = ["#5b4cf5", "#8b5cf6", "#f97316", "#22c55e", "#ec4899", "#facc15", "#3b82f6"];
    const parts = Array.from({ length: 130 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.32,
      vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 13 - 4,
      s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
      c: colors[Math.floor(Math.random() * colors.length)],
    }));
    let frames = 0;
    (function tick() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of parts) {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      }
      if (++frames < 160) requestAnimationFrame(tick); else c.remove();
    })();
  }

  // Shows the next queued celebration as a modal card; chained until the queue is empty.
  function showPending() {
    if (!pending.length || $(".celebrate")) return;
    const p = pending.shift();
    const el = document.createElement("div");
    el.className = "celebrate";
    el.innerHTML = `
      <div class="celebrate-card" role="dialog" aria-modal="true" aria-label="${esc(p.title)}">
        <div class="celebrate-emoji">${p.emoji}</div>
        <h3>${esc(p.title)}</h3>
        <p class="muted" style="margin:0 0 18px">${esc(p.sub)}</p>
        <button class="btn block">Continuer</button>
      </div>`;
    document.body.appendChild(el);
    sfx("win"); buzz([20, 40, 20]); confetti();
    const btn = $("button", el);
    btn.focus();
    btn.addEventListener("click", () => { el.remove(); showPending(); });
  }

  // ------------------------------------------------------------------ SESSIONS (one question at a time)
  const OK_LINES = ["Trop fort !", "Validé ✅", "Ça passe crème 🍦", "Impeccable ✨", "Easy 😎", "Bien joué !", "T'es chaud·e 🔥"];
  const BAD_LINES = ["Presque !", "Oups 😬", "Pas grave, on continue", "Ça arrive aux meilleur·es", "La prochaine, c'est la bonne 💪"];
  const pickLine = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const minutesFor = (n) => Math.max(1, Math.round((n * 20) / 60));

  function verbQuestion(d, mcq) {
    const q = { kind: mcq ? "verb-mcq" : "verb-type", key: verbKey(d.verb, d.tense, d.person), cls: "verb", label: `${d.verb} (${d.tense}, ${d.person})`, d, answer: d.form };
    if (mcq) {
      // Distractors: other forms of the same verb, so the choice is about the tense/person, not the verb.
      const pool = [];
      for (const t of TENSES) for (const f of D.verbs[d.verb].t[t] || []) if (f !== d.form && !pool.includes(f)) pool.push(f);
      q.options = shuffle([d.form, ...shuffle(pool).slice(0, 3)]);
    }
    return q;
  }

  function vocabQuestion(v, reverse) {
    const others = shuffle(D.vocab.filter((x) => x.word !== v.word));
    const distract = [...others.filter((x) => x.class === v.class), ...others].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);
    const base = { key: `vocab::${v.word}`, cls: v.class, label: v.word, v };
    return reverse
      ? { ...base, kind: "vocab-rev", answer: v.word, options: shuffle([v.word, ...distract.map((x) => x.word)]) }
      : { ...base, kind: "vocab-mcq", answer: v.translation, options: shuffle([v.translation, ...distract.map((x) => x.translation)]) };
  }

  const weakItems = () => Object.entries(progress).filter(([, p]) => p.s > 0 && p.k / p.s < 0.7).map(([k]) => k);

  function buildQuestions(opts) {
    const n = settings.drillCount;
    const verbsQ = (count, verb) => sampleVerbDrills(verb || null, count).map((d, i) => verbQuestion(d, i % 2 === 0));
    const vocabQ = (items) => items.map((v, i) => vocabQuestion(v, i % 2 === 1));
    if (opts.type === "verbs") return verbsQ(n, opts.verb);
    if (opts.type === "vocab") return vocabQ(opts.words || sampleVocab("all", n));
    if (opts.type === "weak") {
      return shuffle(weakItems()).slice(0, n).map((k, i) => {
        if (k.startsWith("vocab::")) {
          const v = D.vocab.find((x) => `vocab::${x.word}` === k);
          return v && vocabQuestion(v, i % 2 === 1);
        }
        const [, verb, tense, person] = k.split("::");
        const forms = D.verbs[verb]?.t[tense];
        return forms ? verbQuestion({ verb, tense, person, form: forms[PERSONS.indexOf(person)] }, i % 2 === 0) : null;
      }).filter(Boolean);
    }
    if (opts.type === "daily") {
      // Quiz du jour: today's words and verb first, then a mixed review to fill the session.
      const picks = dailyPicks();
      const words = picks.words.map((w) => D.vocab.find((x) => x.word === w)).filter(Boolean);
      const today_ = [...vocabQ(words), ...verbsQ(2, picks.verb)];
      const rest = Math.max(0, n - today_.length);
      const nv = Math.ceil(rest / 2);
      const review = [...verbsQ(nv), ...vocabQ(sampleVocab("all", rest + words.length).filter((v) => !picks.words.includes(v.word)).slice(0, rest - nv))];
      return [...shuffle(today_), ...shuffle(review)];
    }
    const nv = Math.ceil(n / 2); // mix
    return shuffle([...verbsQ(nv), ...vocabQ(sampleVocab("all", n - nv))]);
  }

  let session = null;

  function startSession(opts = { type: "mix" }) {
    const qs = buildQuestions(opts);
    if (!qs.length) {
      toast(opts.type === "weak" ? "Rien à revoir pour l'instant, bravo ! 🎉" : "Aucune question disponible.");
      return;
    }
    const here = (location.hash || "").slice(1);
    const returnTo = here && here !== "session" ? here : session?.returnTo || HOME;
    session = { opts, qs, i: 0, combo: 0, maxCombo: 0, xp: 0, correct: 0, answered: 0, mistakes: 0, phase: "q", last: null, returnTo };
    closeSheet();
    go("session");
  }

  function startFromPlan() {
    startSession({ type: "daily" });
  }

  function leaveSession() {
    const r = session?.returnTo || HOME;
    session = null;
    go(r);
  }

  function renderSession() {
    if (!session) { setTimeout(() => go(HOME)); return; }
    const s = session;
    if (s.phase === "done") { renderSessionEnd(); return; }
    const q = s.qs[s.i];
    const fb = s.phase === "fb";
    const head = { "verb-type": "Conjugue", "verb-mcq": "Choisis la bonne forme", "vocab-mcq": "Que veut dire…", "vocab-rev": "Comment dit-on…" }[q.kind];
    const prompt = q.kind.startsWith("verb")
      ? `<div class="q-big">${esc(q.d.verb)}</div>
         <div class="drill-tags" style="justify-content:center;margin:0"><span class="pill">${esc(q.d.tense)}</span><span class="pill muted">${esc(q.d.person)}</span></div>`
      : q.kind === "vocab-mcq"
        ? `<div class="q-big">${esc(q.v.word)}</div><div class="q-sub">« ${esc(q.v.example_sentence)} »</div>`
        : `<div class="q-big" style="font-size:28px">${esc(q.v.translation)}</div>`;
    const answerArea = q.kind === "verb-type"
      ? `<input type="text" id="q-input" placeholder="${esc(q.d.person.split("/")[0])} …" value="${esc(s.typed || "")}" ${fb ? "disabled" : ""}
           autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="fr" aria-label="Ta réponse">`
      : `<div class="options">${q.options.map((o, k) => {
          const state = fb ? (o === q.answer ? "right" : o === s.chosen ? "wrong" : "dim") : "";
          return `<button class="opt ${state}" data-opt="${k}" ${fb ? "disabled" : ""}>${esc(o)}</button>`;
        }).join("")}</div>`;

    view.innerHTML = `
      <div class="session">
        <div class="session-top">
          <button class="icon-btn" id="quit" aria-label="Quitter la session">${ico("x")}</button>
          <div class="sbar" role="progressbar" aria-label="Progression" aria-valuenow="${s.i}" aria-valuemin="0" aria-valuemax="${s.qs.length}"><span style="width:${Math.max(3, (s.i / s.qs.length) * 100)}%"></span></div>
          <span class="combo ${s.combo >= 3 ? "hot" : ""}" aria-label="Combo ${s.combo}">${ico("flame", "sm")}${s.combo}</span>
        </div>
        <div class="q-area">
          <div class="q-head">${head}${q.retry ? ` <span class="pill">On réessaie</span>` : ""}</div>
          ${prompt}
          ${q.kind === "vocab-mcq" ? `<button class="btn ghost" id="say" style="align-self:center">${ico("sound", "sm")} Écouter</button>` : ""}
          ${answerArea}
        </div>
        ${fb ? feedbackPanel(s.last, q) : q.kind === "verb-type" ? `<div class="session-bottom"><button class="btn block" id="check">Vérifier</button></div>` : ""}
      </div>`;

    $("#quit").addEventListener("click", () => {
      if (s.answered && !confirm("Quitter la session ? Les XP déjà gagnés sont gardés.")) return;
      leaveSession();
    });
    $("#say")?.addEventListener("click", () => speak(q.v.word));
    if (fb) {
      const next = $("#next");
      next.addEventListener("click", nextQuestion);
      next.focus({ preventScroll: true });
    } else if (q.kind === "verb-type") {
      const inp = $("#q-input");
      const submit = () => (inp.value.trim() ? submitAnswer(inp.value) : inp.focus());
      $("#check").addEventListener("click", submit);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } });
      inp.focus({ preventScroll: true });
    } else {
      $$("[data-opt]", view).forEach((b) => b.addEventListener("click", () => submitAnswer(q.options[Number(b.dataset.opt)])));
    }
  }

  function feedbackPanel(r, q) {
    return `
      <div class="fb ${r.ok ? "ok" : "bad"}" role="status">
        <div class="fb-title">${ico(r.ok ? "check" : "x")}<span>${esc(r.line)}</span></div>
        ${r.ok ? "" : `<div>Bonne réponse : <b>${esc(q.answer)}</b></div>`}
        ${r.hint ? `<div class="small">${esc(r.hint)}</div>` : ""}
        ${r.xp || r.unlocked ? `<div class="fb-extra">${r.xp ? `<span class="xp-chip">+${r.xp} XP</span>` : ""}${r.unlocked ? `<span class="xp-chip dico">📖 Nouveau dans ton dico</span>` : ""}</div>` : ""}
        <button class="btn block" id="next">Continuer</button>
      </div>`;
  }

  function submitAnswer(value) {
    const s = session;
    const q = s.qs[s.i];
    let ok;
    let hint;
    if (q.kind === "verb-type") {
      const r = checkVerb(q.d, value);
      ok = r.ok; hint = r.hint; s.typed = value;
    } else {
      ok = value === q.answer; s.chosen = value;
    }
    const unlocked = recordAttempt(q.key, q.cls, q.label, ok);
    save();
    updateHeaderCount();
    s.answered++;
    let xp = 0;
    if (ok) {
      s.correct++; s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo);
      xp = 10 + (s.combo >= 3 ? 5 : 0); // combo bonus from the 3rd right answer in a row
      s.xp += xp;
      addXP(xp);
      sfx("ok"); buzz(15);
    } else {
      s.mistakes++; s.combo = 0;
      sfx("bad"); buzz([30, 50, 30]);
      // A missed question comes back once at the end of the session.
      if (!q.retry) s.qs.push({ ...q, retry: true, options: q.options ? shuffle(q.options) : undefined });
    }
    const line = ok ? (s.combo >= 3 ? `Combo x${s.combo} 🔥` : pickLine(OK_LINES)) : pickLine(BAD_LINES);
    s.last = { ok, hint, xp, unlocked, line };
    s.phase = "fb";
    renderSession();
  }

  function nextQuestion() {
    const s = session;
    s.i++; s.phase = "q"; s.typed = ""; s.chosen = null; s.last = null;
    if (s.i >= s.qs.length) finishSession();
    renderSession();
  }

  function finishSession() {
    const s = session;
    s.phase = "done";
    s.perfect = s.mistakes === 0;
    s.bonus = 10 + (s.perfect ? 10 : 0);
    game.sessions++;
    if (s.perfect) game.perfect++;
    game.bestCombo = Math.max(game.bestCombo, s.maxCombo);
    saveGame();
    addXP(s.bonus);
    if (s.qs.some((q) => q.kind.startsWith("verb"))) markDone("verbs");
    if (s.qs.some((q) => q.kind.startsWith("vocab"))) markDone("vocab");
    if (s.opts.type === "daily" && !done[today()]?.quiz) {
      markDone("quiz");
      tourArrivalCheck(); // the train moves on; maybe a new city and its postcard
    }
  }

  function renderSessionEnd() {
    const s = session;
    const acc = s.answered ? s.correct / s.answered : 0;
    const title = (s.perfect ? "Sans faute !" : acc >= 0.8 ? "Trop fort !" : acc >= 0.5 ? "Pas mal du tout !" : "On lâche rien !").replace(" !", " !");
    const goal = settings.dailyGoal;
    const tx = todayXP();
    view.innerHTML = `
      <div class="session end">
        <div class="end-emoji">${s.perfect ? "🏆" : acc >= 0.5 ? "🎉" : "💪"}</div>
        <h2 class="end-title">${title}</h2>
        <p class="muted" style="margin:0 0 20px">Session terminée${s.perfect ? " · bonus sans faute +10 XP" : ""}</p>
        <div class="stats-grid">
          <div class="stat" style="--c:#f59e0b"><div class="tile-ico">${ico("sparkle")}</div><div class="n">+${s.xp + s.bonus}</div><div class="l">XP gagnés</div></div>
          <div class="stat" style="--c:#16a34a"><div class="tile-ico">${ico("target")}</div><div class="n">${pct(acc)}</div><div class="l">précision</div></div>
          <div class="stat" style="--c:#f97316"><div class="tile-ico">${ico("flame")}</div><div class="n">x${s.maxCombo}</div><div class="l">meilleur combo</div></div>
        </div>
        <div class="card" style="text-align:left">
          <div class="row spread small"><b>Objectif du jour</b><span class="muted">${Math.min(tx, goal)}/${goal} XP</span></div>
          <div class="progress-bar xp" style="margin-top:8px"><span style="width:${Math.min(1, tx / goal) * 100}%"></span></div>
        </div>
        <div class="session-bottom">
          <button class="btn block" id="again">${ico("refresh")} Encore une</button>
          <button class="btn secondary block" id="finish" style="margin-top:10px">Terminer</button>
        </div>
      </div>`;
    if (!s.celebrated) {
      s.celebrated = true;
      confetti(); sfx("win"); buzz([20, 40, 20]);
      setTimeout(showPending, 900);
    }
    $("#again").addEventListener("click", () => startSession(s.opts.type === "vocab" && s.opts.words ? { type: "vocab" } : s.opts));
    $("#finish").addEventListener("click", leaveSession);
  }

  // ------------------------------------------------------------------ PRACTICE (home of the sessions)
  // Kept for code that still sets these fields (settings, reset); sessions are built fresh each time.
  const practice = { mode: "verbs", focusVerb: null, verbDrills: null, verbResults: null, verbAnswers: [], vocabClass: "all", vocabDrills: null, vocabResults: null, vocabAnswers: [], modeChosen: false };

  const ACTIVITY_TARGET = {
    verbs: () => startSession({ type: "verbs" }),
    vocab: () => startSession({ type: "vocab" }),
    lesson: () => { go("learn"); setTimeout(() => openLesson(dailyPicks().lesson), 50); },
    writing: () => go("write"),
    listening: () => go("listen"),
  };

  function greeting() {
    const h = new Date().getHours();
    return h >= 5 && h < 18 ? "Bonjour" : "Bonsoir";
  }

  function ringHtml(fraction, label, aria) {
    const r = 27;
    const c = 2 * Math.PI * r;
    return `<div class="ring" role="img" aria-label="${esc(aria || label)}">
      <svg viewBox="0 0 64 64"><circle class="track" cx="32" cy="32" r="${r}"/><circle class="bar" cx="32" cy="32" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.min(1, fraction))}"/></svg>
      <span>${label}</span></div>`;
  }

  // Apprendre's main action: the general quiz (today's words + verb, then review).
  function quizCardHtml() {
    const st = streak();
    const L = levelInfo();
    const tx = todayXP();
    const goal = settings.dailyGoal;
    const n = Math.max(settings.drillCount, 5);
    const doneQuiz = done[today()]?.quiz;
    const title = (doneQuiz ? "Quiz fait, bravo !" : `${greeting()} ! On teste ?`).replace(/ ([!?])/g, " $1");
    return `
      <section class="hero">
        <div class="hero-top">
          <div><div class="title">${esc(title)}</div><div class="eyebrow" style="text-transform:none;margin-top:4px">Les mots et le verbe du jour, plus un peu de révision.</div></div>
          ${ringHtml(tx / goal, `${Math.min(tx, goal)}<small>/${goal}</small>`, `${tx} XP sur ${goal} aujourd'hui`)}
        </div>
        <div class="hero-stats">
          <span>${ico("flame", "sm")} ${st} jour${st > 1 ? "s" : ""}</span>
          <span>⭐ Niveau ${L.level}</span>
          <span>${ico("clock", "sm")} ~${minutesFor(n)} min</span>
        </div>
        <button class="btn block start-btn" id="start-main">${ico("zap", "fill")} ${doneQuiz ? "Refaire le quiz" : `Commencer · ${n} questions`}</button>
      </section>`;
  }

  // The weekly plan's checklist for today (shown on Progrès).
  function planCardHtml() {
    const plan = todayPlan();
    const doneToday = done[today()] || {};
    const day = new Date().toLocaleDateString("fr-FR", { weekday: "long" });
    if (!plan.length) {
      return `<div class="card row spread"><span>😴 <b style="text-transform:capitalize">${esc(day)}</b> : jour de repos</span><button class="btn ghost" data-go-settings>Modifier</button></div>`;
    }
    const n = plan.filter((k) => doneToday[k]).length;
    return `
      <div class="card plan-card">
        <div class="row spread" style="margin-bottom:8px"><b style="text-transform:capitalize">${esc(day)}</b><span class="small muted">${n}/${plan.length} · <button class="btn ghost small" data-go-settings style="padding:0">Modifier</button></span></div>
        ${plan.map((k) => `<button class="plan-row ${doneToday[k] ? "done" : ""}" data-activity="${k}">
          <span class="m-check">${ico("check")}</span>
          <span>${esc(ACTIVITIES[k].label)}</span>
          <span class="muted">${ico("chevron", "sm")}</span>
        </button>`).join("")}
      </div>`;
  }

  function wireTodayCard(root) {
    $("#start-main", root)?.addEventListener("click", startFromPlan);
    $$("[data-activity]", root).forEach((b) => b.addEventListener("click", () => ACTIVITY_TARGET[b.dataset.activity]()));
    $$("[data-go-settings]", root).forEach((b) => b.addEventListener("click", () => go("settings")));
  }

  function gameStripHtml() {
    const L = levelInfo();
    const tx = todayXP();
    const goal = settings.dailyGoal;
    return `
      <div class="card game-strip">
        <div class="lvl-badge" aria-label="Niveau ${L.level}">${L.level}</div>
        <div style="flex:1;min-width:0">
          <div class="row spread small"><b>Niveau ${L.level}</b><span class="muted">${L.cur}/${L.span} XP</span></div>
          <div class="progress-bar xp" style="margin-top:6px"><span style="width:${L.frac * 100}%"></span></div>
          <div class="small muted" style="margin-top:6px">Aujourd'hui : <b style="color:var(--text)">${tx}/${goal} XP</b></div>
        </div>
        <div class="streak-chip" aria-label="${streak()} jours de suite">${ico("flame")}<span>${streak()}</span></div>
      </div>`;
  }

  function renderPractice() {
    titleEl.textContent = "Pratique";
    const f = dailyFocus();
    const n = settings.drillCount;
    const weak = weakItems().length;
    const read = Object.keys(lessonsRead).length;
    const sizeMeta = `${n} questions · ~${minutesFor(n)} min`;
    const tiles = [
      ["verbs", "target", "Verbes", "Conjugaison", "var(--c-verb)", sizeMeta],
      ["vocab", "layers", "Vocabulaire", "Mots et expressions", "var(--c-connector)", sizeMeta],
      ["grammar", "bulb", "Grammaire", "Fiches + mini-quiz", "var(--c-formal)", `${read}/${FA_LESSONS.length} fiches`],
      ["weak", "refresh", "Points faibles", weak ? `${weak} à revoir` : "Rien à revoir 🎉", "var(--c-idiom)", sizeMeta],
    ];
    view.innerHTML = `
      ${f.warn ? `<div class="card banner warn small row">${ico("sparkle", "sm")}<span>${esc(f.text.replace(/^🎯\s*/, ""))}</span></div>` : ""}
      <h2>Que veux-tu travailler ?</h2>
      <div class="tiles">
        ${tiles.map(([type, icon, title, sub, c, meta]) => `
          <button class="tile" data-start="${type}" style="--c:${c}">
            <span class="tile-ico">${ico(icon)}</span>
            <span class="tile-title">${title}</span>
            <span class="tile-sub">${sub}</span>
            <span class="tile-meta">${meta}</span>
          </button>`).join("")}
      </div>`;
    $$("[data-start]", view).forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.start === "grammar") openLessonsSheet();
      else startSession({ type: b.dataset.start });
    }));
  }

  // ------------------------------------------------------------------ DICTIONARY
  const dico = { q: "", cls: "all", sort: "az" };

  function renderDico() {
    titleEl.textContent = "Dictionnaire";
    const all = dictionaryEntries();

    if (!all.length) {
      view.innerHTML = `
        <div class="card empty">
          <div class="big">${ico("book")}</div>
          <h2 style="margin-top:12px">Ton dictionnaire est vide</h2>
          <p class="muted">Chaque mot ou verbe que tu réussis en pratique vient s'ajouter ici, avec sa traduction, un exemple et ses conjugaisons.</p>
          <button class="btn" id="go-practice">Commencer à pratiquer</button>
        </div>`;
      $("#go-practice").addEventListener("click", () => go("practice"));
      return;
    }

    const counts = { all: all.length };
    for (const e of all) counts[e.cls] = (counts[e.cls] || 0) + 1;
    const totals = { verb: VERB_NAMES.length };
    for (const v of D.vocab) totals[v.class] = (totals[v.class] || 0) + 1;
    const classOrder = ["verb", "connector", "idiom", "formal", "academic"].filter((c) => totals[c]);

    view.innerHTML = `
      <div class="card">
        <div class="meter">
          <div class="big-num">${all.length}</div>
          <div style="flex:1">
            <div class="row spread small"><span class="muted">sur ${TOTAL_ENTRIES} entrées débloquées</span><b>${pct(all.length / TOTAL_ENTRIES)}</b></div>
            <div class="progress-bar" style="margin-top:6px"><span style="width:${(all.length / TOTAL_ENTRIES) * 100}%"></span></div>
          </div>
        </div>
      </div>
      <div class="search">${ico("search")}<input type="search" id="dico-q" placeholder="Chercher un mot ou une traduction…" value="${esc(dico.q)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Chercher dans le dictionnaire"></div>
      <div class="chips" role="group" aria-label="Filtrer" style="margin-top:12px">
        <button class="chip" data-cls="all" aria-pressed="${dico.cls === "all"}">Tout · ${counts.all}</button>
        ${classOrder.map((c) => `<button class="chip" data-cls="${c}" aria-pressed="${dico.cls === c}">${CLASS_PLURAL[c]} · ${counts[c] || 0}/${totals[c]}</button>`).join("")}
      </div>
      <div class="row spread" style="margin-bottom:8px">
        <span class="muted small" id="dico-count"></span>
        <div class="segmented" style="margin:0;width:170px" role="group" aria-label="Trier">
          <button data-sort="az" aria-pressed="${dico.sort === "az"}" style="padding:5px;font-size:13px">A–Z</button>
          <button data-sort="recent" aria-pressed="${dico.sort === "recent"}" style="padding:5px;font-size:13px">Récents</button>
        </div>
      </div>
      <div id="dico-list"></div>`;

    const draw = () => {
      const q = fold(norm(dico.q));
      let list = all.filter((e) => (dico.cls === "all" || e.cls === dico.cls) &&
        (!q || fold(norm(e.word)).includes(q) || fold(norm(e.en)).includes(q)));
      if (dico.sort === "az") list.sort((a, b) => a.word.localeCompare(b.word, "fr"));
      else list.sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.word.localeCompare(b.word, "fr"));

      $("#dico-count").textContent = `${list.length} résultat${list.length > 1 ? "s" : ""}`;
      const t = today();
      const itemHtml = (e) => `
        <li><button class="dict-item c-${esc(e.cls)}" data-id="${esc(e.id)}">
          <span class="avatar" aria-hidden="true">${esc(fold(e.word.replace(/^(un |une |le |la |les |l'|s')/i, ""))[0].toUpperCase())}</span>
          <span class="dict-word">${esc(e.word)}</span>
          <span class="dict-side">
            ${e.date === t ? `<span class="pill new">Nouveau</span>` : catPill(e.cls)}
          </span>
          <span class="dict-en">${esc(e.en)}${e.kind === "verb" ? ` · ${e.unlockedForms}/${verbFormsTotal(e.word)} formes` : ""}</span>
        </button></li>`;

      let html = "";
      if (!list.length) html = `<div class="card empty muted">Aucun résultat.</div>`;
      else if (dico.sort === "az" && !q) {
        const groups = {};
        for (const e of list) (groups[fold(e.word[0]).toUpperCase()] ||= []).push(e);
        html = Object.entries(groups).map(([L, es]) => `<div class="letter">${esc(L)}</div><ul class="dict-list">${es.map(itemHtml).join("")}</ul>`).join("");
      } else html = `<ul class="dict-list">${list.map(itemHtml).join("")}</ul>`;
      $("#dico-list").innerHTML = html;
    };
    draw();

    $("#dico-q").addEventListener("input", (e) => { dico.q = e.target.value; draw(); });
    $$(".chip", view).forEach((b) => b.addEventListener("click", () => {
      dico.cls = b.dataset.cls;
      $$(".chip", view).forEach((c) => c.setAttribute("aria-pressed", c === b));
      draw();
    }));
    $$("[data-sort]", view).forEach((b) => b.addEventListener("click", () => {
      dico.sort = b.dataset.sort;
      $$("[data-sort]", view).forEach((c) => c.setAttribute("aria-pressed", c === b));
      draw();
    }));
    $("#dico-list").addEventListener("click", (e) => {
      const btn = e.target.closest(".dict-item");
      if (!btn) return;
      const entry = dictionaryEntries().find((x) => x.id === btn.dataset.id);
      if (entry) openEntry(entry);
    });
  }

  function openEntry(e) {
    const acc = e.seen ? pct(e.correct / e.seen) : "–";
    const head = `
      <div class="row spread">
        <h3 id="sheet-title">${esc(e.word)}</h3>
        <button class="icon-btn" id="say" aria-label="Écouter la prononciation">${ico("sound")}</button>
      </div>
      <div class="row wrap" style="margin:6px 0 4px">
        ${catPill(e.cls)}
        <span class="muted small">Débloqué le ${esc(fmtDate(e.date))}</span>
      </div>
      <p style="font-size:18px;margin:10px 0">${esc(e.en)}</p>`;

    if (e.kind === "vocab") {
      openSheet(`
        ${head}
        <div class="example">${esc(e.example)} <button class="btn ghost" id="say-ex" aria-label="Écouter l'exemple">${ico("sound", "sm")}</button></div>
        <div class="stats-grid" style="grid-template-columns:1fr 1fr">
          <div class="stat"><div class="n">${e.seen}</div><div class="l">fois vu</div></div>
          <div class="stat"><div class="n">${acc}</div><div class="l">réussite</div></div>
        </div>`, (root) => {
        $("#say", root).addEventListener("click", () => speak(e.word));
        $("#say-ex", root).addEventListener("click", () => speak(e.example));
      });
      return;
    }

    const v = D.verbs[e.word];
    let showAll = false;
    const drawTables = (root) => {
      $("#conj", root).innerHTML = TENSES.filter((t) => v.t[t]).map((t) => {
        const forms = v.t[t];
        const unlockedCount = PERSONS.filter((p) => progress[verbKey(e.word, t, p)]?.u).length;
        return `
          <div class="card tense-card">
            <h4><span>${esc(t)}</span><span class="muted">${unlockedCount}/6</span></h4>
            <table class="conj"><tbody>
              ${PERSONS.map((p, i) => {
                const u = progress[verbKey(e.word, t, p)]?.u;
                const cell = u || showAll ? `<span class="${u ? "unlocked" : "muted"}">${esc(forms[i])}</span>` : `<span class="locked">🔒 • • •</span>`;
                return `<tr><td>${esc(p)}</td><td>${cell}</td></tr>`;
              }).join("")}
            </tbody></table>
          </div>`;
      }).join("");
    };

    openSheet(`
      ${head}
      <div class="card">
        <div class="row spread small"><span><b>${e.unlockedForms}</b> / ${verbFormsTotal(e.word)} formes débloquées</span><span class="muted">${acc} de réussite</span></div>
        <div class="progress-bar" style="margin-top:8px"><span style="width:${(e.unlockedForms / verbFormsTotal(e.word)) * 100}%"></span></div>
      </div>
      <div class="row" style="gap:8px;margin-bottom:12px">
        <button class="btn" id="train" style="flex:1">S'entraîner sur ce verbe</button>
        <button class="btn secondary" id="reveal" aria-pressed="false">Tout voir</button>
      </div>
      <div id="conj"></div>`, (root) => {
      drawTables(root);
      $("#say", root).addEventListener("click", () => speak(e.word));
      $("#reveal", root).addEventListener("click", (ev) => {
        showAll = !showAll;
        ev.currentTarget.textContent = showAll ? "Masquer" : "Tout voir";
        ev.currentTarget.setAttribute("aria-pressed", showAll);
        drawTables(root);
      });
      $("#train", root).addEventListener("click", () => trainVerb(e.word));
    });
  }

  // ------------------------------------------------------------------ WRITING
  const writeState = { offset: 0, start: null, ch: null, result: null, check: null };

  function topicOfTheDay() {
    const days = Math.floor(new Date(today() + "T00:00:00").getTime() / 86400000);
    return D.topics[(days + writeState.offset) % D.topics.length];
  }

  // ---- Grammar check (LanguageTool public API: free, no account; the text is sent to their server).
  const LT_URL = "https://api.languagetool.org/v2/check";

  async function grammarCheck(text) {
    const body = new URLSearchParams({ text, language: "fr" });
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(LT_URL, { method: "POST", body, signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()).matches || [];
    } finally {
      clearTimeout(timer);
    }
  }

  function errKind(m) {
    const t = m.rule?.issueType;
    const cat = m.rule?.category?.id || "";
    if (t === "misspelling" || cat === "TYPOS") return ["spell", "Orthographe"];
    if (t === "typographical" || /TYPO|PUNCT/.test(cat)) return ["typo", "Typographie"];
    if (t === "style" || /STYLE|REDUNDANCY/.test(cat)) return ["style", "Style"];
    return ["grammar", "Grammaire"];
  }

  // The text with each error underlined (overlapping matches are skipped).
  function annotate(text, matches) {
    let html = "";
    let pos = 0;
    [...matches].sort((a, b) => a.offset - b.offset).forEach((m) => {
      if (m.offset < pos) return;
      html += esc(text.slice(pos, m.offset));
      html += `<mark class="err t-${errKind(m)[0]}">${esc(text.substr(m.offset, m.length))}</mark>`;
      pos = m.offset + m.length;
    });
    return html + esc(text.slice(pos));
  }

  // editable: suggestions can be tapped to fix the text in the editor.
  function checkResultHtml(text, matches, editable) {
    const note = `<p class="muted small" style="margin:8px 2px 0">Correction par LanguageTool · ton texte est envoyé à leur serveur pour être vérifié.</p>`;
    if (!matches.length) {
      return `<div class="card ok row" style="gap:10px"><span style="font-size:24px">✨</span><div><b>Aucune faute détectée</b><div class="small muted">Grammaire, orthographe et accords : tout est bon.</div></div></div>${note}`;
    }
    return `
      <div class="row spread" style="margin:4px 2px 8px"><b>${matches.length} correction${matches.length > 1 ? "s" : ""} à regarder</b>${editable ? `<span class="small muted">Touche une suggestion pour corriger</span>` : ""}</div>
      <div class="card annotated">${annotate(text, matches)}</div>
      ${matches.map((m, i) => {
        const [k, label] = errKind(m);
        const bad = text.substr(m.offset, m.length);
        const reps = (m.replacements || []).slice(0, 3);
        return `
          <div class="card err-card t-${k}">
            <div class="row spread"><span class="pill err-pill">${label}</span><span class="err-bad">« ${esc(bad)} »</span></div>
            <div style="margin:8px 0 ${reps.length ? 10 : 0}px">${esc(m.message)}</div>
            ${reps.length ? `<div class="row wrap">${reps.map((r, j) => editable
              ? `<button class="chip fix" data-m="${i}" data-r="${j}">${esc(r.value || "∅")}</button>`
              : `<span class="chip fix" style="cursor:default">${esc(r.value || "∅")}</span>`).join("")}</div>` : ""}
          </div>`;
      }).join("")}
      ${note}`;
  }

  // ---- Writing as a game: pick a challenge size, complete live missions, earn up to 3 stars.
  const WRITE_PROMPTS = [
    "Raconte ton pire réveil.",
    "Décris ton week-end idéal.",
    "Quel super-pouvoir choisirais-tu, et pourquoi ?",
    "Ton avis sur les réseaux sociaux, sans filtre.",
    "Décris ton plat préféré à quelqu'un qui ne l'a jamais goûté.",
    "Raconte un moment gênant (vrai ou inventé).",
    "Tu peux vivre dans n'importe quelle ville. Laquelle et pourquoi ?",
    "Convaincs ton ami·e de venir avec toi à un concert.",
    "Décris ta playlist du moment.",
    "Tu te réveilles en 2050 : qu'est-ce que tu vois ?",
    "Donne 3 conseils à quelqu'un qui commence la fac.",
    "Raconte la dernière série que tu as dévorée.",
    "Écris une critique (très) dramatique de ton café du matin.",
    "Ton animal préféré se met à parler. Que dit-il ?",
    "Décris ta journée parfaite, du réveil au coucher.",
    "Qu'est-ce qui t'énerve le plus dans les transports ?",
    "Convaincs-moi que l'hiver est la meilleure saison.",
    "Raconte un voyage qui t'a marqué·e.",
    "Tu es président·e pour une journée. Que fais-tu ?",
    "Écris le message que tu enverrais à ton toi d'il y a 5 ans.",
  ];

  const WRITE_MODES = {
    mini: { emoji: "🌱", name: "Mini", sub: "1 phrase", mins: 1, base: 10, target: 8, color: "#16a34a" },
    defi: { emoji: "⚡", name: "Défi", sub: "3 phrases, sujet fun", mins: 3, base: 20, target: 30, color: "#5b4cf5" },
    boss: { emoji: "🔥", name: "Boss", sub: "Le sujet du jour", mins: 5, base: 30, target: 80, color: "#f97316" },
  };

  const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const stripArticle = (w) => w.replace(/^(un |une |le |la |les |l'|l’)/i, "");

  // Words for missions: prefer the user's own dictionary, and short expressions that fit in a sentence.
  function missionWords(n) {
    const short = D.vocab.filter((v) => v.word.split(" ").length <= 3);
    const mine = short.filter((v) => progress[`vocab::${v.word}`]?.u);
    return shuffle(mine.length >= n ? mine : short).slice(0, n);
  }

  // Matches a word/expression in the text, allowing an article in front and a plural/feminine ending.
  function textHas(text, phrase) {
    const toks = tokens(stripArticle(phrase));
    if (!toks.length) return false;
    const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Last word: plural/feminine endings; for an infinitive (-er/-ir/-re) any conjugated ending.
    const lastTok = (t) => (/(er|ir|re)$/.test(t) && t.length > 4 ? `${reEsc(t.slice(0, -2))}[a-zà-ÿœæ]{0,6}` : `${reEsc(t)}[a-zà-ÿœæ]{0,2}`);
    const pattern = toks.map((t, i) => (i === toks.length - 1 ? lastTok(t) : reEsc(t))).join(" ");
    return new RegExp(`(^| )${pattern}( |$)`).test(tokens(text).join(" "));
  }

  // Any conjugated form of the verb counts (e.g. "sortir" matches "sommes sortis").
  function textHasVerb(text, verb) {
    const words = new Set(tokens(text));
    const forms = new Set([verb]);
    for (const list of Object.values(D.verbs[verb].t)) for (const f of list) for (const v of variantsOf(f)) forms.add(v.split(" ").pop());
    return [...forms].some((f) => words.has(f));
  }

  function newChallenge(mode) {
    const M = WRITE_MODES[mode];
    const missions = [];
    let prompt;
    let hint = "";
    if (mode === "mini") {
      if (Math.random() < 0.5) {
        const v = missionWords(1)[0];
        prompt = `Écris une phrase avec « ${v.word} ».`;
        hint = v.translation;
        missions.push({ type: "word", word: v.word, label: `Utilise « ${v.word} »` });
      } else {
        const verb = pickRandom(VERB_NAMES);
        const tense = pickRandom(settings.tenses.length ? settings.tenses : TENSES);
        prompt = `Écris une phrase avec le verbe « ${verb} » ${tense === "imparfait" ? "à l'imparfait" : `au ${tense}`}.`;
        hint = D.verbs[verb].en;
        missions.push({ type: "verb", verb, label: `Conjugue « ${verb} »` });
      }
    } else if (mode === "defi") {
      prompt = pickRandom(WRITE_PROMPTS);
      for (const v of missionWords(2)) missions.push({ type: "word", word: v.word, label: `Utilise « ${v.word} »`, hint: v.translation });
      missions.push({ type: "connector", n: 1, label: "1 connecteur (de plus, néanmoins…)" });
    } else {
      const topic = topicOfTheDay();
      prompt = topic.topic_fr;
      hint = topic.topic_en;
      const v = missionWords(1)[0];
      missions.push({ type: "word", word: v.word, label: `Utilise « ${v.word} »`, hint: v.translation });
      missions.push({ type: "verb", verb: dailyPicks().verb, label: `Utilise le verbe du jour « ${dailyPicks().verb} »` });
      missions.push({ type: "connector", n: 2, label: "2 connecteurs" });
    }
    missions.push({ type: "words", n: M.target, label: `${M.target} mots minimum` });
    return { mode, prompt, hint, missions, date: today() };
  }

  function missionDone(m, text, metrics) {
    if (m.type === "word") return textHas(text, m.word);
    if (m.type === "verb") return textHasVerb(text, m.verb);
    if (m.type === "connector") return metrics.connector_count >= m.n;
    if (m.type === "words") return metrics.word_count >= m.n;
    return false;
  }

  function renderWrite() {
    cleanup?.(); cleanup = null;
    titleEl.textContent = "Écrire";
    const saved = store.get("writeCh", null);
    if (!writeState.ch && saved?.date === today()) writeState.ch = saved;
    if (writeState.result) return renderWriteResult();
    if (writeState.ch) return renderWriteEditor();

    const daily = dailyWriteChallenge();
    const dM = WRITE_MODES[daily.ch.mode];
    const starsHtml = (n) => [0, 1, 2].map((i) => `<span class="${i < n ? "on" : ""}">★</span>`).join("");
    const others = [
      ["mini", "🌱", "Une phrase rapide", "1 min · un mot ou un verbe à placer"],
      ["defi", "🎲", "Sujet surprise", "3 min · un sujet fun au hasard"],
      ["boss", "🔥", "Texte long", "5 min · le grand sujet du jour"],
    ];

    view.innerHTML = `
      <section class="daily-write">
        <div class="eyebrow">Défi du jour</div>
        <div class="dw-prompt">${esc(daily.ch.prompt)}</div>
        <div class="dw-meta">
          <span class="dw-stars" aria-label="${daily.stars || 0} étoiles sur 3">${starsHtml(daily.stars || 0)}</span>
          <span>~${dM.mins} min · jusqu'à +${dM.base + 30} XP</span>
        </div>
        <button class="btn block start-btn" id="dw-go">${daily.stars ? (daily.stars < 3 ? "Refaire pour plus d'étoiles" : "Refaire") : "C'est parti"}</button>
      </section>

      <h2>Ou autre chose</h2>
      <ul class="dict-list">
        ${others.map(([k, emoji, title, sub]) => `<li><button class="dict-item" data-mode="${k}">
          <span class="avatar" aria-hidden="true" style="font-size:20px">${emoji}</span>
          <span class="dict-word" style="font-size:16px">${title}</span>
          <span class="dict-side muted">${ico("chevron", "sm")}</span>
          <span class="dict-en">${sub}</span>
        </button></li>`).join("")}
      </ul>

      ${writing.length ? `
      <ul class="dict-list" style="margin-top:12px">
        <li><button class="dict-item" id="my-texts">
          <span class="avatar" aria-hidden="true">${ico("book", "sm")}</span>
          <span class="dict-word" style="font-size:16px">Mes textes</span>
          <span class="dict-side"><span class="pill muted">${writing.length}</span></span>
          <span class="dict-en">Relire et voir tes étoiles</span>
        </button></li>
      </ul>` : ""}`;

    const start = (ch) => {
      writeState.ch = ch;
      store.set("writeCh", ch);
      store.set("draft", { date: "", text: "" });
      writeState.start = Date.now();
      renderWrite();
      $("#essay")?.focus();
    };
    $("#dw-go").addEventListener("click", () => start({ ...daily.ch }));
    $$("[data-mode]", view).forEach((b) => b.addEventListener("click", () => start(newChallenge(b.dataset.mode))));
    $("#my-texts")?.addEventListener("click", () => openSheet(`
      <h3 id="sheet-title" style="font-size:24px">Mes textes</h3>
      <p class="muted" style="margin:4px 0 14px">${writing.length} texte${writing.length > 1 ? "s" : ""}</p>
      ${writing.slice().reverse().slice(0, 30).map((w) => `
        <details class="card">
          <summary><div class="row spread"><b>${esc(fmtDate(w.date))}</b><span class="dw-stars small-stars">${w.stars != null ? starsHtml(w.stars) : ""}</span></div>
            <div class="muted small">${w.mode ? `${WRITE_MODES[w.mode]?.emoji || ""} ` : ""}${esc(w.topic)} · ${w.word_count} mots${w.grammar_errors != null ? ` · ${w.grammar_errors ? `${w.grammar_errors} faute${w.grammar_errors > 1 ? "s" : ""}` : "zéro faute ✨"}` : ""}</div></summary>
          <p style="white-space:pre-wrap">${esc(w.text)}</p>
        </details>`).join("")}`));
  }

  // One main writing challenge per day, kept stable all day (and its best stars remembered).
  function dailyWriteChallenge() {
    const saved = store.get("writeDaily", null);
    if (saved?.date === today()) return saved;
    const ch = { ...newChallenge("defi"), daily: true };
    const d = { date: today(), ch, stars: 0 };
    store.set("writeDaily", d);
    return d;
  }

  // Short label for the mission pills in the editor.
  function missionChip(m) {
    if (m.type === "word") return `« ${m.word} »`;
    if (m.type === "verb") return `verbe « ${m.verb} »`;
    if (m.type === "connector") return `${m.n} connecteur${m.n > 1 ? "s" : ""}`;
    return `${m.n} mots`;
  }

  function renderWriteEditor() {
    const ch = writeState.ch;
    const M = WRITE_MODES[ch.mode];
    const draft = store.get("draft", { date: "", text: "" });
    const text = draft.date === today() ? draft.text : "";
    view.innerHTML = `
      <div class="row spread" style="margin-bottom:8px">
        <button class="btn ghost" id="w-back" style="padding-left:0"><span style="display:inline-flex;transform:rotate(180deg)">${ico("chevron", "sm")}</span>Retour</button>
        ${ch.daily ? `<span class="pill">Défi du jour</span>` : `<button class="btn ghost" id="w-reroll">${ico("dice", "sm")} Autre sujet</button>`}
      </div>
      <div class="w-prompt">${esc(ch.prompt)}${ch.hint ? `<div class="muted small" style="font-weight:500;margin-top:4px">${esc(ch.hint)}</div>` : ""}</div>
      <div class="w-missions">
        <div class="small muted" style="margin-bottom:8px">À placer dans ton texte · <b id="m-count" style="color:var(--text)"></b></div>
        <div class="row wrap" id="m-list">${ch.missions.map((m, i) => `<span class="m-pill" data-i="${i}" title="${esc(m.label)}${m.hint ? ` (${esc(m.hint)})` : ""}"><span class="m-check">${ico("check")}</span>${esc(missionChip(m))}</span>`).join("")}</div>
        <div class="progress-bar xp" style="margin-top:12px"><span id="w-bar" style="width:0%"></span></div>
      </div>
      <textarea id="essay" lang="fr" placeholder="${ch.mode === "mini" ? "Une phrase, c'est tout 😉" : "Vas-y, lâche-toi…"}" style="min-height:${ch.mode === "mini" ? 120 : 220}px">${esc(text)}</textarea>
      <div class="row" style="gap:10px;margin-top:12px">
        <button class="btn secondary" id="check" style="flex:1">${ico("check")} Vérifier</button>
        <button class="btn" id="analyze" style="flex:1.4">Terminer</button>
      </div>
      <div id="check-out" style="margin-top:14px"></div>`;

    const essay = $("#essay");
    const doneSet = new Set();
    const refresh = (initial) => {
      const t = essay.value;
      const m = analyzeText(t);
      let n = 0;
      ch.missions.forEach((mi, i) => {
        const ok = missionDone(mi, t, m);
        const li = $(`#m-list [data-i="${i}"]`);
        li.classList.toggle("done", ok);
        if (ok) n++;
        if (ok && !doneSet.has(i) && !initial) { sfx("ok"); buzz(12); li.classList.add("just"); setTimeout(() => li.classList.remove("just"), 500); }
        if (ok) doneSet.add(i); else doneSet.delete(i);
      });
      $("#m-count").textContent = `${n}/${ch.missions.length} · ${m.word_count}/${M.target} mots`;
      $("#w-bar").style.width = `${Math.min(1, m.word_count / M.target) * 100}%`;
    };
    refresh(true);
    essay.addEventListener("input", () => { store.set("draft", { date: today(), text: essay.value }); refresh(false); });

    $("#w-back").addEventListener("click", () => {
      if (essay.value.trim() && !confirm("Abandonner ce texte ?")) return;
      writeState.ch = null; store.set("writeCh", null); store.set("draft", { date: "", text: "" });
      renderWrite();
    });
    $("#w-reroll")?.addEventListener("click", () => {
      if (ch.mode === "boss") writeState.offset++;
      writeState.ch = newChallenge(ch.mode);
      store.set("writeCh", writeState.ch);
      renderWrite();
    });

    // "Vérifier": grammar check while writing; tapping a suggestion fixes the text.
    const runCheck = async () => {
      const t = essay.value;
      if (t.trim().length < 5) return toast("Écris quelque chose d'abord !");
      const btn = $("#check");
      btn.disabled = true;
      btn.textContent = "Vérification…";
      const out = $("#check-out");
      try {
        const matches = await grammarCheck(t);
        if (!$("#check-out")) return;
        writeState.check = { text: t, matches };
        out.innerHTML = checkResultHtml(t, matches, true);
        if (!matches.length) { sfx("ok"); buzz(15); }
        $$(".fix[data-m]", out).forEach((chip) => chip.addEventListener("click", () => {
          const c = writeState.check;
          if (essay.value !== c.text) { toast("Le texte a changé : vérifie à nouveau."); return; }
          const mm = c.matches[Number(chip.dataset.m)];
          const rep = mm.replacements[Number(chip.dataset.r)].value;
          essay.value = c.text.slice(0, mm.offset) + rep + c.text.slice(mm.offset + mm.length);
          store.set("draft", { date: today(), text: essay.value });
          refresh(false);
          runCheck();
        }));
      } catch (e) {
        out.innerHTML = `<div class="card banner warn small">Correction indisponible (pas de connexion ?). Réessaie dans un instant.</div>`;
      } finally {
        if ($("#check")) { btn.disabled = false; btn.innerHTML = `${ico("check")} Vérifier`; }
      }
    };
    $("#check").addEventListener("click", runCheck);

    $("#analyze").addEventListener("click", async () => {
      const t = essay.value.trim();
      const minWords = ch.mode === "mini" ? 3 : 10;
      if (analyzeText(t).word_count < minWords) return toast(`Encore un petit effort : au moins ${minWords} mots !`);
      const btn = $("#analyze");
      btn.disabled = true;
      btn.textContent = "Correction…";
      let matches = null;
      try { matches = await grammarCheck(t); } catch (e) { matches = null; }
      const m = analyzeText(t);
      const missionsOk = ch.missions.map((mi) => missionDone(mi, t, m));
      const allMissions = missionsOk.every(Boolean);
      const zero = matches !== null && matches.length === 0;
      const stars = 1 + (allMissions ? 1 : 0) + (zero ? 1 : 0);
      const xp = M.base + stars * 10;
      const duration = writeState.start ? Math.round((Date.now() - writeState.start) / 1000) : null;
      writing.push({ date: today(), topic: ch.prompt, mode: ch.mode, stars, text: t, ...m, grammar_errors: matches ? matches.length : null, duration_sec: duration });
      const d = today();
      activity[d] = (activity[d] || 0) + 1;
      save();
      markDone("writing");
      addXP(xp);
      if (ch.daily) {
        const dw = dailyWriteChallenge();
        dw.stars = Math.max(dw.stars || 0, stars);
        store.set("writeDaily", dw);
      }
      writeState.result = { ch, text: t, matches, missionsOk, stars, xp, m };
      writeState.ch = null;
      writeState.check = null;
      store.set("writeCh", null);
      store.set("draft", { date: "", text: "" });
      renderWrite();
      window.scrollTo(0, 0);
    });
  }

  function renderWriteResult() {
    const r = writeState.result;
    const M = WRITE_MODES[r.ch.mode];
    const title = r.stars === 3 ? "Parfait !" : r.stars === 2 ? "Très bien !" : "C'est un début !";
    const sub = r.stars === 3 ? "Missions remplies et zéro faute. Chef-d'œuvre."
      : r.matches === null ? "Correction indisponible sans connexion : la 3e étoile n'a pas pu être vérifiée."
      : r.stars === 2 && r.matches.length ? "Corrige tes fautes pour décrocher la 3e étoile."
      : "Complète les missions et chasse les fautes pour plus d'étoiles.";
    view.innerHTML = `
      <div class="write-result">
        <div class="stars">${[0, 1, 2].map((i) => `<span class="star ${i < r.stars ? "on" : ""}" style="animation-delay:${0.15 + i * 0.25}s">★</span>`).join("")}</div>
        <h2 class="end-title" style="text-align:center">${title}</h2>
        <p class="muted" style="text-align:center;margin:0 0 6px">${esc(sub)}</p>
        <div style="text-align:center;margin-bottom:16px"><span class="xp-chip" style="font-size:15px;padding:5px 14px">+${r.xp} XP</span></div>
        <div class="card">
          <div class="star-row ${"on"}">★ <span>Texte terminé</span></div>
          <div class="star-row ${r.missionsOk.every(Boolean) ? "on" : ""}">★ <span>Toutes les missions (${r.missionsOk.filter(Boolean).length}/${r.missionsOk.length})</span></div>
          <div class="star-row ${r.matches && !r.matches.length ? "on" : ""}">★ <span>${r.matches === null ? "Zéro faute (non vérifié)" : r.matches.length ? `Zéro faute (${r.matches.length} à corriger)` : "Zéro faute"}</span></div>
        </div>
        ${r.matches && r.matches.length ? `<h2>Tes corrections</h2>${checkResultHtml(r.text, r.matches, false)}` : ""}
        <div class="stack" style="margin-top:16px">
          ${r.matches && r.matches.length ? `<button class="btn block" id="w-fix">${ico("pen")} Corriger pour la 3e étoile</button>` : ""}
          <button class="btn ${r.matches && r.matches.length ? "secondary" : ""} block" id="w-menu">Terminé</button>
          <button class="btn ghost block" id="w-new">${r.ch.daily ? "🎲 Un autre sujet" : `${M.emoji} Encore un`}</button>
        </div>
      </div>`;
    if (!r.celebrated) {
      r.celebrated = true;
      confetti(); sfx("win"); buzz([20, 40, 20]);
      setTimeout(showPending, 1200);
    }
    $("#w-fix")?.addEventListener("click", () => {
      // Same challenge, same text, back in the editor with the mistakes shown.
      writeState.ch = { ...r.ch, date: today() };
      store.set("writeCh", writeState.ch);
      store.set("draft", { date: today(), text: r.text });
      writeState.result = null;
      writeState.start = Date.now();
      renderWrite();
      $("#check").click();
    });
    $("#w-new").addEventListener("click", () => {
      writeState.result = null;
      writeState.ch = newChallenge(r.ch.mode);
      store.set("writeCh", writeState.ch);
      writeState.start = Date.now();
      renderWrite();
    });
    $("#w-menu").addEventListener("click", () => { writeState.result = null; renderWrite(); });
  }

  // ------------------------------------------------------------------ LISTENING
  // Every filter group is multi-select; an empty group means "no filter".
  const POD_FILTERS = {
    type: { label: "Type", options: [["apprenants", "Pour apprenants"], ["natif", "Natifs"]] },
    level: { label: "Niveau", options: [["B1", "B1"], ["B2", "B2"], ["C1", "C1"]] },
    dur: { label: "Durée", options: [["short", "≤ 15 min"], ["medium", "15–30 min"], ["long", "> 30 min"]] },
    platform: { label: "Plateforme", options: [["spotify", "Spotify"], ["youtube", "YouTube"], ["web", "Site web"]] },
    topic: { label: "Thème", options: [...new Set(D.podcasts.map((p) => p.topic))].sort((a, b) => a.localeCompare(b, "fr")).map((t) => [t, t]) },
  };
  const emptyPodFilters = () => Object.fromEntries(Object.keys(POD_FILTERS).map((k) => [k, []]));
  const listen = { filters: { ...emptyPodFilters(), ...store.get("podFilters", {}) }, pick: null, open: false };

  const durBucket = (m) => (m <= 15 ? "short" : m <= 30 ? "medium" : "long");
  const onPlatform = (p, k) => (k === "web" ? !!p.url : !!p[k]);

  function podcastMatches(p, f = listen.filters) {
    return (!f.type.length || f.type.includes(p.type)) &&
      (!f.level.length || f.level.includes(p.level)) &&
      (!f.dur.length || f.dur.includes(durBucket(p.duration_min))) &&
      (!f.topic.length || f.topic.includes(p.topic)) &&
      (!f.platform.length || f.platform.some((k) => onPlatform(p, k)));
  }

  function podcastCard(x, big = false) {
    const wanted = listen.filters.platform.length ? listen.filters.platform : ["spotify", "youtube", "web"];
    const links = [
      ["spotify", "Spotify", x.spotify, x.spotify_search],
      ["youtube", "YouTube", x.youtube, x.youtube_search],
      ["web", "Site", x.url, false],
    ].filter(([k, , href]) => href && wanted.includes(k));
    return `
      <div class="card pod-card">
        <div class="row spread" style="align-items:flex-start">
          <div class="row" style="gap:12px;align-items:flex-start">
            <span class="pod-ico ${x.type === "natif" ? "native" : ""}">${ico("headphones", big ? "" : "sm")}</span>
            <div><div style="font-weight:750;font-size:${big ? 18 : 16}px;line-height:1.3">${esc(x.title)}</div>
              <div class="muted small">${esc(x.topic)}</div></div>
          </div>
        </div>
        <div class="row wrap" style="margin:10px 0 6px">
          <span class="pill ${x.type === "natif" ? "cat c-idiom" : ""}">${x.type === "natif" ? "Natif" : "Pour apprenants"}</span>
          <span class="pill muted">${esc(x.level)}</span>
          <span class="pill muted">${ico("clock", "sm")} ${esc(x.duration_min)} min</span>
        </div>
        <p class="${big ? "" : "small"} muted" style="margin:4px 0 12px">${esc(x.description)}</p>
        <div class="pod-links">
          ${links.map(([k, label, href, search]) => `<a class="pod-link ${k}" href="${esc(href)}" target="_blank" rel="noopener" data-podcast title="${search ? `Chercher sur ${label}` : `Ouvrir sur ${label}`}">${label}${search ? ` ${ico("search", "sm")}` : " ↗"}</a>`).join("")}
        </div>
      </div>`;
  }

  function renderListen() {
    titleEl.textContent = "Podcasts";
    const f = listen.filters;
    const filtered = D.podcasts.filter((p) => podcastMatches(p));
    if (!listen.pick || !filtered.includes(listen.pick)) listen.pick = filtered[Math.floor(Math.random() * filtered.length)] || null;
    const active = Object.values(f).reduce((n, a) => n + a.length, 0);

    // One screen: filter + list buttons, then a single suggestion. Filters and the full list open as sheets.
    view.innerHTML = `
      <div class="row" style="gap:8px;margin-bottom:4px">
        <button class="btn secondary" id="open-filters" style="flex:1">${ico("sliders", "sm")} Filtres${active ? ` · ${active}` : ""}</button>
        <button class="btn secondary" id="open-all" style="flex:1" ${filtered.length ? "" : "disabled"}>${ico("headphones", "sm")} Tous · ${filtered.length}</button>
      </div>
      <h2>Suggestion</h2>
      ${listen.pick ? podcastCard(listen.pick, true) : `<div class="card empty muted">Aucun podcast ne correspond à ces filtres.</div>`}
      ${filtered.length > 1 ? `<button class="btn block" id="shuffle">${ico("dice")} Autre suggestion</button>` : ""}
    `;

    $("#open-filters").addEventListener("click", openPodcastFilters);
    $("#open-all").addEventListener("click", () => openSheet(`
      <h3 id="sheet-title" style="font-size:24px">${active ? "Résultats" : "Tous les podcasts"}</h3>
      <p class="muted" style="margin:4px 0 14px">${filtered.length} podcast${filtered.length > 1 ? "s" : ""}${active ? ` · ${active} filtre${active > 1 ? "s" : ""}` : ""}</p>
      ${filtered.map((x) => podcastCard(x)).join("")}
      <p class="muted small" style="text-align:center">${ico("search", "sm")} = recherche sur la plateforme (lien direct pas encore vérifié)</p>`));
    $("#shuffle")?.addEventListener("click", () => {
      const others = filtered.filter((x) => x !== listen.pick);
      listen.pick = others[Math.floor(Math.random() * others.length)];
      renderListen();
    });
  }

  function openPodcastFilters() {
    const f = listen.filters;
    const count = D.podcasts.filter((p) => podcastMatches(p)).length;
    const active = Object.values(f).reduce((n, a) => n + a.length, 0);
    openSheet(`
      <div class="row spread"><h3 id="sheet-title" style="font-size:24px">Filtres</h3>${active ? `<button class="btn ghost" id="clear-filters">Effacer</button>` : ""}</div>
      ${Object.entries(POD_FILTERS).map(([key, g]) => `
        <div class="filter-group">
          <label class="field">${g.label}</label>
          <div class="chips wrap">
            ${g.options.map(([v, label]) => `<button class="chip" data-f="${key}" data-v="${esc(v)}" aria-pressed="${f[key].includes(v)}">${esc(label)}</button>`).join("")}
          </div>
        </div>`).join("")}
      <button class="btn block" data-close style="margin-top:18px">Voir ${count} podcast${count > 1 ? "s" : ""}</button>`, (root) => {
      const save = () => { store.set("podFilters", listen.filters); listen.pick = null; renderListen(); openPodcastFilters(); };
      $$("[data-f]", root).forEach((b) => b.addEventListener("click", () => {
        const arr = listen.filters[b.dataset.f];
        const v = b.dataset.v;
        listen.filters[b.dataset.f] = arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
        save();
      }));
      $("#clear-filters", root)?.addEventListener("click", () => { listen.filters = emptyPodFilters(); save(); });
    });
  }

  // ------------------------------------------------------------------ STATS
  let deferredInstall = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; });
  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

  function streak() {
    let n = 0;
    const d = new Date();
    if (!activity[isoDate(d)]) d.setDate(d.getDate() - 1); // today not done yet: count up to yesterday
    while (activity[isoDate(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  function renderStats() {
    titleEl.textContent = "Progrès";
    const items = Object.values(progress);
    const attempts = items.reduce((a, p) => a + p.s, 0);
    const correct = items.reduce((a, p) => a + p.k, 0);
    const entries = dictionaryEntries();
    const forms = Object.entries(progress).filter(([k, p]) => k.startsWith("verb::") && p.u).length;

    const byClass = {};
    for (const p of items) { const b = (byClass[p.c] ||= { s: 0, k: 0 }); b.s += p.s; b.k += p.k; }

    const week = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      week.push({ label: d.toLocaleDateString("fr-FR", { weekday: "narrow" }), n: activity[isoDate(d)] || 0, day: d.getDate(), xp: game.daily[isoDate(d)] || 0 });
    }
    const maxXP = Math.max(settings.dailyGoal, ...week.map((w) => w.xp));
    const nBadges = Object.keys(game.badges).length;
    const avg = (k) => writing.length ? Math.round((writing.reduce((a, w) => a + w[k], 0) / writing.length) * 100) / 100 : 0;
    const theme = store.get("theme", "auto");

    view.innerHTML = `
      ${gameStripHtml()}

      <h2>Programme d'aujourd'hui</h2>
      ${planCardHtml()}

      <h2>XP cette semaine</h2>
      <div class="card">
        <div class="xp-week">
          ${week.map((w) => `<div class="col" title="${w.xp} XP">
            <span class="xp-val">${w.xp || ""}</span>
            <div class="bar ${w.xp ? "" : "zero"} ${w.xp >= settings.dailyGoal ? "goal" : ""}" style="height:${Math.max(4, (w.xp / maxXP) * 100)}%"></div>
            <span>${esc(w.label)}</span>
          </div>`).join("")}
        </div>
        <div class="small muted" style="margin-top:10px">Objectif : ${settings.dailyGoal} XP par jour · ${game.xp} XP au total</div>
      </div>

      <h2>Badges · ${nBadges}/${BADGES.length}</h2>
      <div class="badges">
        ${BADGES.map((b) => `<div class="badge ${game.badges[b.id] ? "" : "locked"}" title="${esc(b.desc)}">
          <div class="b-emoji">${b.emoji}</div><div class="b-name">${esc(b.name)}</div><div class="b-desc">${esc(b.desc)}</div>
        </div>`).join("")}
      </div>

      <h2>Statistiques</h2>
      <div class="stats-grid">
        ${[
          ["book", "#5b4cf5", entries.length, "entrées dico"],
          ["target", "#3b82f6", forms, "formes verbales"],
          ["flame", "#f97316", streak(), "jours de suite"],
          ["check", "#0d9488", attempts, "réponses"],
          ["sparkle", "#db2777", attempts ? pct(correct / attempts) : "–", "précision"],
          ["pen", "#8b5cf6", writing.length, "textes écrits"],
        ].map(([icon, c, n, l]) => `<div class="stat" style="--c:${c}"><div class="tile-ico">${ico(icon)}</div><div class="n">${n}</div><div class="l">${l}</div></div>`).join("")}
      </div>


      <h2>Précision par catégorie</h2>
      <div class="card bars">
        ${Object.keys(byClass).length ? Object.entries(byClass).map(([c, b]) => `
          <div class="bar-row c-${esc(c)}"><span>${esc(CLASS_PLURAL[c] || c)}</span><div class="progress-bar"><span style="width:${(b.k / b.s) * 100}%"></span></div><span class="v">${pct(b.k / b.s)}</span></div>`).join("")
          : `<p class="muted" style="margin:0">Pas encore de données : commence par la pratique.</p>`}
      </div>

      <h2>Écriture</h2>
      <div class="card">
        ${writing.length ? `
          <div class="row spread"><span>Mots par texte (moyenne)</span><b>${avg("word_count")}</b></div>
          <div class="row spread" style="margin-top:6px"><span>Diversité lexicale (moyenne)</span><b>${avg("lexical_diversity")}</b></div>
          <div class="row spread" style="margin-top:6px"><span>Connecteurs par texte</span><b>${avg("connector_count")}</b></div>`
          : `<p class="muted" style="margin:0">Aucun texte pour l'instant.</p>`}
      </div>

      <h2>Fiches de grammaire</h2>
      <div class="card">
        <div class="row spread small"><span><b>${Object.keys(lessonsRead).length}</b> / ${FA_LESSONS.length} fiches terminées</span></div>
        <div class="progress-bar" style="margin-top:8px"><span style="width:${FA_LESSONS.length ? (Object.keys(lessonsRead).length / FA_LESSONS.length) * 100 : 0}%"></span></div>
      </div>
    `;
    wireTodayCard(view);
  }

  // ------------------------------------------------------------------ SETTINGS
  function renderSettings() {
    titleEl.textContent = "Réglages";
    const theme = store.get("theme", "auto");
    const chip = (attrs, pressed, label) => `<button class="chip" ${attrs} aria-pressed="${pressed}">${label}</button>`;

    view.innerHTML = `
      <h2>Programme de la semaine</h2>
      <p class="muted small" style="margin-top:-4px">Choisis ce que tu veux faire chaque jour. Le programme du jour s'affiche en haut de l'onglet Pratique.</p>
      <div class="card" style="padding:4px 0">
        ${WEEKDAYS.map(([d, name]) => `
          <div class="week-row ${d === new Date().getDay() ? "is-today" : ""}">
            <div class="week-day">${name}${d === new Date().getDay() ? ` <span class="pill" style="font-size:11px;padding:1px 7px">aujourd'hui</span>` : ""}</div>
            <div class="chips wrap">
              ${Object.entries(ACTIVITIES).map(([k, a]) => chip(`data-day="${d}" data-act="${k}"`, (settings.plan[d] || []).includes(k), `${a.emoji} ${a.short}`)).join("")}
            </div>
          </div>`).join("")}
      </div>

      <h2>Conjugaison</h2>
      <div class="card">
        <label class="field">Temps à réviser</label>
        <div class="chips wrap">
          ${TENSES.map((t) => chip(`data-tense="${esc(t)}"`, settings.tenses.includes(t), esc(t))).join("")}
        </div>
      </div>

      <h2>Vocabulaire</h2>
      <div class="card">
        <label class="field">Catégories à réviser</label>
        <div class="chips wrap">
          ${VOCAB_CLASSES.map((c) => chip(`data-vclass="${c}"`, settings.vocabClasses.includes(c), esc(CLASS_PLURAL[c] || c))).join("")}
        </div>
      </div>

      <h2>Sessions</h2>
      <div class="card">
        <label class="field">Objectif quotidien</label>
        <div class="segmented" role="group" aria-label="Objectif quotidien" style="margin-bottom:14px">
          ${[[20, "Chill"], [50, "Régulier"], [100, "Sérieux"], [150, "Intense"]].map(([g, name]) => `<button data-goal="${g}" aria-pressed="${settings.dailyGoal === g}" style="flex-direction:column;gap:0;font-size:14px">${name}<span class="small muted" style="font-weight:600">${g} XP</span></button>`).join("")}
        </div>
        <label class="field">Questions par session</label>
        <div class="segmented" role="group" aria-label="Questions par session" style="margin-bottom:14px">
          ${SESSION_SIZES.map((n) => `<button data-count="${n}" aria-pressed="${settings.drillCount === n}">${n} · ~${minutesFor(n)} min</button>`).join("")}
        </div>
        <label class="field">Effets</label>
        <div class="chips wrap">
          ${chip('data-fx="sound"', settings.sound, "🔊 Sons")}
          ${chip('data-fx="haptics"', settings.haptics, "📳 Vibrations")}
        </div>
      </div>

      <h2>Apparence</h2>
      <div class="card">
        <select id="theme" aria-label="Apparence">
          <option value="auto" ${theme === "auto" ? "selected" : ""}>Automatique</option>
          <option value="light" ${theme === "light" ? "selected" : ""}>Clair</option>
          <option value="dark" ${theme === "dark" ? "selected" : ""}>Sombre</option>
        </select>
        <p class="small muted" id="diag" style="margin:10px 2px 0;font-variant-numeric:tabular-nums"></p>
      </div>

      ${isStandalone() ? "" : `
      <h2>Installer l'app</h2>
      <div class="card stack small">
        ${deferredInstall ? `<button class="btn block" id="install">📲 Installer sur l'écran d'accueil</button>` : ""}
        <div><b>iPhone (Safari)</b> : bouton Partager → « Sur l'écran d'accueil ».</div>
        <div><b>Android (Chrome)</b> : menu ⋮ → « Installer l'application ».</div>
      </div>`}

      <h2>Mes données</h2>
      <div class="card stack">
        <p class="muted small" style="margin:0">Tes données restent sur ce téléphone. Fais une sauvegarde de temps en temps pour ne rien perdre.</p>
        <div class="row">
          <button class="btn secondary" id="export" style="flex:1">Sauvegarder</button>
          <label class="btn secondary" style="flex:1">Restaurer<input type="file" id="import" accept="application/json,.json" hidden></label>
        </div>
        <button class="btn ghost" id="reset-plan">Remettre les réglages par défaut</button>
        <button class="btn ghost" id="reset" style="color:var(--bad)">Tout effacer</button>
      </div>
    `;

    const toggleIn = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
    const saved = () => { saveSettings(); toast("Réglages enregistrés ✔️"); };

    $$("[data-day]", view).forEach((b) => b.addEventListener("click", () => {
      const d = b.dataset.day;
      settings.plan[d] = toggleIn(settings.plan[d] || [], b.dataset.act)
        .sort((x, y) => Object.keys(ACTIVITIES).indexOf(x) - Object.keys(ACTIVITIES).indexOf(y));
      b.setAttribute("aria-pressed", settings.plan[d].includes(b.dataset.act));
      saved();
    }));
    $$("[data-tense]", view).forEach((b) => b.addEventListener("click", () => {
      const next = toggleIn(settings.tenses, b.dataset.tense);
      if (!next.length) return toast("Garde au moins un temps.");
      settings.tenses = next;
      b.setAttribute("aria-pressed", next.includes(b.dataset.tense));
      practice.verbDrills = null; practice.verbResults = null; practice.verbAnswers = [];
      saved();
    }));
    $$("[data-vclass]", view).forEach((b) => b.addEventListener("click", () => {
      const next = toggleIn(settings.vocabClasses, b.dataset.vclass);
      if (!next.length) return toast("Garde au moins une catégorie.");
      settings.vocabClasses = next;
      b.setAttribute("aria-pressed", next.includes(b.dataset.vclass));
      practice.vocabDrills = null; practice.vocabResults = null; practice.vocabAnswers = [];
      saved();
    }));
    $$("[data-count]", view).forEach((b) => b.addEventListener("click", () => {
      settings.drillCount = Number(b.dataset.count);
      $$("[data-count]", view).forEach((x) => x.setAttribute("aria-pressed", x === b));
      saved();
    }));
    $$("[data-goal]", view).forEach((b) => b.addEventListener("click", () => {
      settings.dailyGoal = Number(b.dataset.goal);
      $$("[data-goal]", view).forEach((x) => x.setAttribute("aria-pressed", x === b));
      saved();
    }));
    $$("[data-fx]", view).forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.fx;
      settings[k] = !settings[k];
      b.setAttribute("aria-pressed", settings[k]);
      saved();
      if (k === "sound" && settings.sound) sfx("ok");
      if (k === "haptics" && settings.haptics) buzz(30);
    }));
    $("#reset-plan").addEventListener("click", () => {
      if (!confirm("Remettre le programme et les réglages des exercices par défaut ?")) return;
      settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
      Object.assign(practice, { verbDrills: null, verbResults: null, verbAnswers: [], vocabDrills: null, vocabResults: null, vocabAnswers: [] });
      saveSettings(); renderSettings(); toast("Réglages par défaut rétablis.");
    });

    $("#install")?.addEventListener("click", async () => {
      deferredInstall.prompt();
      await deferredInstall.userChoice;
      deferredInstall = null;
      renderSettings();
    });
    // Diagnostic line: if the screen looks dark while "fond" says light, the phone is darkening the app itself.
    const showDiag = async () => {
      const el = $("#diag");
      if (!el) return;
      let version = "?";
      try { version = (await caches.keys()).filter((k) => k.startsWith("fa-")).sort().pop() || "?"; } catch (e) { /* no cache API */ }
      const bg = getComputedStyle(document.body).backgroundColor;
      const light = /\(\s*2[0-9]{2}/.test(bg);
      el.textContent = `Version ${version} · thème ${store.get("theme", "auto")} · téléphone en mode ${darkQuery.matches ? "sombre" : "clair"} · fond de l'app ${light ? "clair" : "sombre"} (${bg})`;
    };
    showDiag();
    $("#theme").addEventListener("change", (e) => { store.set("theme", e.target.value); applyTheme(); setTimeout(showDiag, 50); });
    $("#export").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify({ app: "francais-avance", version: 2, exported: new Date().toISOString(), progress, writing, activity, settings, done, lessonsRead, game }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `francais-avance-${today()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $("#import").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (data.app !== "francais-avance" || typeof data.progress !== "object") throw new Error("format");
        if (!confirm("Remplacer ta progression actuelle par cette sauvegarde ?")) return;
        progress = data.progress || {}; writing = data.writing || []; activity = data.activity || {};
        if (data.settings) { store.set("settings", data.settings); settings = loadSettings(); }
        done = data.done || {}; lessonsRead = data.lessonsRead || {};
        if (data.game) { game = { ...game, ...data.game }; saveGame(); }
        store.set("done", done); store.set("lessonsRead", lessonsRead); store.set("daily", null);
        save(); updateHeaderCount(); renderSettings(); toast("Sauvegarde restaurée ✔️");
      } catch (err) {
        toast("Fichier de sauvegarde invalide.");
      }
    });
    $("#reset").addEventListener("click", () => {
      if (!confirm("Effacer toute ta progression, ton dictionnaire et tes textes ? C'est irréversible.")) return;
      progress = {}; writing = []; activity = {}; done = {}; lessonsRead = {};
      game = { xp: 0, daily: {}, badges: {}, bestCombo: 0, sessions: 0, perfect: 0 };
      saveGame();
      save();
      store.set("done", done); store.set("lessonsRead", lessonsRead); store.set("daily", null); store.set("recentVerbs", []);
      Object.assign(practice, { verbDrills: null, verbResults: null, vocabDrills: null, vocabResults: null, focusVerb: null });
      updateHeaderCount(); renderSettings(); toast("Progression effacée.");
    });
  }

  // ------------------------------------------------------------------ LEARN
  const GROUP_LABEL = { er: "1er groupe (-er)", ir: "2e groupe (-ir)", re: "verbe en -re", irr: "irrégulier" };
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");

  function conjugationTables(verb, showAll) {
    const v = D.verbs[verb];
    return TENSES.filter((t) => v.t[t]).map((t) => {
      const forms = v.t[t];
      const unlockedCount = PERSONS.filter((p) => progress[verbKey(verb, t, p)]?.u).length;
      return `
        <div class="card tense-card">
          <h4><span>${esc(t)}</span><span class="muted">${unlockedCount}/6 🔓</span></h4>
          <table class="conj"><tbody>
            ${PERSONS.map((p, i) => {
              const u = progress[verbKey(verb, t, p)]?.u;
              const cell = u || showAll ? `<span class="${u ? "unlocked" : ""}">${esc(forms[i])}</span>` : `<span class="locked">🔒 • • •</span>`;
              return `<tr><td>${esc(p)}</td><td>${cell}</td></tr>`;
            }).join("")}
          </tbody></table>
        </div>`;
    }).join("");
  }

  function trainVerb(verb) {
    startSession({ type: "verbs", verb });
  }

  function renderLearn() {
    titleEl.textContent = "Apprendre";
    const picks = dailyPicks();
    const verb = picks.verb;
    const v = D.verbs[verb];
    const words = picks.words.map((w) => D.vocab.find((x) => x.word === w)).filter(Boolean);
    const lesson = FA_LESSONS.find((l) => l.id === picks.lesson);
    view.innerHTML = `
      <h2>Verbe du jour</h2>
      <section class="verb-hero" style="padding:16px 16px 14px">
        <div class="row spread" style="align-items:flex-start">
          <div><div class="big" style="font-size:32px">${esc(verb)}</div><div style="opacity:.85;margin-top:2px;font-size:14.5px">${esc(v.en)} · avec ${esc(v.aux)}</div></div>
          <button class="icon-btn" data-say="${esc(verb)}" aria-label="Écouter ${esc(verb)}">${ico("sound")}</button>
        </div>
        <div class="row" style="gap:8px;margin-top:10px;align-items:stretch">
          ${v.ex ? `<div class="example" style="margin:0;flex:1;font-size:14px;padding:8px 10px">${esc(v.ex)}</div>` : ""}
          <button class="btn secondary" id="see-conj" style="min-height:0;padding:8px 12px;font-size:14px;flex:none">Conjugaison ${ico("chevron", "sm")}</button>
        </div>
      </section>

      <h2>Mots du jour</h2>
      <ul class="dict-list">
        ${words.map((w) => `<li><div class="dict-item c-${esc(w.class)}" style="cursor:default">
          <span class="avatar" aria-hidden="true">${esc(fold(w.word.replace(/^(un |une |le |la |les |l'|s')/i, ""))[0].toUpperCase())}</span>
          <span class="dict-word">${esc(w.word)}</span>
          <span class="dict-side"><button class="icon-btn" style="width:36px;height:36px;box-shadow:none;background:var(--surface-2)" data-say="${esc(w.word)}" aria-label="Écouter ${esc(w.word)}">${ico("sound", "sm")}</button></span>
          <span class="dict-en">${esc(w.translation)}</span>
        </div></li>`).join("")}
      </ul>

      ${lesson ? `
      <h2>Grammaire du jour</h2>
      <button class="card lesson-card" data-lesson="${esc(lesson.id)}">
        <span class="lesson-emoji">${lesson.emoji}</span>
        <span><b>${esc(lesson.title)}</b><span class="muted small" style="display:block">${esc(lesson.level)} · ${lessonsRead[lesson.id] ? "terminée ✓" : "3 min + mini-quiz"}</span></span>
        <span class="muted">${ico("chevron")}</span>
      </button>` : ""}
    `;
    $$("[data-lesson]", view).forEach((b) => b.addEventListener("click", () => openLesson(b.dataset.lesson)));

    wireTodayCard(view);
    $$("[data-say]", view).forEach((b) => b.addEventListener("click", () => speak(b.dataset.say)));
    const openConj = () => {
      let showAll = true;
      openSheet(`
        <div class="row spread"><h3 id="sheet-title">${esc(verb)}</h3><button class="btn secondary" id="toggle-locked">Masquer les verrouillées</button></div>
        <p class="muted" style="margin:4px 0 12px">${esc(v.en)} · ${esc(GROUP_LABEL[v.g] || v.g)} · avec ${esc(v.aux)}</p>
        ${v.ex ? `<div class="example">${esc(v.ex)} <button class="btn ghost" data-say-ex aria-label="Écouter l'exemple">${ico("sound", "sm")}</button></div>` : ""}
        ${v.note ? `<div class="card banner small">${ico("bulb", "sm")} ${esc(v.note)}</div>` : ""}
        <div id="conj">${conjugationTables(verb, true)}</div>
        <button class="btn block" id="sheet-train">M'entraîner sur ce verbe</button>`, (root) => {
        $("#toggle-locked", root).addEventListener("click", (e) => {
          showAll = !showAll;
          e.currentTarget.textContent = showAll ? "Masquer les verrouillées" : "Tout afficher";
          $("#conj", root).innerHTML = conjugationTables(verb, showAll);
        });
        $("#sheet-train", root).addEventListener("click", () => trainVerb(verb));
        $("[data-say-ex]", root)?.addEventListener("click", () => speak(v.ex));
      });
    };
    $("#see-conj").addEventListener("click", openConj);
  }

  function openLessonsSheet() {
    openSheet(`
      <h3 id="sheet-title" style="font-size:24px">Fiches de grammaire</h3>
      <p class="muted" style="margin:4px 0 14px">${Object.keys(lessonsRead).length} sur ${FA_LESSONS.length} terminées · +20 XP par fiche</p>
      <ul class="dict-list">
        ${FA_LESSONS.map((l) => `<li><button class="dict-item" data-lesson="${esc(l.id)}">
          <span class="avatar" aria-hidden="true" style="font-size:20px">${l.emoji}</span>
          <span class="dict-word" style="font-size:15.5px">${esc(l.title)}</span>
          <span class="dict-side">${lessonsRead[l.id] ? `<span class="pill new">${ico("check", "sm")}</span>` : `<span class="pill muted">${esc(l.level)}</span>`}</span>
          <span class="dict-en">${esc(l.intro)}</span>
        </button></li>`).join("")}
      </ul>`, (root) => {
      $$("[data-lesson]", root).forEach((b) => b.addEventListener("click", () => openLesson(b.dataset.lesson)));
    });
  }

  function openLesson(id) {
    const l = FA_LESSONS.find((x) => x.id === id);
    if (!l) return;
    const answers = {};
    openSheet(`
      <div class="row" style="gap:10px"><span style="font-size:30px">${l.emoji}</span><h3 id="sheet-title" style="font-size:22px">${esc(l.title)}</h3></div>
      <div class="row wrap" style="margin:8px 0"><span class="pill">${esc(l.level)}</span>${lessonsRead[l.id] ? `<span class="pill new">✓ terminée</span>` : ""}</div>
      <p>${md(l.intro)}</p>
      ${l.blocks.map((b) => `
        <div class="card">
          <h4 style="margin:0 0 8px">${md(b.h)}</h4>
          <ul class="rules">${b.rules.map((r) => `<li>${md(r)}</li>`).join("")}</ul>
        </div>`).join("")}
      ${l.examples?.length ? `
        <h4 style="margin:16px 0 8px">Exemples</h4>
        ${l.examples.map(([fr, en]) => `<div class="example" style="margin:8px 0">${esc(fr)} <button class="btn ghost" data-say="${esc(fr)}" aria-label="Écouter">${ico("sound", "sm")}</button><div class="small muted" style="font-style:normal">${esc(en)}</div></div>`).join("")}` : ""}
      ${l.tip ? `<div class="card banner warn small">💡 ${md(l.tip)}</div>` : ""}
      ${l.quiz?.length ? `
        <h4 style="margin:18px 0 8px">Mini-quiz</h4>
        ${l.quiz.map((q, qi) => `
          <div class="card quiz" data-q="${qi}">
            <div style="font-weight:600;margin-bottom:8px">${qi + 1}. ${esc(q.q)}</div>
            <div class="stack">${q.options.map((o, oi) => `<button class="quiz-opt" data-q="${qi}" data-o="${oi}">${esc(o)}</button>`).join("")}</div>
            <div class="small quiz-why" hidden></div>
          </div>`).join("")}
        <div id="quiz-score"></div>` : `<button class="btn block" id="lesson-done">J'ai compris ✓</button>`}
    `, (root) => {
      $$("[data-say]", root).forEach((b) => b.addEventListener("click", () => speak(b.dataset.say)));
      const finish = (score) => {
        if (!lessonsRead[l.id]) { lessonsRead[l.id] = today(); store.set("lessonsRead", lessonsRead); }
        markDone("lesson");
        const xp = 20 + (score || 0) * 5;
        addXP(xp);
        sfx("win"); buzz(20);
        if (score != null) {
          $("#quiz-score", root).innerHTML = `<div class="card ${score === l.quiz.length ? "ok" : ""} row spread"><span><b>Score : ${score}/${l.quiz.length}</b> · fiche terminée ✓</span><span class="xp-chip">+${xp} XP</span></div>`;
        } else toast(`Fiche terminée ✓ +${xp} XP`);
        setTimeout(showPending, 800);
      };
      $("#lesson-done", root)?.addEventListener("click", () => { finish(null); closeSheet(); if (location.hash === "#learn") renderLearn(); });
      $$(".quiz-opt", root).forEach((b) => b.addEventListener("click", () => {
        const qi = Number(b.dataset.q), oi = Number(b.dataset.o);
        if (qi in answers) return;
        const q = l.quiz[qi];
        answers[qi] = oi === q.a;
        const card = b.closest(".quiz");
        $$(".quiz-opt", card).forEach((x) => {
          x.disabled = true;
          if (Number(x.dataset.o) === q.a) x.classList.add("right");
          else if (x === b) x.classList.add("wrong");
        });
        const why = $(".quiz-why", card);
        why.hidden = false;
        why.textContent = `${answers[qi] ? "✅ Bravo !" : "❌"} ${q.why}`;
        if (Object.keys(answers).length === l.quiz.length) {
          finish(Object.values(answers).filter(Boolean).length);
          if (location.hash === "#learn") renderLearn();
        }
      }));
    });
  }

  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function applyTheme() {
    const t = store.get("theme", "auto");
    const root = document.documentElement;
    if (t === "auto") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", t);
    const dark = t === "dark" || (t === "auto" && darkQuery.matches);
    // A forced theme must also say so to the browser, or it may darken or lighten the page itself.
    // "only light" is what stops Android browsers from force-darkening a light page.
    $('meta[name="color-scheme"]').setAttribute("content", t === "auto" ? "light dark" : t === "light" ? "only light" : "dark");
    // Status-bar colour follows the app's theme, not only the phone's.
    $$('meta[name="theme-color"]').forEach((m) => { m.removeAttribute("media"); m.setAttribute("content", dark ? "#0e0e13" : "#f4f3f8"); });
  }
  darkQuery.addEventListener?.("change", () => applyTheme());

  // ------------------------------------------------------------------ router
  function renderSpeak() {
    titleEl.textContent = "Speak";
    view.innerHTML = `
      <div class="card empty" style="margin-top:24px">
        <div class="big">${ico("mic")}</div>
        <h2 style="margin-top:14px">Coming soon</h2>
        <p class="muted" style="margin:0">Cette partie arrive bientôt.</p>
      </div>`;
  }

  // ---- Quiz page: "Le Tour de France". Each daily quiz moves the train; every few quizzes
  // you reach a new city and collect its postcard (a fact + a French expression).
  const TOUR = [
    { city: "Paris", emoji: "🗼", fact: "La tour Eiffel devait être démontée vingt ans après l'Exposition universelle de 1889.", expr: "Paris vaut bien une messe", meaning: "ça vaut bien un petit sacrifice" },
    { city: "Reims", emoji: "🥂", fact: "C'est à Reims que la plupart des rois de France ont été sacrés.", expr: "Sabler le champagne", meaning: "fêter un succès" },
    { city: "Strasbourg", emoji: "🥨", fact: "Strasbourg accueille le Parlement européen.", expr: "Ce n'est pas la mer à boire", meaning: "ce n'est pas si difficile" },
    { city: "Lyon", emoji: "🦁", fact: "Lyon est surnommée la capitale de la gastronomie ; on y mange dans des « bouchons ».", expr: "Avoir du pain sur la planche", meaning: "avoir beaucoup de travail" },
    { city: "Annecy", emoji: "🏞️", fact: "Le lac d'Annecy est souvent cité parmi les lacs les plus purs d'Europe.", expr: "Se jeter à l'eau", meaning: "oser se lancer" },
    { city: "Marseille", emoji: "⛵", fact: "Fondée par des Grecs vers 600 av. J.-C., Marseille est la plus ancienne ville de France.", expr: "Une histoire marseillaise", meaning: "une histoire très exagérée" },
    { city: "Nice", emoji: "🌴", fact: "La promenade des Anglais doit son nom aux Anglais qui venaient passer l'hiver à Nice.", expr: "Tomber à pic", meaning: "arriver au bon moment" },
    { city: "Toulouse", emoji: "🚀", fact: "Toulouse est un grand centre de l'aéronautique : on y assemble des Airbus.", expr: "Ce n'est pas sorcier", meaning: "ce n'est pas compliqué" },
    { city: "Bordeaux", emoji: "🍷", fact: "Le port de la Lune, à Bordeaux, est inscrit au patrimoine mondial de l'UNESCO.", expr: "Mettre de l'eau dans son vin", meaning: "faire des compromis" },
    { city: "Nantes", emoji: "🐘", fact: "À Nantes, un éléphant mécanique géant se promène avec des passagers sur le dos.", expr: "Faire d'une pierre deux coups", meaning: "obtenir deux résultats en une action" },
    { city: "Mont-Saint-Michel", emoji: "🏰", fact: "À très grande marée haute, le Mont-Saint-Michel redevient une île.", expr: "Il y a de l'eau dans le gaz", meaning: "il y a de la tension" },
    { city: "Lille", emoji: "🧇", fact: "À Lille, on se régale de gaufres fourrées à la vanille, une spécialité locale.", expr: "C'est du gâteau", meaning: "c'est très facile" },
  ];
  const STOPS = 3;          // quizzes between two cities
  const CITY_BONUS = 30;    // XP when arriving in a city

  const quizDaysBefore = () => Object.keys(done).filter((d) => d !== today() && done[d]?.quiz).length;
  const quizDaysTotal = () => Object.keys(done).filter((d) => done[d]?.quiz).length;

  // Where the train is after q finished quizzes.
  function tourPosition(q) {
    const leg = Math.floor(q / STOPS);
    return { lap: Math.floor(leg / TOUR.length) + 1, from: TOUR[leg % TOUR.length], to: TOUR[(leg + 1) % TOUR.length], step: q % STOPS, legIndex: leg };
  }
  const citiesReached = (q) => Math.min(TOUR.length, Math.floor(q / STOPS) + 1); // Paris counts from the start

  // Called when a daily quiz is finished for the first time today.
  function tourArrivalCheck() {
    const q = quizDaysTotal();
    if (q > 0 && q % STOPS === 0) {
      const city = TOUR[(q / STOPS) % TOUR.length];
      addXP(CITY_BONUS);
      pending.push({ emoji: city.emoji, title: `Bienvenue à ${city.city} !`, sub: `Nouvelle carte postale dans ton carnet de voyage. +${CITY_BONUS} XP` });
    }
  }

  function openPostcard(c) {
    openSheet(`
      <div class="postcard-big">
        <div class="pc-stamp">${c.emoji}</div>
        <div class="eyebrow">Carte postale</div>
        <h3 id="sheet-title">${esc(c.city)}</h3>
        <p style="font-size:16px;line-height:1.55;margin:12px 0 16px">${esc(c.fact)}</p>
        <div class="card banner" style="margin:0">
          <div class="small muted">Expression à retenir</div>
          <div style="font-weight:800;font-size:18px;margin:4px 0 2px">« ${esc(c.expr)} »</div>
          <div class="small">= ${esc(c.meaning)}</div>
        </div>
        <button class="btn secondary block" id="pc-say" style="margin-top:14px">${ico("sound", "sm")} Écouter l'expression</button>
      </div>`, (root) => $("#pc-say", root).addEventListener("click", () => speak(c.expr)));
  }

  function renderQuiz() {
    titleEl.textContent = "Quiz";
    const doneToday = !!done[today()]?.quiz;
    const q = quizDaysTotal();
    const pos = tourPosition(q);
    const left = STOPS - pos.step;
    const tx = todayXP();
    const goal = settings.dailyGoal;
    const n = Math.max(settings.drillCount, 5);
    const reached = citiesReached(q);

    // This week, Monday first: a flame on every day with some practice.
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const iso = isoDate(d);
      return { label: d.toLocaleDateString("fr-FR", { weekday: "narrow" }), on: (game.daily[iso] || 0) > 0 || (activity[iso] || 0) > 0, today: iso === today() };
    });

    const trainPct = (pos.step / STOPS) * 100;
    view.innerHTML = `
      <div class="card week-card" aria-label="Cette semaine">
        <div class="week-strip">
          ${week.map((d) => `<div class="ws-day ${d.on ? "on" : ""} ${d.today ? "today" : ""}"><span class="ws-flame">${d.on ? "🔥" : ""}</span><span class="ws-label">${esc(d.label)}</span></div>`).join("")}
        </div>
        <div class="row spread small" style="margin-top:12px"><b>Objectif du jour</b><span class="muted">${Math.min(tx, goal)}/${goal} XP${tx >= goal ? " ✓" : ""}</span></div>
        <div class="progress-bar xp" style="margin-top:6px"><span style="width:${Math.min(1, tx / goal) * 100}%"></span></div>
      </div>

      <section class="journey">
        <div class="eyebrow">Ton Tour de France${pos.lap > 1 ? ` · tour ${pos.lap}` : ""}</div>
        <div class="j-cities">
          <div class="j-city"><span class="j-emoji">${pos.from.emoji}</span><span>${esc(pos.from.city)}</span></div>
          <div class="j-city right"><span class="j-emoji">${pos.to.emoji}</span><span>${esc(pos.to.city)}</span></div>
        </div>
        <div class="track" role="img" aria-label="${pos.step} quiz sur ${STOPS} vers ${esc(pos.to.city)}">
          <div class="track-fill" style="width:${trainPct}%"></div>
          ${Array.from({ length: STOPS + 1 }, (_, i) => `<span class="stop ${i <= pos.step ? "passed" : ""}" style="left:${(i / STOPS) * 100}%"></span>`).join("")}
          <span class="train" style="left:${trainPct}%">🚄</span>
        </div>
        <div class="j-msg">${doneToday
          ? `Quiz du jour fait ✓ Encore ${left} quiz pour arriver à ${esc(pos.to.city)} ${pos.to.emoji}`
          : `${left === 1 ? "Dernier quiz avant" : `Encore ${left} quiz avant`} ${esc(pos.to.city)} ${pos.to.emoji} · +${CITY_BONUS} XP à l'arrivée`}</div>
        <button class="btn block start-btn" id="start-main">${doneToday ? `${ico("refresh")} Refaire le quiz` : `${ico("zap", "fill")} Quiz du jour · ${n} questions`}</button>
      </section>

      <button class="card carnet-row" id="carnet">
        <span class="carnet-stamps">${TOUR.slice(0, reached).slice(-3).map((c) => `<span>${c.emoji}</span>`).join("")}</span>
        <span><b>Carnet de voyage</b><span class="muted small" style="display:block">${reached}/${TOUR.length} cartes postales</span></span>
        <span class="muted">${ico("chevron")}</span>
      </button>`;

    $("#start-main").addEventListener("click", () => startSession({ type: "daily" }));
    $("#carnet").addEventListener("click", () => openCarnet(reached));
  }

  function openCarnet(reached) {
    openSheet(`
      <h3 id="sheet-title" style="font-size:24px">Carnet de voyage</h3>
      <p class="muted" style="margin:4px 0 14px">${reached}/${TOUR.length} cartes postales · une nouvelle ville tous les ${STOPS} quiz</p>
      <div class="postcards">
        ${TOUR.map((c, i) => i < reached
          ? `<button class="postcard" data-pc="${i}"><span class="pc-emoji">${c.emoji}</span><span class="pc-name">${esc(c.city)}</span></button>`
          : `<div class="postcard locked" aria-label="Ville pas encore atteinte"><span class="pc-emoji">?</span><span class="pc-name">${i === reached ? esc(c.city) : "· · ·"}</span></div>`).join("")}
      </div>`, (root) => {
      $$("[data-pc]", root).forEach((b) => b.addEventListener("click", () => openPostcard(TOUR[Number(b.dataset.pc)])));
    });
  }

  const VIEWS = { quiz: renderQuiz, session: renderSession, speak: renderSpeak, practice: renderPractice, learn: renderLearn, dico: renderDico, write: renderWrite, listen: renderListen, stats: renderStats, settings: renderSettings };
  const HOME = "quiz";
  // Views reached from the top bar; they show "‹ back + title" instead of the stats.
  const TOP_BUTTONS = { dico: "#unlock-count", stats: "#stats-btn", settings: "#settings-btn" };
  let lastTab = HOME;

  function go(name) {
    if (location.hash !== "#" + name) location.hash = name;
    else route();
  }

  function route() {
    const name = (location.hash || "").slice(1);
    const v = VIEWS[name] ? name : HOME;
    cleanup?.(); cleanup = null;
    closeSheet();
    $$(".tabbar button").forEach((b) => b.toggleAttribute("aria-current", false));
    $(`.tabbar button[data-view="${v}"]`)?.setAttribute("aria-current", "page");
    if ($(`.tabbar button[data-view="${v}"]`)) lastTab = v;
    for (const [view_, sel] of Object.entries(TOP_BUTTONS)) $(sel).setAttribute("aria-pressed", v === view_);
    // A session is full screen: no top bar, no tab bar, nothing else to tap.
    document.body.classList.toggle("in-session", v === "session");
    VIEWS[v]();
    updateHeaderCount();
    window.scrollTo(0, 0);
    if (v !== "session") setTimeout(showPending, 300);
  }

  $$(".tabbar button").forEach((b) => b.addEventListener("click", () => go(b.dataset.view)));
  for (const [view_, sel] of Object.entries(TOP_BUTTONS)) $(sel).addEventListener("click", () => go(view_));
  window.addEventListener("hashchange", route);
  document.addEventListener("click", (e) => {
    if (!e.target.closest("a[data-podcast]")) return;
    if (!done[today()]?.listening) { addXP(10); toast("🎧 +10 XP pour l'écoute"); }
    markDone("listening");
  });

  applyTheme();
  updateHeaderCount();
  if (!location.hash) history.replaceState(null, "", "#" + HOME);
  route();

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();

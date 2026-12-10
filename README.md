# Français Avancé 🇫🇷

**A gamified, offline-first French practice app for B2/C1 learners — designed to be ADHD-friendly.**

[![Netlify Status](https://api.netlify.com/api/v1/badges/f158b4e6-190d-4553-9f3a-cd6468f25354/deploy-status)](https://app.netlify.com/sites/superb-taiyaki-3ca707/deploys)
![PWA](https://img.shields.io/badge/PWA-installable%20%26%20offline-5b4cf5)
![Vanilla JS](https://img.shields.io/badge/vanilla%20JS-no%20framework-f7df1e)
![Python](https://img.shields.io/badge/Python-data%20pipeline-3776ab)

**▶ Live app:** https://superb-taiyaki-3ca707.netlify.app — open it on a phone and *Add to Home Screen* to install it.
The interface is in French (it's a French-learning app); this README is in English.

<p align="center">
  <img src="docs/screenshots/01-quiz.jpg" width="200" alt="Quiz screen with the Tour de France journey">
  <img src="docs/screenshots/04-question.jpg" width="200" alt="Multiple-choice question in a session">
  <img src="docs/screenshots/05-feedback.jpg" width="200" alt="Instant feedback panel with XP">
  <img src="docs/screenshots/02-learn.jpg" width="200" alt="Verb, words and grammar of the day">
</p>
<p align="center">
  <img src="docs/screenshots/06-write.jpg" width="200" alt="Writing challenge with live missions">
  <img src="docs/screenshots/09-grammar.jpg" width="200" alt="Grammar correction with tap-to-fix suggestions">
  <img src="docs/screenshots/07-progress.jpg" width="200" alt="Progress: level, XP per day, badges">
  <img src="docs/screenshots/10-dark.jpg" width="200" alt="Dark mode">
</p>

---

## The problem

Upper-intermediate learners hit a plateau: beginner apps are too easy, and "serious" material (grammar books, long podcasts) is hard to keep up with daily — especially with ADHD. I wanted something that:

- takes **2 minutes** and gives an obvious "next thing to do";
- keeps **advanced** content (subjunctive, connectors, idioms, academic vocabulary);
- rewards consistency without punishing mistakes;
- works **offline**, with **no account** and no data leaving the phone.

## What it does

| Tab | What you do |
|---|---|
| ⚡ **Quiz** | One daily quiz (today's words + verb, then review). Each quiz moves a train along a **Tour de France**: every 3 quizzes you reach a new city and collect a **postcard** with a fact and a French expression. |
| 💡 **Apprendre** | Verb of the day (conjugation, example, audio), 3 words of the day, and a grammar sheet of the day with a mini-quiz. |
| 🎯 **Pratique** | Focused sessions: verbs, vocabulary, grammar sheets, and **weak spots** (items you get wrong most). |
| ✍️ **Écrire** | A daily writing challenge with **live missions** (use *« néanmoins »*, 30 words…) that tick as you type, **grammar correction** with tap-to-fix suggestions, and up to 3 stars. |
| 🎧 **Podcasts** | Native and learner podcasts with filters (level, length, topic, platform: Spotify / YouTube / web). |
| 📖 **Dictionnaire** | Your personal dictionary: every word or verb form you get right is added, with translation, example, pronunciation and conjugation tables. |

**Game layer:** XP, combos, levels, a daily goal ring, streak flames, 15 badges, confetti, synthesized sound effects and haptics.

## Design decisions

- **One main action per screen.** Every tab fits on a single phone screen (checked at 360×740 and 375×812); secondary content opens in bottom sheets.
- **ADHD-friendly sessions.** One question at a time, mostly multiple choice, instant green/red feedback, sessions of 5 questions by default. Missed questions come back at the end — there are **no lives**: mistakes are part of learning, not a penalty.
- **An original progress mechanic.** Instead of a generic level path, progress is a trip through French cities — tied to the language and culture being learned, with collectible postcards as the reason to come back tomorrow.
- **Privacy by default.** All progress lives in the phone's `localStorage`. The only network call is the optional grammar check, which sends just the text being checked. Backups are a JSON export/import.
- **Accessible and calm.** Light/dark themes, `prefers-reduced-motion` respected, ARIA labels on icon buttons and progress indicators, French typography (non-breaking spaces before `! ?`).

## Tech

- **Frontend:** vanilla JavaScript single-page app (~2.3k lines), hand-written CSS design system with light/dark tokens, inline SVG icon set. No framework, no build step for the app itself.
- **PWA:** web app manifest, installable on Android/iOS, **service worker** with network-first caching so it works offline and updates itself.
- **Browser APIs:** Web Speech API (French pronunciation), Web Audio API (sound effects generated at runtime, no audio files), Canvas (confetti), Vibration API, `localStorage`.
- **Grammar check:** [LanguageTool](https://languagetool.org) public API, with errors highlighted in the text and replacements applied in place.
- **Content pipeline (Python):** CSV files in `data/` are the source of truth; `scripts/build_mobile_data.py` turns them into the app's data bundle (and fixes things like past-participle agreement with *être*). Icons are rendered with Pillow.
- **CI/CD:** every push to `main` is built and deployed by **Netlify** (`netlify.toml`): it regenerates the data and stamps a new service-worker version so installed phones pick up the update.
- **Planning:** backlog and ideas tracked in Jira (epics for the current app and future ideas).

```mermaid
flowchart LR
  CSV["data/*.csv<br/>verbs, vocabulary, podcasts…"] -->|build_mobile_data.py| DATA["mobile/data.js"]
  subgraph Netlify["Netlify (on every push)"]
    DATA
    VER["bump_version.py<br/>new service-worker version"]
  end
  Netlify -->|HTTPS| PHONE
  subgraph PHONE["Phone (installed PWA)"]
    APP["app.js<br/>vanilla JS SPA"] --> STORE[("localStorage<br/>progress, XP, texts")]
    SW["service worker<br/>offline cache"] -.-> APP
  end
  APP -->|"only the text being checked"| LT["LanguageTool API"]
```

### Some details I'm happy with

- **Adaptive practice without ML:** items are drawn with weighted sampling — never-seen items first, then the ones with the lowest accuracy; mastered items fade out.
- **Forgiving answer checking:** accepts an optional pronoun (*« nous avons cru »*), curly apostrophes from phone keyboards, feminine/plural agreement (*parti(e)s*), and says *« Presque ! Attention aux accents »* when only accents differ.
- **Mission detection in free text:** French tokenization that matches expressions with articles and inflections (*« engendrer »* is satisfied by *« a engendré »*), and counts connectors as whole words (so *or* isn't found inside *alors*).
- **Theme before first paint:** the saved theme is applied by an inline script in `<head>` (with the matching `color-scheme` and status-bar colour), so the app never flashes the wrong theme on launch.

## Project structure

```
├── mobile/              the app (PWA): index.html, app.js, styles.css, lessons.js, sw.js, icons/
├── data/                content as CSV: verbs (2,232 conjugated forms), vocabulary, podcasts, writing topics
├── scripts/             build_mobile_data.py · bump_version.py · make_icons.py · generate_verbs_csv.py · deploy.ps1
├── prototype/           v1: the original Streamlit prototype
├── docs/screenshots/    images used in this README
└── netlify.toml         build & deploy configuration
```

**Content:** 62 verbs × 6 tenses × 6 persons, 59 advanced words and idioms, 11 grammar sheets with quizzes, 20 writing prompts, 19 podcasts, 12 cities with postcards.

## Run it locally

```bash
# serve the app
python -m http.server 8600 --directory mobile
# open http://localhost:8600

# after editing a CSV in data/
python scripts/build_mobile_data.py
```

## How it evolved

1. **v1 — Streamlit prototype** (`prototype/`): validated the idea (conjugation drills, vocabulary, writing metrics) as a desktop web app.
2. **v2 — installable PWA** (`mobile/`): rebuilt for the phone, offline, with a personal dictionary.
3. **Iterations from daily use:** gamification, ADHD-friendly sessions, grammar correction, writing missions, the Tour de France, and a redesign so every screen fits without scrolling.

## Roadmap

- 🗣️ **Speak** tab: pronunciation / speaking practice (tab already in place).
- 🎧 Link to a specific podcast episode, with verified Spotify/YouTube links.
- 🌍 More languages, each with its own journey, and a general map of conquered cities.
- ☁️ Optional cloud sync between devices.

## About

Built by **Joana Rodrigues** ([@joanaramosrodrigues](https://github.com/joanaramosrodrigues)) — product idea, design direction, content choices and testing on my own phone — developed iteratively with AI pair-programming (Claude Code).

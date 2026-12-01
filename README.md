# Subtivio

> **AI Subtitle Translation & Frame-Accurate Timing Studio**  
> Translate, retime, edit, and synchronize SRT and WebVTT subtitle files with zero timestamp drift, real-time reading speed metrics, and multi-engine AI localization.

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-blue?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-Vitest%205-brightgreen?style=flat-square&logo=vitest)](https://vitest.dev/)
[![License: TBD](https://img.shields.io/badge/License-TBD-lightgrey?style=flat-square)](#license)

---

## Key Features

- **Zero-Drift Timestamp Isolation:** Decouples subtitle timecodes and WebVTT cue settings from translation payloads so cue boundaries never shift.
- **Multi-Engine AI Translation:** Works out of the box with a free Google Translate endpoint, plus optional Google Gemini (`gemini-2.5-flash-lite` default), OpenAI (`gpt-4o-mini` / `gpt-4o`), and DeepL support.
- **Reading Speed (CPS) Guard:** Computes Characters-Per-Second per cue (stripping HTML tags) and highlights moderate (`> 17 CPS`) and fast (`> 22 CPS`) captions.
- **In-Browser Video Preview:** Drag and drop local `.mp4` or `.webm` files for private client-side playback, or scrub an automatically synthesized cue timeline.
- **Non-Destructive Cue Editor:** Split cues at word midpoints, merge adjacent cues, shift global timing in milliseconds, and run bulk find-and-replace.
- **Phonetic Transliteration:** Real-time Romanized phonetic typing for Indic and non-Latin scripts (Malayalam, Hindi, Tamil, Telugu, Bengali, Arabic, Persian, Russian, and more).
- **Bilingual & Cross-Format Export:** Export `.srt` or `.vtt` in `translated`, `original`, `bilingual-stacked`, or `bilingual-inline` modes with optional millisecond offsets.
- **Community Subtitle Hub:** Publish, browse, filter, and download subtitle tracks backed by MongoDB/Backblaze B2 or automatic local fallbacks.

---

## Tech Stack

- **Framework & UI:** Next.js 16.4 (App Router), React 19.3, TypeScript 5 (strict), Tailwind CSS 3.4, Lucide React
- **Validation & Testing:** Zod 4, Vitest 5, ESLint 9
- **Optional Cloud Services (with automatic local fallbacks):**
  - **Database:** MongoDB 7 (falls back to `.published_subtitles.json` and `.auth_store.json`)
  - **Object Storage:** Backblaze B2 via AWS SDK S3 (falls back to local serialization)
  - **Email / OTP Auth:** Resend (falls back to terminal `stdout` OTP simulation)

---

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) `18.18.0+` (`20+` LTS recommended)
- `npm` (or `pnpm`, `yarn`, `bun`)

### 1. Clone and Install

```bash
git clone https://github.com/Rahul0070050/SubLingo.git subtivio
cd subtivio
npm install
```

### 2. Configure Environment (Optional)

Subtivio runs with zero configuration using the free translation engine and local fallbacks. To add LLM keys or cloud services:

```bash
cp .env.example .env.local
```

See [docs/configuration.md](./docs/configuration.md) for all environment variables.

### 3. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Basic Usage

### Web Studio

1. Open `/translate` (`http://localhost:3000/translate`).
2. Upload an `.srt` or `.vtt` file (up to 10 MB) or load a built-in sample track.
3. Choose a target language, translation provider, optional glossary terms, and tone (`natural`, `formal`, `casual`, `literal`).
4. Review CPS badges, refine text in `/translate` or adjust timings in `/editor`, and export as `.srt` or `.vtt`.

### API Example (`POST /api/translate`)

```bash
curl -X POST http://localhost:3000/api/translate \
  -H "Content-Type: application/json" \
  -d '{
    "cues": [{
      "id": 1,
      "startTime": "00:00:01,000",
      "endTime": "00:00:03,500",
      "startSeconds": 1.0,
      "endSeconds": 3.5,
      "originalText": "Hello and welcome to Subtivio Studio."
    }],
    "settings": {
      "sourceLang": "en",
      "targetLang": "es",
      "provider": "free-engine",
      "tone": "natural"
    }
  }'
```

---

## Project Structure

```text
subtivio/
├── src/
│   ├── app/             # Next.js App Router pages (/translate, /editor, /subtitles, /login) & /api/*
│   ├── components/      # React UI primitives, modals, header, and studio workspaces
│   └── lib/             # Parsers, serializers, translation engines, transliteration, auth, storage
├── docs/                # Installation, architecture, and configuration references
├── public/              # Static assets and studio screenshots
└── .github/             # Issue and pull request templates
```

---

## Documentation

- **[Agent Guide](./AGENTS.md)** — Verification gates, architectural invariants, and context pointers for AI coding agents.
- **[Installation & Troubleshooting](./docs/installation.md)** — Local vs. cloud setup, Docker MongoDB, and common fixes.
- **[Architecture & Design](./docs/architecture.md)** — Timestamp isolation, CPS math, translation pipeline, and persistence fallbacks.
- **[Configuration Reference](./docs/configuration.md)** — Environment variables, model options, and client-side key privacy.
- **[UI Components Guide](./src/components/README.md)** — Component layout, workspaces, and styling rules.
- **[Core Domain Libraries](./src/lib/README.md)** — Subsystems, data contracts, and unit test entry points.

---

## Contributing & Scripts

Read [CONTRIBUTING.md](./CONTRIBUTING.md) and our [Code of Conduct](./CODE_OF_CONDUCT.md) before opening a pull request. Use the templates in [`.github/`](./.github/) for bug reports, feature requests, and PRs.

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js dev server at `localhost:3000` |
| `npm run build` | Build production bundle (`next build --webpack`) |
| `npm run start` | Serve production build |
| `npm run lint` | Run ESLint 9 across the workspace |
| `npm test` | Run Vitest unit test suite |

---

## Security

Report security issues privately by following [SECURITY.md](./SECURITY.md).

---

## License

No `LICENSE` file has been added to this repository yet (MIT is suggested in project history). Add a `LICENSE` file before public distribution.

---

## Contact

- **Issues & Questions:** [GitHub Issues](https://github.com/Rahul0070050/SubLingo/issues)
- **Maintainer:** [@Rahul0070050](https://github.com/Rahul0070050)

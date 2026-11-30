# Subtivio

> **AI Subtitle Translation & Frame-Accurate Timing Studio**  
> Translate, retarget, edit, and synchronize SRT and WebVTT subtitle tracks with zero timing drift, dynamic reading speed metrics, and multi-engine AI localization.

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-blue?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-Vitest%20Passed-brightgreen?style=flat-square&logo=vitest)](https://vitest.dev/)
[![License: TBD](https://img.shields.io/badge/License-TBD-lightgrey?style=flat-square)](#license)

---

<!-- ![Subtivio Studio Landing Page](./public/screenshots/landing-page.png) -->

## ✨ Key Features

- **⏱️ Frame-Accurate Millisecond Locks:** Separates timecodes from text payloads during translation to completely prevent timestamp drift and cue hallucinations.
- **🌐 Multi-Engine AI Localization:** Works out of the box with a zero-config built-in engine, with optional support for Google Gemini (1.5/2.0 Flash), OpenAI (GPT-4o/4o-mini), and DeepL.
- **📊 Characters-Per-Second (CPS) Guard:** Real-time reading speed calculation against international standards (e.g. Netflix $\le 17\text{ CPS}$) to alert against hurried subtitles.
- **🎬 In-Browser Video Studio:** Drag-and-drop local `.mp4`/`.webm` footage for instant private overlay verification, or scrub using the synthesized audio-cue timeline.
- **✂️ Non-Destructive Cue Editor:** Split long lines into balanced halves, merge contiguous segments, shift global time offsets, and run bulk search & replace.
- **🔤 Phonetic Transliteration:** Integrated native phonetic typing support for Indic languages (Malayalam, Hindi, Tamil, Telugu, and more).
- **📦 Versatile Bilingual Exports:** Export localized SRT/WebVTT tracks as clean translations, dual stacked lines, or inline review formats.
- **📚 Community Subtitle Hub:** Discover, publish, filter, and share community-translated subtitle tracks with cloud or local persistence.

---

## 🛠️ Tech Stack

- **Core:** [Next.js 16](https://nextjs.org/) (App Router, Route Handlers), [React 19](https://react.dev/), [TypeScript 5](https://www.typescriptlang.org/)
- **Styling & UI:** [Tailwind CSS 3.4](https://tailwindcss.com/), [Lucide React](https://lucide.dev/), `canvas-confetti`
- **Validation:** [Zod 4](https://zod.dev/) for type-safe API boundaries
- **Testing:** [Vitest 5](https://vitest.dev/)
- **Persistence (Optional Cloud / Automatic Local Fallback):**
  - **Database:** MongoDB Atlas or local JSON fallback (`.published_subtitles.json`)
  - **Cloud Object Storage:** Backblaze B2 (S3 API) or browser/local fallback
  - **Authentication & Email:** Resend passwordless OTP or terminal simulation fallback

---

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) `18.18.0` or higher (`20+` LTS recommended)
- `npm` (or `pnpm`, `yarn`, `bun`)

### 1. Clone & Install

```bash
git clone https://github.com/Rahul0070050/SubLingo.git subtivio
cd subtivio
npm install
```

### 2. Configure Environment (Optional)

Subtivio functions out of the box with zero external configuration using its free translation engine and local storage fallbacks. To connect custom LLMs or cloud storage:

```bash
cp .env.example .env.local
```

See [docs/configuration.md](./docs/configuration.md) for variable details.

### 3. Run the Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📖 Basic Usage Example

### Ingest and Translate via Web Interface

1. Open the **[Translate Workspace](http://localhost:3000/translate)**.
2. Drag and drop any `.srt` or `.vtt` file, or click one of the interactive sample presets.
3. Select your target language and preferred translation engine (e.g. Free Engine, Gemini, OpenAI, or DeepL).
4. Review cue pacing with real-time **CPS indicators** and adjust text in the side-by-side view.
5. Click **Export** to download your localized subtitle file in standard or bilingual stacked layout.

### Programmatic API

Dispatches subtitle cues to the translation engine:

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

## 📂 Project Structure

```text
subtivio/
├── src/
│   ├── app/                 # Next.js App Router (pages & API endpoints)
│   │   ├── api/             # REST endpoints (auth, subtitles, translate)
│   │   ├── editor/          # Timeline and cue editor workspace
│   │   ├── subtitles/       # Community subtitle hub and catalog
│   │   └── translate/       # Multi-engine translation workspace
│   ├── components/          # React components (layout, modals, studio, ui)
│   └── lib/                 # Core domain logic (subtitles, engines, auth, db)
├── docs/                    # Architectural specs, installation & configuration
├── public/                  # Static media, icons, and studio screenshots
└── .github/                 # Issue templates and contribution workflows
```

---

## 📚 Documentation

For in-depth guides and technical details:

- **[Installation & Troubleshooting Guide](./docs/installation.md)** — Detailed environment setup, Docker MongoDB tips, and common issues.
- **[Architecture & Design Principles](./docs/architecture.md)** — Subtitle parsing pipeline, zero-drift timestamp isolation, and fallback design.
- **[Configuration Reference](./docs/configuration.md)** — Full environment variable specs and provider setup guides.
- **[UI Components Guide](./src/components/README.md)** — Frontend component hierarchy and workspace design.
- **[Core Domain Libraries](./src/lib/README.md)** — Parser, translation pipeline, transliteration, and storage internals.

---

## 🤝 Contributing

We welcome contributions from the open-source community! Whether you want to fix a bug, improve translation prompt fidelity, add language support, or expand test coverage:

1. Review our **[CONTRIBUTING.md](./CONTRIBUTING.md)** for development workflow and standards.
2. Read our **[CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)** to keep our community inclusive.
3. Check open issues on GitHub or submit a **[Bug Report](./.github/ISSUE_TEMPLATE/bug_report.md)** or **[Feature Request](./.github/ISSUE_TEMPLATE/feature_request.md)**.

### Available Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts Next.js development server at `localhost:3000` |
| `npm run build` | Compiles the production build with type checking |
| `npm run start` | Boots the compiled production server |
| `npm run lint` | Runs ESLint 9 checks across the codebase |
| `npm test` | Runs Vitest unit and integration test suite |

---

## 🔒 Security

For responsible vulnerability reporting, please refer to our **[SECURITY.md](./SECURITY.md)**.

---

## 📄 License

Subtivio's open-source license is currently being finalized (suggested: [MIT License](https://opensource.org/licenses/MIT)). See [LICENSE](./LICENSE) once published.

---

## 💬 Contact & Support

- **Repository Issues:** [GitHub Issues](https://github.com/Rahul0070050/SubLingo/issues)
- **Maintainer:** [@Rahul0070050](https://github.com/Rahul0070050)

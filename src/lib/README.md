# Core Domain Libraries (`src/lib`)

This directory houses the core business logic, algorithmic engines, subtitle parsers, serializers, translation providers, and persistence adapters for Subtivio.

---

## Directory Overview

```text
src/lib/
├── auth/                    # Authentication, OTP generation, and master passkeys
│   ├── AuthContext.tsx      # React context provider for client-side auth state
│   ├── store.ts             # Auth session store (MongoDB with .auth_store.json fallback)
│   └── types.ts             # Auth records and session data models
├── db/                      # Database client
│   └── mongodb.ts           # Cached MongoDB client connection pool
├── email/                   # Outgoing email dispatch
│   └── resend.ts            # Resend client wrapper with developer console simulation
├── storage/                 # Cloud object storage
│   └── b2.ts                # Backblaze B2 S3 SDK wrapper with local storage fallback
├── subtitles/               # Subtitle parsing, retiming, and serialization
│   ├── parser.ts            # Deterministic SRT and WebVTT parser
│   ├── serializer.ts        # SRT and WebVTT formatting & export engine
│   ├── storage.ts           # Cross-workspace browser localStorage session persistence
│   ├── publishedStore.ts    # Community subtitle storage (MongoDB or local fallback)
│   ├── samples.ts           # Curated demo subtitle files (Sci-Fi, Tech, etc.)
│   └── types.ts             # Core subtitle cue and file interfaces
├── translation/             # Multi-engine translation pipeline
│   ├── engine.ts            # Translation orchestrator (Free Engine, Gemini, OpenAI, DeepL)
│   ├── errors.ts            # Error sanitization and OWASP CWE-209 data protection
│   └── languages.ts         # Supported language codes, names, and directionality
├── transliteration/         # Indic phonetic transliteration
│   ├── languages.ts         # Transliteration language configs and ITC mapping
│   └── transliterateClient.ts # API client with client-side memory caching
└── utils/                   # General utility functions
    ├── uuid.ts              # RFC4122-compliant UUID generation
    └── utils.ts             # Tailwind class merging (clsx + tailwind-merge)
```

---

## Core Algorithms & Subsystems

### 1. Subtitle Parser (`parser.ts`)
- Ingests raw `.srt` or `.vtt` strings and normalizes line breaks (`CRLF` -> `LF`).
- Accurately converts timestamp strings (`HH:MM:SS,mmm` and `HH:MM:SS.mmm`) into floating-point seconds (`startSeconds`, `endSeconds`).
- Retains cue settings (e.g. WebVTT `line:0% align:center`) and inline tags (`<i>`, `<b>`, `<u>`).

### 2. Subtitle Serializer (`serializer.ts`)
- Serializes `SubtitleCue[]` back into standard `.srt` or `.vtt` format.
- Supports 4 export modes:
  - `translated`: Localized text only.
  - `original`: Source text only.
  - `bilingual-stacked`: Localized line stacked over source line.
  - `bilingual-inline`: Format `Localized (Source)`.
- Applies optional millisecond time offsets globally.

### 3. Translation Orchestrator (`translation/engine.ts`)
- Dispatches subtitle batches to the chosen provider:
  - **Free Engine:** Translates dialogue via public translation endpoint with exponential backoff and batch slicing.
  - **Google Gemini:** Leverages Gemini 1.5/2.0 Flash models via structured prompts.
  - **OpenAI:** Dispatches structured requests to GPT-4o / GPT-4o-mini.
  - **DeepL:** Interfaces with DeepL Free and Pro API endpoints.
- Injects glossary pairs to prevent hallucination of character names and technical terms.
- Enforces tone styles (`natural`, `formal`, `casual`, `literal`).

### 4. Resilient Fallbacks
All modules under `src/lib` are designed to fail open and fall back gracefully:
- Missing MongoDB -> Uses `.published_subtitles.json` or `.auth_store.json`.
- Missing Resend Key -> Prints OTP to terminal `stdout`.
- Missing B2 Credentials -> Falls back to in-memory buffers.

---

## Running Unit Tests

Every critical module in `src/lib/` has corresponding tests in `__tests__/`:

```bash
# Run all lib unit tests
npm test

# Run tests for a specific module
npx vitest src/lib/subtitles
npx vitest src/lib/translation
npx vitest src/lib/auth
```

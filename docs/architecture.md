# Architecture & Design

Subtivio is a Next.js 16 (App Router) application for translating, retiming, editing, and publishing `.srt` and `.vtt` subtitle tracks. Its architecture isolates immutable timing metadata from translation payloads and provides local fallbacks for every external service.

---

## Core Architectural Invariants

### 1. Zero-Drift Timestamp Isolation

General-purpose translation often merges cues, drops indices, or alters timestamps. Subtivio prevents timing drift by separating structural timing from translatable text:

```mermaid
flowchart TD
    Upload["Raw .SRT / .VTT Input"] --> Parse["parseSRT() / parseVTT()"]
    Parse --> Cues["SubtitleCue[] (id, startTime, endTime, startSeconds, endSeconds, settings)"]
    Cues --> Strip["Extract id + originalText"]
    Strip --> Engine["executeBatchTranslation()"]
    Engine --> Map["Map translatedText back to cue.id"]
    Cues --> Map
    Map --> CPS["calculateCPS() per cue"]
    CPS --> Workspace["/translate, /editor, or /api/subtitles/export"]
```

- **Parsing (`src/lib/subtitles/parser.ts`):** Normalizes line endings, converts `HH:MM:SS,mmm`, `HH:MM:SS.mmm`, and `MM:SS.mmm` into `startSeconds` and `endSeconds`, and retains WebVTT `settings` (e.g. `line:0% align:center`) and header metadata.
- **Translation Dispatch (`src/lib/translation/engine.ts`):**
  - **Free Engine:** Splits non-empty cues into batches of up to **10 cues or 1,200 characters**, waits **400 ms** between batches, wraps multi-cue requests with `[[---<id>---]]` delimiters, retries `429`/`5xx` with exponential backoff (up to 3 retries), and falls back to per-cue translation if a delimiter is missing.
  - **Gemini & OpenAI:** Send `[{ id, text }]` JSON arrays with system instructions to preserve line breaks and inline HTML tags (`<i>`, `<b>`), enforcing optional `tone` and `glossary` maps (Gemini prompt explicitly injects `tone` and `glossary`).
  - **DeepL:** Sends `originalText[]` arrays with `preserve_formatting: true` and aligns responses by array index.
- **Immutability Guarantee:** Any cue missing from an upstream response falls back to `cue.originalText`, keeping the cue count and timestamps 1:1 with the input.

### 2. Reading Speed (CPS) Calculation & Thresholds

`calculateCPS(text, durationSeconds)` in `src/lib/subtitles/parser.ts` strips HTML tags (`/<[^>]*>/g`), trims whitespace, and rounds `cleanText.length / durationSeconds` to one decimal place (`0` if `durationSeconds <= 0`).

UI components (`src/components/studio/SubtitleEditor.tsx` and `src/app/translate/page.tsx`) classify cues into three tiers:

| CPS Range | UI State | Meaning |
| :--- | :--- | :--- |
| `<= 17` | Normal / Optimal | Comfortable broadcast reading speed |
| `17.1 – 22` | Warning (Amber) | Moderate/elevated reading speed |
| `> 22` | Destructive (Red / `Fast`) | Exceeds standard readability pace |

### 3. Security & Error Masking (OWASP CWE-209)

- **API Input Validation:** API route handlers validate request bodies with Zod (`safeParse`) and enforce a **10 MB** payload cap in `POST /api/subtitles/parse`.
- **Error Sanitization (`src/lib/translation/errors.ts`):** `TranslationError` and `sanitizeTranslationError()` strip upstream endpoints, HTTP status leaks, API keys, and stack traces before sending error payloads to clients.

### 4. Cue Editing Operations

- **Translate Workspace (`/translate` + `SubtitleEditor.tsx`):** Inline cue text editing, per-cue retranslation, cue deletion, status filtering (`all`, `completed`, `pending`, `error`), case-insensitive text/timestamp search, WebVTT alignment controls (`CueStyleToolbar.tsx`), global millisecond shift (`QuickTimeShift.tsx`), and phonetic Indic transliteration (`TransliteratedTextarea.tsx`).
- **Timeline Editor (`/editor`):**
  - **Split Cue:** Splits `originalText` at the word midpoint (`Math.ceil(words.length / 2)`) and divides cue duration at the time midpoint (`(startSeconds + endSeconds) / 2`).
  - **Merge Cue:** Joins the selected cue with the next adjacent cue, keeping the first `startSeconds` and second `endSeconds`, and re-indexes cues sequentially.
  - **Global Time Shift:** Adds a positive or negative millisecond offset to all cues (clamped at `>= 0` seconds).
  - **Find & Replace:** Performs exact string `replaceAll()` across `originalText` on all cues.
- **Video Preview (`SynchronizedPreview.tsx`):** Plays local `.mp4`/`.webm` files client-side via object URLs with zero server upload, or synthesizes a scrubbable timeline from cue durations when no video is loaded.

### 5. Dual-Mode Persistence Architecture

| Subsystem | Cloud Mode (Env Configured) | Local Fallback Mode (Zero Config) |
| :--- | :--- | :--- |
| **Auth Store** (`src/lib/auth/store.ts`) | MongoDB `otps` & `passkeys` (with TTL auto-expiry) | In-memory OTPs + `.auth_store.json` passkeys |
| **Email Dispatch** (`src/lib/email/resend.ts`) | Resend transactional email | Console simulation (`[RESEND SIMULATION]`) + `previewOtp` |
| **Catalog Metadata** (`src/lib/subtitles/publishedStore.ts`) | MongoDB `published_subtitles` | `.published_subtitles.json` + built-in seed entries |
| **Published Files** (`src/lib/storage/b2.ts`) | Backblaze B2 S3 bucket + presigned URLs | On-demand serialization via `serializeSubtitles()` |
| **Active Workspace** (`src/lib/subtitles/storage.ts`) | Browser `localStorage` (`subtivio_current_subtitles`) | Browser `localStorage` (`subtivio_current_subtitles`) |

---

## Application & API Map

### Pages (`src/app/`)

| Route | File | Purpose |
| :--- | :--- | :--- |
| `/` | `src/app/page.tsx` | Landing page |
| `/translate` | `src/app/translate/page.tsx` | Multi-engine translation studio and video preview |
| `/editor` | `src/app/editor/page.tsx` | Cue splitting, merging, retiming, and find/replace |
| `/subtitles` | `src/app/subtitles/page.tsx` | Community subtitle catalog and filtering |
| `/subtitles/[id]` | `src/app/subtitles/[id]/page.tsx` | Published subtitle detail, preview, and download |
| `/login` | `src/app/login/page.tsx` | Passwordless OTP and 24-hour passkey login |

### Route Handlers (`src/app/api/`)

| Endpoint | Methods | Purpose |
| :--- | :--- | :--- |
| `/api/translate` | `POST` | Batch cue translation with Zod validation and CWE-209 masking |
| `/api/transliterate` | `GET` | Phonetic transliteration candidates with in-memory cache (max 5,000 keys) |
| `/api/subtitles/parse` | `POST` | Parse `.srt`/`.vtt` content up to 10 MB |
| `/api/subtitles/export` | `POST` | Serialize cues to `.srt`/`.vtt` (`translated`, `original`, `bilingual-stacked`, `bilingual-inline`) |
| `/api/subtitles/publish` | `POST` | Publish track metadata to store and optional file to Backblaze B2 |
| `/api/subtitles/published` | `GET` | List/filter published subtitle tracks |
| `/api/subtitles/published/[id]` | `GET`, `POST` | Fetch track details/presigned URL (`GET`) or download serialized/B2 track (`POST`) |
| `/api/auth/send-otp` | `POST` | Issue 6-digit OTP (10-min TTL, 20s cooldown, trusted email domains) |
| `/api/auth/verify-otp` | `POST` | Verify OTP, set session cookie, and issue 24-hour passkey |
| `/api/auth/login-passkey` | `POST` | Authenticate using an active 24-hour passkey |
| `/api/auth/me` | `GET` | Inspect current authenticated session |
| `/api/auth/logout` | `POST` | Clear authentication session |

> [!NOTE]
> Next.js 16 dynamic route handlers (`[id]`) receive `params` as a `Promise` and must `await params`. Production builds use `next build --webpack` (`package.json`).

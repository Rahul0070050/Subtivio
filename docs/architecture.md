# Architecture & Design Principles

Subtivio Studio is engineered as a robust, frame-accurate subtitle translation and synchronization suite. This document explains the core technical challenges of subtitle localization, how Subtivio solves them, and how the codebase is structured.

---

## The Subtitle Localization Problem

Subtitling is one of the most fragile steps in multimedia post-production. Feeding `.srt` or `.vtt` files directly into general-purpose Large Language Models (LLMs) or traditional web translators consistently introduces severe defects:

1. **Timestamp Drift:** LLMs merge, split, or drop cues, causing translated captions to fall out of sync with actor dialogue.
2. **Hallucinated or Lost Cue IDs:** Numbered sequences and timecodes are corrupted or omitted entirely.
3. **Pacing & Readability Collapse (Excessive CPS):** Translated text (especially when translating from English to Romance or Germanic languages) can expand by 30–50%. Without character-per-second constraints, captions flash on screen too quickly for viewers to read.
4. **Stripped Styling Tags:** HTML markers such as `<i>` (voiceover / off-screen speech), `<b>`, and WebVTT placement directives (`line:0% align:middle`) are deleted or malformed.

---

## Core Architectural Solutions

### 1. Zero-Drift Timestamp Isolation

Subtivio decouples subtitle timecodes from translation payloads:

```mermaid
flowchart TD
    Raw["Raw .SRT / .VTT Upload"] --> Parse["Deterministic Subtitle Parser"]
    Parse --> Isolated["Isolated Cue Structs (ID, Timestamps, Text)"]
    Isolated --> Payload["Text-Only Payload Strip"]
    Payload --> Engine["Translation Engine (Free / Gemini / OpenAI / DeepL)"]
    Engine --> Merge["1:1 Cue Reassembly & Validation"]
    Isolated --> Merge
    Merge --> CPS["CPS Analysis & Readability Guard"]
    CPS --> Studio["Interactive Studio & Video Overlay"]
```

1. **Ingestion & Parsing:** The parser reads SRT or WebVTT strings and computes fractional seconds (`startSeconds`, `endSeconds`) alongside original timestamps.
2. **Payload Extraction:** Only dialogue text is dispatched to translation providers. Timecodes are held immutably in memory and are never exposed to LLM rewrites.
3. **1:1 Structural Reassembly:** Translated responses are mapped back to their originating cue IDs. If an engine returns an unexpected count, fallback strategies ensure no cues are lost.

---

### 2. Reading Speed (CPS) Readability Guard

Subtitles that disappear too quickly degrade viewer comprehension. Subtivio enforces real-time **Characters-Per-Second (CPS)** evaluation for every cue:

$$\text{CPS} = \frac{\text{Length of dialogue text (excluding HTML tags)}}{\text{End Time in seconds} - \text{Start Time in seconds}}$$

#### Threshold Standards
- **Optimal ($\le 17\text{ CPS}$):** Standard broadcast reading speed conforming to Netflix, BBC, and EBU subtitle guidelines.
- **Warning / Fast ($> 17\text{ CPS}$):** Flagged visually in amber or red in the UI so translators can rephrase, shorten, or split the cue before publishing.

---

### 3. Multi-Engine Translation Architecture

Translation logic is abstracted behind a unified interface (`src/lib/translation/engine.ts`):

| Engine | Implementation | Characteristics |
| :--- | :--- | :--- |
| **Free Engine** | Built-in Google Translate endpoint | Zero configuration, automatic batching, rate-limit retry logic |
| **Google Gemini** | Google Generative AI (`gemini-1.5-flash`, `gemini-2.0-flash`) | Context-aware subtitle translation with glossary constraints |
| **OpenAI** | GPT-4o / GPT-4o-mini | High colloquial nuance, slang adaptation, tone control |
| **DeepL** | DeepL API Free (`:fx`) & DeepL Pro | Formal and commercial linguistic accuracy |

#### Custom Glossaries & Tone Controls
- **Tone Modifiers:** Cues can be localized with specific personas: `natural`, `formal`, `casual`, or `literal`.
- **Terminology Glossaries:** Fixed keyword-replacement dictionaries prevent LLMs from mistranslating proper nouns, sci-fi terms, or character names.
- **Client-Side Security:** Users can provide their own API keys via the browser settings modal. Keys are stored solely in browser `localStorage` and are never persisted to a server database.

---

### 4. Non-Destructive Cue Editor

The timeline editor (`src/components/studio/SubtitleEditor.tsx` & `src/app/editor/page.tsx`) provides precision controls:
- **Split Cue:** Splits an over-long cue at cursor position into two balanced cues, dividing the duration proportionally.
- **Merge Cues:** Joins consecutive cues, retaining the start timestamp of the first and the end timestamp of the second.
- **Global Time Shift:** Adjusts all cue timestamps forward or backward by custom millisecond increments to correct video desynchronization.
- **Search & Replace:** Case-sensitive or regex search across original or translated tracks.

---

### 5. Resilient Dual-Mode Persistence & Fallback Design

Subtivio can run completely standalone without any external infrastructure dependencies:

```text
┌───────────────────────────┬───────────────────────────┬───────────────────────────┐
│ Feature                   │ Cloud Production Mode     │ Local Fallback Mode       │
├───────────────────────────┼───────────────────────────┼───────────────────────────┤
│ Database Persistence      │ MongoDB Atlas Cluster     │ Local JSON file store     │
│ Object Storage            │ Backblaze B2 (S3 API)     │ In-memory / browser blobs │
│ Authentication Email      │ Resend API                │ Developer console logging │
│ AI Translation            │ Gemini / OpenAI / DeepL   │ Free built-in engine      │
└───────────────────────────┴───────────────────────────┴───────────────────────────┘
```

---

## Directory Organization

```text
src/
├── app/                     # Next.js 16 App Router
│   ├── api/                 # Serverless Route Handlers
│   │   ├── auth/            # Passwordless OTP & master passkey routes
│   │   ├── subtitles/       # Parse, export, publish, and community catalog
│   │   ├── translate/       # Translation batch execution endpoint
│   │   └── transliterate/   # Phonetic transliteration endpoint
│   ├── editor/              # Subtitle retiming and cue editor workspace
│   ├── subtitles/           # Community subtitle catalog & discovery
│   ├── translate/           # Multi-engine translation workspace
│   └── page.tsx             # Marketing landing page
├── components/
│   ├── layout/              # Navigation headers and page containers
│   ├── modals/              # Export, Publish, and Settings modals
│   ├── studio/              # Video preview, timeline editor, toolbar, uploader
│   └── ui/                  # Design system primitives (Button, Card, Modal, Toast)
└── lib/
    ├── auth/                # OTP verification, passkeys, session management
    ├── db/                  # MongoDB client connection pool
    ├── email/               # Resend email client & dev simulation
    ├── storage/             # Backblaze B2 S3 SDK client & fallbacks
    ├── subtitles/           # Parser, serializer, storage, and catalog store
    ├── translation/         # Multi-engine translation & error sanitization
    ├── transliteration/     # Indic phonetic transliteration engine
    └── utils/               # UUID generators and helper functions
```

# Core Domain Libraries (`src/lib`)

Shared TypeScript business logic, subtitle parsers and serializers, translation orchestrators, transliteration clients, authentication, and persistence adapters. All modules use the `@/*` path alias mapped to `src/*`.

---

## Directory Layout

```text
src/lib/
├── auth/
│   ├── AuthContext.tsx            # Client-side auth React context
│   ├── store.ts                   # OTP/passkey logic (MongoDB or .auth_store.json)
│   ├── types.ts                   # OtpRecord, PasskeyRecord, UserSession
│   └── __tests__/auth.test.ts
├── db/
│   └── mongodb.ts                 # HMR-safe MongoDB client + TTL index initialization
├── email/
│   └── resend.ts                  # Resend email sender with stdout dev simulation
├── storage/
│   ├── b2.ts                      # Backblaze B2 S3 client + presigned URLs
│   └── __tests__/b2.test.ts
├── subtitles/
│   ├── parser.ts                  # parseSRT(), parseVTT(), parseSubtitleFile(), calculateCPS()
│   ├── serializer.ts              # serializeSRT(), serializeVTT(), serializeSubtitles()
│   ├── storage.ts                 # Browser localStorage sync (`subtivio_current_subtitles`)
│   ├── publishedStore.ts          # Community catalog store (MongoDB or .published_subtitles.json)
│   ├── samples.ts                 # Built-in sample subtitle tracks
│   ├── types.ts                   # SubtitleCue, SubtitleFile, TranslationSettings, ExportOptions
│   └── __tests__/
├── translation/
│   ├── engine.ts                  # Free Engine, Gemini, OpenAI, and DeepL orchestrator
│   ├── errors.ts                  # TranslationError & OWASP CWE-209 sanitizeTranslationError()
│   ├── languages.ts               # SUPPORTED_LANGUAGES & getLanguageName()
│   └── __tests__/
├── transliteration/
│   ├── languages.ts               # TRANSLITERATION_MAP & getTransliterationConfig()
│   ├── transliterateClient.ts     # Client cache + offline Manglish fallback dictionary
│   └── __tests__/
├── utils/
│   ├── uuid.ts                    # RFC4122 UUID generation (`generateUUID`)
│   └── __tests__/uuid.test.ts
├── __tests__/                     # Shared lib tests (if added)
└── utils.ts                       # `cn()` helper (`clsx` + `tailwind-merge`)
```

---

## Core Subsystems & Constraints

### Subtitles (`src/lib/subtitles/`)
- **`parser.ts`:** Parses `.srt` and `.vtt` tracks, normalizes `\r\n` to `\n`, skips WebVTT `NOTE` blocks, preserves cue `settings`, and computes `readingSpeedCps` via `calculateCPS()` (HTML tags stripped).
- **`serializer.ts`:** Exports `translated`, `original`, `bilingual-stacked`, or `bilingual-inline` text, applies millisecond `timeOffsetMs` (clamped at `>= 0`), and normalizes line breaks (`CRLF` when `normalizeLineBreaks` is true).
- **`storage.ts`:** Persists the active `SubtitleFile` under `localStorage` key `subtivio_current_subtitles` across `/translate` and `/editor`.

### Translation (`src/lib/translation/`)
- **`engine.ts`:** `executeBatchTranslation(cues, settings)` routes to `free-engine`, `gemini`, `openai`, or `deepl`.
  - Free engine batches up to **10 cues / 1,200 chars** using `[[---<id>---]]` delimiters, paces batches at **400 ms**, retries up to 3 times (`sleep` capped at `10 ms` when `NODE_ENV === "test"`), and falls back to individual cues if a delimiter drops.
  - LLM engines map responses strictly by `cue.id`, preserving original timestamps.
- **`errors.ts`:** `sanitizeTranslationError()` strips internal URLs, API keys, and vendor details (OWASP CWE-209) before API routes respond.

### Auth, Email & Storage (`auth/`, `db/`, `email/`, `storage/`)
- **`auth/store.ts`:** Enforces `COMMON_TRUSTED_EMAIL_DOMAINS`, **10-minute** OTP TTL, **20-second** issue cooldown, and **24-hour** master passkeys.
- **Fallback Pattern:** Every adapter checks for its environment credentials (`MONGODB_URI`, `RESEND_API_KEY`, `B2_KEY_ID` + `B2_APPLICATION_KEY` + `B2_BUCKET_NAME`) and degrades gracefully to local files or in-memory serialization when unset.

---

## Running Module Tests

Vitest runs in the `node` environment (`vitest.config.mjs`):

```bash
npm test                                  # Run full suite
npx vitest src/lib/subtitles              # Run subtitle parser & store tests
npx vitest src/lib/translation            # Run engine & error masking tests
npx vitest src/lib/auth                   # Run OTP & passkey tests
```

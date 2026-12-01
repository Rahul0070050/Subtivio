# Configuration Reference

Subtivio reads server configuration from environment variables in `.env.local` (development) or hosting environment variables (production). Every variable is optional in local development because each subsystem includes a local fallback.

Create a local environment file from the template:

```bash
cp .env.example .env.local
```

---

## Environment Variables

| Variable | Default | Fallback When Unset | Purpose |
| :--- | :--- | :--- | :--- |
| `RESEND_API_KEY` | _None_ | Logs OTP to `stdout` (`[RESEND SIMULATION]`) | Resend API key for live OTP emails |
| `RESEND_FROM_EMAIL` | `Subtivio <onboarding@resend.dev>` | Uses default onboarding sender | `From` address for outgoing OTP emails |
| `MONGODB_URI` | _None_ | `.auth_store.json` & `.published_subtitles.json` | MongoDB connection URI (Atlas or local) |
| `MONGODB_DB_NAME` | `subtivio` | `"subtivio"` | Target MongoDB database name |
| `GEMINI_API_KEY` | _None_ | Uses per-request UI key if provided | Server-side Google Gemini API key |
| `OPENAI_API_KEY` | _None_ | Uses per-request UI key if provided | Server-side OpenAI API key |
| `DEEPL_API_KEY` | _None_ | Uses per-request API key if provided | Server-side DeepL Free (`:fx`) or Pro key |
| `B2_ENDPOINT` | `https://s3.us-east-005.backblazeb2.com` | Derived from `B2_REGION` or default US-East | Backblaze B2 S3-compatible endpoint |
| `B2_REGION` | `us-east-005` | Parsed from `B2_ENDPOINT` or `"us-east-005"` | Backblaze B2 bucket region |
| `B2_KEY_ID` | _None_ | Local serialization download | Backblaze B2 Application Key ID |
| `B2_APPLICATION_KEY` | _None_ | Local serialization download | Backblaze B2 Application Secret Key |
| `B2_BUCKET_NAME` | _None_ | Local serialization download | Backblaze B2 target bucket name |
| `NEXT_PUBLIC_APP_URL` | _None_ | Relative URLs | Public base URL for metadata and links |

---

## Subsystem Details

### 1. Authentication & Email (Resend)

Implemented in `src/lib/email/resend.ts` and `src/lib/auth/store.ts`:

- **`RESEND_API_KEY`:** Enables live OTP delivery via Resend. When omitted, `sendOtpEmail` simulates success and logs the 6-digit code to server `stdout`.
- **`RESEND_FROM_EMAIL`:** Defaults to `Subtivio <onboarding@resend.dev>`. Production custom domains require DNS verification in Resend.
- **Auth Rules:** OTPs expire after **10 minutes**, issuing a new OTP has a **20-second cooldown**, and verified sessions generate a **24-hour** master passkey. Email addresses must belong to `COMMON_TRUSTED_EMAIL_DOMAINS` (`gmail.com`, `outlook.com`, `yahoo.com`, `icloud.com`, `proton.me`, `zoho.com`, `aol.com`, etc.).

### 2. Database Persistence (MongoDB)

Implemented in `src/lib/db/mongodb.ts`:

- **`MONGODB_URI` & `MONGODB_DB_NAME`:** Connects with HMR-safe connection caching in development. On first `getDb()` call, `initIndexes()` creates TTL (`expireAfterSeconds: 0`) and lookup indexes on `otps` and `passkeys`.
- **Fallback:** When `MONGODB_URI` is unset or unreachable, auth passkeys persist to `.auth_store.json` and published subtitles persist to `.published_subtitles.json` (pre-seeded with sample catalog entries).

### 3. Translation Providers & Models

Implemented in `src/lib/translation/engine.ts` and configured in `src/components/modals/SettingsModal.tsx`:

| Provider ID | Default Model | UI-Selectable Models | API Endpoint / Notes |
| :--- | :--- | :--- | :--- |
| `free-engine` | Google Translate (`gtx`) | _N/A_ | Zero config; chunks cues up to 10 cues / 1200 chars |
| `gemini` | `gemini-2.5-flash-lite` | `gemini-2.5-flash-lite`, `gemini-flash-lite-latest`, `gemini-3.1-pro-preview` | Uses `GEMINI_API_KEY` or request `settings.apiKey` |
| `openai` | `gpt-4o-mini` | `gpt-4o-mini`, `gpt-4o` | Uses `OPENAI_API_KEY` or request `settings.apiKey` |
| `deepl` | DeepL REST v2 | _API-only (`POST /api/translate`)_ | Routes `:fx` keys to `api-free.deepl.com`, others to `api.deepl.com` |

> [!NOTE]
> `deepl` is implemented in `engine.ts`, `/api/translate`, and `DEEPL_API_KEY`, while `SettingsModal.tsx` currently renders selector cards for `free-engine`, `gemini`, and `openai`.

#### Client-Side Key & Preferences Storage

- API keys entered in **Translation Studio Preferences** (`SettingsModal.tsx`) are held in browser `localStorage` and sent per request to `POST /api/translate`. They are never written to server storage or logs.
- Active workspace subtitle state transfers between `/translate`, `/editor`, and `/subtitles` via browser `localStorage` under key `subtivio_current_subtitles` (`src/lib/subtitles/storage.ts`).

### 4. Object Storage (Backblaze B2)

Implemented in `src/lib/storage/b2.ts` using `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner`:

- Requires `B2_KEY_ID`, `B2_APPLICATION_KEY`, and `B2_BUCKET_NAME`.
- If `B2_REGION` is omitted, `getB2Config()` extracts it from `B2_ENDPOINT` (matching `s3.<region>.backblazeb2.com`) or defaults to `us-east-005`.
- When B2 is unconfigured or unreachable during download, `/api/subtitles/published/[id]` falls back to local serialization via `serializeSubtitles()`.

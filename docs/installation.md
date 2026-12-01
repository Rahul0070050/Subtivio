# Installation & Setup Guide

This guide covers setting up Subtivio locally in zero-configuration fallback mode, connecting optional cloud services, running verification scripts, and resolving common setup issues.

---

## Prerequisites

- **Node.js:** `18.18.0` or higher (`20+` LTS recommended). Verify with `node -v`.
- **Git:** Verify with `git --version`.
- **Package Manager:** `npm` (bundled with Node.js), `pnpm`, `yarn`, or `bun`.

---

## Option 1: Zero-Config Local Setup (Recommended for Development)

Subtivio automatically falls back to local implementations when external credentials are absent, so you can develop and test without MongoDB, Backblaze B2, Resend, or paid LLM keys.

1. Clone and install dependencies:

   ```bash
   git clone https://github.com/Rahul0070050/SubLingo.git subtivio
   cd subtivio
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000).

### Behavior in Local Fallback Mode

- **Translation:** Uses `free-engine` (public Google Translate endpoint with batching and backoff).
- **Persistence:** Community subtitles and auth sessions/passkeys write to `.published_subtitles.json` and `.auth_store.json` in the project root (both gitignored).
- **Auth Emails:** 6-digit login OTPs print to server `stdout` (`[RESEND SIMULATION]`) and are returned in `previewOtp` from `POST /api/auth/send-otp`.
- **File Downloads:** Exported and published subtitle downloads serialize directly in memory.

---

## Option 2: Cloud & External Provider Setup

Create `.env.local` from the template:

```bash
cp .env.example .env.local
```

Configure only the services you need (see [docs/configuration.md](./configuration.md) for all options):

### MongoDB (Database Persistence)

Run locally via Docker:

```bash
docker run -d -p 27017:27017 --name subtivio-mongo mongo:latest
```

Or use a [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster, then set in `.env.local`:

```env
MONGODB_URI=mongodb://localhost:27017/subtivio
MONGODB_DB_NAME=subtivio
```

### Resend (Live OTP Email Delivery)

Get an API key from [resend.com/api-keys](https://resend.com/api-keys):

```env
RESEND_API_KEY=re_your_api_key_here
RESEND_FROM_EMAIL=Subtivio <onboarding@resend.dev>
```

### Commercial AI Translation Keys

```env
GEMINI_API_KEY=AIzaSy...
OPENAI_API_KEY=sk-proj-...
DEEPL_API_KEY=...:fx
```

> [!NOTE]
> Users can also supply Gemini or OpenAI keys directly in the browser UI via the Settings modal without configuring server environment variables.

### Backblaze B2 (S3-Compatible Object Storage)

```env
B2_ENDPOINT=https://s3.us-east-005.backblazeb2.com
B2_REGION=us-east-005
B2_KEY_ID=your_application_key_id
B2_APPLICATION_KEY=your_application_key
B2_BUCKET_NAME=your_bucket_name
```

---

## Build, Test & Lint Commands

```bash
npm run dev           # Start Next.js dev server on port 3000
npm run build         # Compile production build (runs `next build --webpack`)
npm run start         # Start compiled production server
npm test              # Run Vitest unit tests once
npx tsc --noEmit      # Run strict TypeScript type check
npm run lint          # Run ESLint 9 checks
```

---

## Troubleshooting

### Port 3000 Already in Use

Start the dev server on an alternate port:

```bash
npx next dev -p 3001
```

### MongoDB Connection Timeout or Failure

If `MONGODB_URI` is set to an unreachable host, `getMongoClient()` catches the error and returns `null`, falling back to local JSON storage. To silence connection warnings during offline work, remove or comment out `MONGODB_URI` in `.env.local`.

### OTP Emails Not Arriving Locally

1. When `RESEND_API_KEY` is unset, Subtivio logs the 6-digit OTP to the terminal running `npm run dev`:
   ```text
   [RESEND SIMULATION] 📧 To: user@gmail.com | Verification OTP: 123456
   ```
2. Login enforces a trusted email domain allowlist (`COMMON_TRUSTED_EMAIL_DOMAINS` in `src/lib/auth/store.ts`, including Gmail, Outlook, Yahoo, iCloud, Proton, Zoho, and AOL). Disposable domains are rejected.

### Windows PowerShell Script Execution Policy

If PowerShell blocks `npm` or `npx` scripts:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

### Node.js Version Errors

Verify your active version is `>= 18.18.0`:

```bash
node -v
```

Switch to Node 20 LTS using [nvm](https://github.com/nvm-sh/nvm) or [nvm-windows](https://github.com/coreybutler/nvm-windows).

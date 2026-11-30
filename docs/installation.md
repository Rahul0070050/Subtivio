# Installation & Setup Guide

This guide walks you through setting up Subtivio for local development, testing, and production builds across Linux, macOS, and Windows.

---

## Prerequisites

Before starting, ensure you have the following installed:

- **Node.js:** Version `18.18.0` or higher (`20+` LTS is strongly recommended). Check with:
  ```bash
  node --version
  ```
- **Git:** Check with:
  ```bash
  git --version
  ```
- **Package Manager:** `npm` (included with Node.js), `pnpm`, `yarn`, or `bun`.

---

## Quick Setup (Zero-Config / Local Fallback Mode)

Subtivio is architected with graceful local fallbacks. You can run the entire platform **without setting up MongoDB, Backblaze B2, or any paid AI API keys**.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Rahul0070050/SubLingo.git subtivio
   cd subtivio
   ```

2. **Install project dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   Navigate to [http://localhost:3000](http://localhost:3000).

In this mode:
- Translations use the built-in free translation engine.
- Subtitle catalogs and authentication tokens are persisted locally in `.published_subtitles.json` and `.auth_store.json`.
- Authentication OTPs are printed directly to your developer terminal console.
- Subtitle downloads and storage operate through in-memory and local browser buffers.

---

## Full Cloud Setup (Production & External Services)

To test cloud persistence, cloud object storage, or commercial LLMs (Gemini, OpenAI, DeepL), configure `.env.local`:

1. **Copy the environment template:**
   ```bash
   cp .env.example .env.local
   ```

2. **Configure optional services in `.env.local`:**

   ### MongoDB (Optional Database)
   - Create a free cloud database at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas), or run locally via Docker:
     ```bash
     docker run -d -p 27017:27017 --name subtivio-mongo mongo:latest
     ```
   - Update `.env.local`:
     ```env
     MONGODB_URI=mongodb://localhost:27017/subtivio
     MONGODB_DB_NAME=subtivio
     ```

   ### Resend (Optional Live Email OTPs)
   - Obtain an API key from [Resend](https://resend.com/api-keys).
   - Set in `.env.local`:
     ```env
     RESEND_API_KEY=re_your_api_key_here
     RESEND_FROM_EMAIL=Subtivio <onboarding@resend.dev>
     ```

   ### AI Translation Engines (Optional)
   - **Google Gemini:** Free key at [Google AI Studio](https://aistudio.google.com/app/apikey).
     ```env
     GEMINI_API_KEY=AIzaSy...
     ```
   - **OpenAI:** API key at [OpenAI Platform](https://platform.openai.com/api-keys).
     ```env
     OPENAI_API_KEY=sk-proj-...
     ```
   - **DeepL:** Free or Pro key at [DeepL API](https://www.deepl.com/pro-api).
     ```env
     DEEPL_API_KEY=...:fx
     ```

   ### Backblaze B2 (Optional S3-Compatible Cloud Storage)
   - Create a bucket at [Backblaze B2](https://www.backblaze.com/b2/cloud-storage.html).
   - Set credentials in `.env.local`:
     ```env
     B2_ENDPOINT=https://s3.us-east-005.backblazeb2.com
     B2_REGION=us-east-005
     B2_KEY_ID=your_application_key_id
     B2_APPLICATION_KEY=your_application_key
     B2_BUCKET_NAME=your_bucket_name
     ```

---

## Build and Production Scripts

```bash
# Build the Next.js application for production
npm run build

# Start the compiled production server
npm run start

# Run ESLint to check code quality
npm run lint

# Run the Vitest unit test suite
npm test
```

---

## Troubleshooting & FAQ

### 1. Port 3000 is already in use
If another service is running on port 3000, specify a different port:
```bash
npx next dev -p 3001
```

### 2. "MongoDB connection error" or timeout
If `MONGODB_URI` is specified but MongoDB is unreachable:
- Ensure your MongoDB Docker container or Atlas IP whitelist allows connections.
- If you do not need MongoDB for your current task, simply comment out `MONGODB_URI` in `.env.local`. Subtivio will instantly switch to its automatic file-based store.

### 3. "No Resend API key found"
This is an informational warning in development. When `RESEND_API_KEY` is empty, Subtivio simulates email delivery and logs the 6-digit OTP code directly to the terminal stdout:
```text
[RESEND SIMULATION] 📧 To: user@example.com | Verification OTP: 123456
```
Copy the 6-digit OTP from the terminal and paste it into the UI login modal.

### 4. Windows PowerShell execution policy
If `npm` or `npx` commands are blocked by Windows PowerShell script restrictions:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

### 5. Node.js version incompatibility
If you see unexpected syntax errors during build, ensure your active Node version is at least 18.18:
```bash
node -v
```
Use [nvm](https://github.com/nvm-sh/nvm) (macOS/Linux) or [nvm-windows](https://github.com/coreybutler/nvm-windows) to switch to Node 20 LTS:
```bash
nvm use 20
```

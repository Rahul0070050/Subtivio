# Configuration Reference

This document provides a comprehensive reference for all configuration options and environment variables supported by Subtivio.

---

## Overview

Subtivio reads configuration from environment variables defined in `.env.local` (local development) or set by your hosting environment (production).

> [!NOTE]
> **All environment variables are optional for local development.** If variables are omitted, Subtivio automatically switches to its local fallback implementations (e.g. built-in free translation engine, local file storage, and terminal OTP simulation).

To get started, create a copy of the template:
```bash
cp .env.example .env.local
```

---

## Environment Variables Summary

| Variable | Type | Required | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `RESEND_API_KEY` | `string` | Optional | _None_ | Resend API key for sending live email OTPs. |
| `RESEND_FROM_EMAIL` | `string` | Optional | `Subtivio <onboarding@resend.dev>` | Verified sender address or test domain for outgoing emails. |
| `MONGODB_URI` | `string` | Optional | _None_ | MongoDB connection string (Atlas or local). Falls back to `.published_subtitles.json`. |
| `MONGODB_DB_NAME` | `string` | Optional | `subtivio` | MongoDB database name. |
| `GEMINI_API_KEY` | `string` | Optional | _None_ | Google Gemini API key for Gemini 1.5/2.0 Flash models. |
| `OPENAI_API_KEY` | `string` | Optional | _None_ | OpenAI API key for GPT-4o / GPT-4o-mini translation. |
| `DEEPL_API_KEY` | `string` | Optional | _None_ | DeepL Free (`:fx`) or DeepL Pro API key. |
| `B2_ENDPOINT` | `string` | Optional | `https://s3.us-east-005.backblazeb2.com` | Backblaze B2 S3-compatible API endpoint. |
| `B2_REGION` | `string` | Optional | `us-east-005` | Backblaze B2 bucket region. |
| `B2_KEY_ID` | `string` | Optional | _None_ | Backblaze B2 Application Key ID. |
| `B2_APPLICATION_KEY` | `string` | Optional | _None_ | Backblaze B2 Application Key (Secret). |
| `B2_BUCKET_NAME` | `string` | Optional | _None_ | Backblaze B2 bucket for subtitle storage. |
| `NEXT_PUBLIC_APP_URL` | `string` | Optional | `http://localhost:3000` | Base public URL used for absolute metadata and callbacks. |

---

## Detailed Variable Specifications

### 1. Authentication & Email (Resend)

Subtivio supports passwordless magic OTP authentication and master passkeys.

- **`RESEND_API_KEY`**
  - **Purpose:** Connects to [Resend](https://resend.com) to deliver one-time passcodes (OTPs) to users during login.
  - **Default / Fallback:** If left empty, Subtivio runs in **simulation mode**. The 6-digit OTP is output directly to the terminal stdout for easy local testing.
  - **Where to obtain:** [resend.com/api-keys](https://resend.com/api-keys)

- **`RESEND_FROM_EMAIL`**
  - **Purpose:** Specifies the `From` header on authentication emails.
  - **Development:** Use `"Subtivio <onboarding@resend.dev>"` (delivers only to the email registered with your Resend account).
  - **Production:** Requires DNS domain verification in Resend (e.g. `"Subtivio <auth@yourdomain.com>"`).

---

### 2. Database Persistence (MongoDB)

- **`MONGODB_URI`**
  - **Purpose:** Connection string for persistent subtitle catalogs, user sessions, and passkeys.
  - **Atlas format:** `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/subtivio?retryWrites=true&w=majority`
  - **Local Docker format:** `mongodb://localhost:27017/subtivio`
  - **Fallback:** If omitted, Subtivio automatically persists data to local files (`.published_subtitles.json` and `.auth_store.json`), which are ignored by Git.

- **`MONGODB_DB_NAME`**
  - **Purpose:** Name of the target MongoDB database. Defaults to `subtivio`.

---

### 3. AI Translation Providers

Subtivio includes a multi-engine translation layer. Server-side keys can be provided here, or users can bring their own keys via the UI **Settings Modal**.

- **`GEMINI_API_KEY`**
  - **Purpose:** Enables Google Gemini 1.5 Flash and Gemini 2.0 Flash models for context-aware dialogue translation.
  - **Where to obtain:** [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)

- **`OPENAI_API_KEY`**
  - **Purpose:** Enables OpenAI GPT-4o and GPT-4o-mini translation models.
  - **Where to obtain:** [platform.openai.com/api-keys](https://platform.openai.com/api-keys)

- **`DEEPL_API_KEY`**
  - **Purpose:** Enables DeepL translation. Supports both free keys (ending in `:fx`) and commercial DeepL Pro keys.
  - **Where to obtain:** [deepl.com/pro-api](https://www.deepl.com/pro-api)

> [!TIP]
> **Client-Side Key Privacy:** Keys entered by users in the Studio Settings modal are saved exclusively in the user's browser `localStorage` and sent per-request to the server translation route. They are never saved into databases or log files.

---

### 4. Cloud Object Storage (Backblaze B2)

Used for uploading published subtitle files to scalable cloud storage via the S3-compatible API.

- **`B2_ENDPOINT`**: S3-compatible endpoint (e.g. `https://s3.us-east-005.backblazeb2.com`).
- **`B2_REGION`**: Region code matching your bucket location (e.g. `us-east-005`).
- **`B2_KEY_ID`**: Backblaze Application Key ID.
- **`B2_APPLICATION_KEY`**: Backblaze Application Secret Key.
- **`B2_BUCKET_NAME`**: Name of the target storage bucket.

**Fallback:** If B2 credentials are not set, Subtivio generates subtitle files directly from memory and serves them as download attachments without requiring cloud object storage.

---

### 5. Application Configuration

- **`NEXT_PUBLIC_APP_URL`**
  - **Purpose:** Canonical URL used for OpenGraph cards, schema metadata, and absolute API callbacks.
  - **Default:** `http://localhost:3000` (development) or your deployed production domain (e.g. `https://subtivio.com`).

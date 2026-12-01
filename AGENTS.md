<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Subtivio Agent Guide

Subtivio is a Next.js 16 (App Router, React 19, strict TypeScript) studio for translating, editing, and synchronizing `.srt` and `.vtt` subtitle tracks.

## Verification Gates

Run these after modifying code (`package.json` defines scripts):

```bash
npm test              # Vitest unit tests (node environment, @/* -> src/*)
npx tsc --noEmit      # Strict TypeScript check
npm run lint          # ESLint 9 flat config (check files you touch; repo has pre-existing lint errors)
npm run build         # Production build (uses `next build --webpack`)
```

## Non-Obvious Invariants

- **Timestamp isolation:** Translation routes dispatch only cue `id` and `originalText`. Keep `startTime`, `endTime`, `startSeconds`, `endSeconds`, and WebVTT `settings` immutable during translation (`src/lib/translation/engine.ts`).
- **OWASP CWE-209 error masking:** Route responses in `/api/translate` sanitize upstream URLs, status codes, keys, and stack traces via `TranslationError` and `sanitizeTranslationError` (`src/lib/translation/errors.ts`).
- **Next.js 16 async route params:** Dynamic route handlers (e.g. `src/app/api/subtitles/published/[id]/route.ts`) receive `params` as `Promise<{ ... }>` and must `await params`.
- **Dual-mode local fallbacks:** Server modules fall back cleanly when cloud env vars are omitted: MongoDB falls back to `.published_subtitles.json` and `.auth_store.json`; Resend logs OTPs to `stdout`; Backblaze B2 falls back to local serialization. Never commit `.env.local`, `.auth_store.json`, or `.published_subtitles.json`.
- **Auth domain allowlist:** `src/lib/auth/store.ts` restricts OTP login to `COMMON_TRUSTED_EMAIL_DOMAINS` (Gmail, Outlook, Yahoo, iCloud, Proton, Zoho, AOL).
- **Client-side API key boundary:** User-entered AI keys in `SettingsModal.tsx` live in browser `localStorage` and are passed per request, never persisted server-side.

## Context Pointers

Read the matching reference before working in its area:

- **Subtitle pipeline, CPS thresholds, dual-mode storage, or API map:** [`docs/architecture.md`](docs/architecture.md)
- **Environment variables, AI providers, or model defaults:** [`docs/configuration.md`](docs/configuration.md)
- **Local setup, Docker MongoDB, or Windows/Node troubleshooting:** [`docs/installation.md`](docs/installation.md)
- **React components, modals, video player, or Tailwind conventions:** [`src/components/README.md`](src/components/README.md)
- **Parsers, serializers, translation engines, auth, or storage adapters:** [`src/lib/README.md`](src/lib/README.md)
- **Branching, commit format, or PR checklist:** [`CONTRIBUTING.md`](CONTRIBUTING.md)

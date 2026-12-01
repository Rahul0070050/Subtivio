# Security Policy

## Supported Versions

Security patches target the latest `master` branch.

| Version | Status |
| :--- | :--- |
| `master` (latest) | Supported |
| `< 0.1.0` | Unsupported |

---

## Reporting a Vulnerability

**Do not report security vulnerabilities in public GitHub issues.**

Report vulnerabilities privately using one of these channels:

1. **GitHub Security Advisory:** Open a private report under the repository's [Security Advisories](https://github.com/Rahul0070050/SubLingo/security/advisories) tab.
2. **Direct Maintainer Contact:** Contact [@Rahul0070050](https://github.com/Rahul0070050) on GitHub.

### Include in Your Report

- Description of the vulnerability and potential impact.
- Reproduction steps, sample `.srt`/`.vtt` payload, or minimal request example.
- Affected environment (OS, browser, Node.js version, or deployment configuration).
- Suggested remediation, if known.

---

## Response Process

1. **Acknowledgment:** Receipt acknowledged within **48 hours**.
2. **Triage:** Maintainers reproduce and assess severity.
3. **Fix & Release:** Patch developed privately, tested, and merged.
4. **Disclosure:** Advisory published after remediation (with credit if desired).

---

## Security Controls in Subtivio

- **Error Masking (OWASP CWE-209):** `src/lib/translation/errors.ts` sanitizes upstream URLs, API keys, raw HTTP status details, and stack traces before returning API error responses.
- **Client-Side Key Boundary:** AI provider keys configured in `SettingsModal.tsx` stay in browser `localStorage` and are sent per request without server persistence.
- **Schema Validation:** API route handlers validate request bodies with `zod` (`safeParse`) and cap subtitle parse payloads at 10 MB.
- **Auth Domain Guard:** `src/lib/auth/store.ts` restricts OTP authentication to `COMMON_TRUSTED_EMAIL_DOMAINS` and enforces a 20-second cooldown and 10-minute OTP expiry.
- **Secret Exclusion:** `.gitignore` excludes `.env*` (except `.env.example`), `.auth_store.json`, and `.published_subtitles.json`.

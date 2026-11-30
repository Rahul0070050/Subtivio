# Security Policy

The Subtivio team takes the security of our application and user data seriously. This document outlines how to report security vulnerabilities responsibly and our commitment to maintaining a secure platform.

---

## Supported Versions

Security updates and patches are actively applied to the latest `master` branch.

| Version | Supported |
| :--- | :--- |
| `master` (latest release) | :white_check_mark: |
| `< 0.1.0` | :x: |

---

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

If you believe you have discovered a security vulnerability in Subtivio, please report it privately:

1. **GitHub Security Advisory:** Navigate to the [Security tab](https://github.com/Rahul0070050/SubLingo/security/advisories) of the repository and click **Report a vulnerability**.
2. **Direct Contact:** Alternatively, reach out directly to the maintainer via GitHub: [@Rahul0070050](https://github.com/Rahul0070050).

### What to Include in Your Report

To help us triage and resolve the issue quickly, please provide:
- A clear description of the vulnerability and its potential impact.
- Step-by-step instructions to reproduce the issue (proof-of-concept script, sample subtitle file, or HTTP request payload).
- Any affected browsers, operating systems, or environments.
- Suggested mitigations or patches, if known.

---

## Our Response Process

1. **Acknowledgment:** We will acknowledge receipt of your vulnerability report within **48 hours**.
2. **Assessment:** Maintainers will verify the vulnerability and evaluate its severity.
3. **Patch & Release:** We will develop a fix in a private branch, coordinate testing, and release a security patch.
4. **Public Disclosure:** Once a fix is deployed, credit will be given to the reporter (unless anonymity is requested), and a security advisory will be published.

---

## Security Practices in Subtivio

- **Error Masking (OWASP CWE-209):** Translation and storage error responses sanitize sensitive internal URLs, endpoint tokens, and stack traces before returning responses to clients.
- **Client-Side Key Privacy:** AI provider keys configured in the browser UI are stored exclusively in `localStorage` and never persisted to the server database.
- **Input Validation:** All API endpoints validate incoming requests using strict [Zod](https://zod.dev/) schemas to prevent injection attacks and malformed payloads.
- **Environment Isolation:** Secrets defined in `.env.local` are strictly excluded from version control via `.gitignore`.

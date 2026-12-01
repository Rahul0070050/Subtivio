# Contributing to Subtivio

Thank you for contributing to Subtivio. This guide covers development setup, branch and commit conventions, coding standards, and verification steps.

---

## Code of Conduct

Participation in this repository is governed by [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).

---

## Ways to Contribute

- **Bug Fixes:** Edge cases in SRT/WebVTT parsing, timestamp arithmetic, video overlay sync, or API error handling.
- **Features:** Additional subtitle formats (e.g. ASS/SSA, TTML), translation providers, or timeline editor tools.
- **Tests:** Unit tests in `src/**/__tests__/` for parsers, serializers, translation batching, auth, or storage adapters.
- **Documentation:** Clarifications, troubleshooting entries, and architecture updates in `docs/`.
- **UI & Accessibility:** Keyboard navigation, focus states, and responsive layout improvements in `src/components/`.

---

## Development Setup

### Prerequisites

- **Node.js:** `18.18.0+` (`20+` LTS recommended)
- **Git:** Any recent version
- **Package Manager:** `npm` (or `pnpm`, `yarn`, `bun`)

### Steps

1. Fork [github.com/Rahul0070050/SubLingo](https://github.com/Rahul0070050/SubLingo) and clone your fork:

   ```bash
   git clone https://github.com/<your-username>/SubLingo.git subtivio
   cd subtivio
   git remote add upstream https://github.com/Rahul0070050/SubLingo.git
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Optional environment file (not required for local fallback mode):

   ```bash
   cp .env.example .env.local
   ```

   For cloud setup (MongoDB, Resend, Backblaze B2, LLM keys) and troubleshooting, see [docs/installation.md](./docs/installation.md) and [docs/configuration.md](./docs/configuration.md).

4. Run the development server:

   ```bash
   npm run dev
   ```

---

## Git Workflow

### 1. Sync and Branch

Sync `master` with `upstream/master` and create a focused branch:

```bash
git checkout master
git fetch upstream
git merge upstream/master
git checkout -b feat/short-description
```

Use one of these branch prefixes:

| Prefix | Use For |
| :--- | :--- |
| `feat/<slug>` | New features or capabilities |
| `fix/<slug>` | Bug fixes |
| `docs/<slug>` | Documentation updates |
| `refactor/<slug>` | Non-functional code restructuring |
| `test/<slug>` | Test additions or fixes |
| `chore/<slug>` | Tooling, dependencies, or build changes |

### 2. Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>(<scope>): <imperative summary>
```

Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`.

Examples:
- `feat(translation): expose DeepL provider card in SettingsModal`
- `fix(parser): handle two-digit millisecond values in SRT timestamps`
- `test(subtitles): cover zero-duration cue CPS calculation`

### 3. Open a Pull Request

1. Push your branch to your fork: `git push -u origin <branch-name>`
2. Open a Pull Request against `master` using [`.github/PULL_REQUEST_TEMPLATE.md`](./.github/PULL_REQUEST_TEMPLATE.md).
3. Link related issues and summarize how you tested the change.

---

## Coding Conventions & Verification

### Project Standards

- **Strict TypeScript:** `tsconfig.json` enforces `"strict": true` and uses the `@/*` path alias mapped to `./src/*`.
- **API Validation:** Validate request payloads at route boundaries using `zod` (`safeParse`) and return structured JSON error responses.
- **Error Masking:** Never leak upstream URLs, API keys, or raw stack traces in API responses; use `TranslationError` and `sanitizeTranslationError` in `src/lib/translation/errors.ts`.
- **Next.js 16 Route Handlers:** Dynamic route handlers receive `params` as a `Promise` and must `await params`.
- **Scope Discipline:** Keep changes focused on the task. Avoid committing `.env.local`, `.auth_store.json`, or `.published_subtitles.json`.

### Verification Commands

Run these checks before submitting a PR:

```bash
npm test              # Run all Vitest unit tests once
npx vitest            # Run Vitest in watch mode during development
npx tsc --noEmit      # Verify strict TypeScript compilation
npm run lint          # Run ESLint 9 (verify zero new errors/warnings in modified files)
npm run build         # Verify production Next.js webpack build
```

---

## Pull Request Checklist

- [ ] Branch is rebased or merged cleanly against `upstream/master`.
- [ ] `npm test` and `npx tsc --noEmit` pass cleanly.
- [ ] `npm run lint` introduces no new errors or warnings in changed files.
- [ ] Unit tests in `src/**/__tests__/` cover new logic or bug fixes.
- [ ] Documentation in `README.md` or `docs/` is updated if behavior, routes, or env vars changed.
- [ ] Commits follow Conventional Commits.

---

## Reporting Bugs & Requesting Features

- **Bugs:** Search [existing issues](https://github.com/Rahul0070050/SubLingo/issues), then open a report with [`.github/ISSUE_TEMPLATE/bug_report.md`](./.github/ISSUE_TEMPLATE/bug_report.md).
- **Features:** Propose enhancements with [`.github/ISSUE_TEMPLATE/feature_request.md`](./.github/ISSUE_TEMPLATE/feature_request.md).
- **Questions:** Open a GitHub issue labeled `question`, or consult [docs/architecture.md](./docs/architecture.md).

# Contributing to Subtivio

First off, thank you for considering contributing to Subtivio! 🎉 It's people like you that make Subtivio an exceptional tool for creators, editors, translators, and developers around the world.

This guide provides everything you need to know to get set up, understand our development practices, and submit your contributions smoothly.

---

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Ways to Contribute](#ways-to-contribute)
- [Setting Up Your Local Development Environment](#setting-up-your-local-development-environment)
- [Contribution Workflow](#contribution-workflow)
  - [1. Fork and Clone](#1-fork-and-clone)
  - [2. Create a Feature Branch](#2-create-a-feature-branch)
  - [3. Make Your Changes](#3-make-your-changes)
  - [4. Commit Guidelines & Conventional Commits](#4-commit-guidelines--conventional-commits)
  - [5. Submit a Pull Request](#5-submit-a-pull-request)
- [Code Style & Verification](#code-style--verification)
  - [Running Unit Tests](#running-unit-tests)
  - [Linting and Type Checking](#linting-and-type-checking)
- [Pull Request Checklist](#pull-request-checklist)
- [Reporting Bugs & Requesting Features](#reporting-bugs--requesting-features)
- [Questions and Support](#questions-and-support)

---

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](./CODE_OF_CONDUCT.md). Please read it to ensure a welcoming and inclusive environment for everyone.

---

## Ways to Contribute

We welcome many forms of contributions:

1. **🐛 Bug Fixes:** Identify edge cases in subtitle parsing, timestamp serialization, player rendering, or API error handling.
2. **✨ New Features:** Add support for new subtitle formats (e.g. ASS/SSA, TTML), additional LLM translation providers (e.g. Anthropic Claude, Mistral, local Ollama), or enhanced timeline editing tools.
3. **📝 Documentation:** Improve setup instructions, API specs, architectural diagrams, or inline code documentation.
4. **🧪 Test Coverage:** Add edge-case unit tests for timestamp math, reading speed (CPS) algorithms, or format conversion.
5. **🎨 UI & Accessibility:** Enhance dark/light contrast, keyboard navigation, or responsive layouts for mobile and tablet editing.

---

## Setting Up Your Local Development Environment

### Prerequisites

- **Node.js:** `18.18.0` or higher (`20+` LTS recommended). Verify with `node -v`.
- **Git:** Verify with `git --version`.
- **Package Manager:** `npm` (bundled with Node.js) or `pnpm` / `yarn` / `bun`.

### Step-by-Step Setup

1. **Fork the repository** on GitHub by clicking the **Fork** button at [github.com/Rahul0070050/SubLingo](https://github.com/Rahul0070050/SubLingo).
2. **Clone your fork locally:**
   ```bash
   git clone https://github.com/<your-username>/SubLingo.git subtivio
   cd subtivio
   ```
3. **Set the upstream remote** to keep your fork updated with the main project:
   ```bash
   git remote add upstream https://github.com/Rahul0070050/SubLingo.git
   ```
4. **Install dependencies:**
   ```bash
   npm install
   ```
5. **Configure environment variables (optional):**
   ```bash
   cp .env.example .env.local
   ```
   > [!NOTE]
   > Subtivio is designed with zero-configuration fallbacks. You can run the app immediately without MongoDB, cloud storage, or AI API keys. The application automatically uses a free Google Translate endpoint, in-memory/file fallback storage, and email simulation.
6. **Start the local development server:**
   ```bash
   npm run dev
   ```
7. **Open your browser** at [http://localhost:3000](http://localhost:3000).

---

## Contribution Workflow

### 1. Fork and Clone

Always keep your `master` branch clean and synced with upstream:

```bash
git checkout master
git fetch upstream
git merge upstream/master
```

### 2. Create a Feature Branch

Use a descriptive branch name reflecting your task:

```bash
# For a new feature
git checkout -b feat/add-anthropic-provider

# For a bug fix
git checkout -b fix/vtt-tag-parsing-regression

# For documentation updates
git checkout -b docs/update-architecture-diagram
```

**Branch naming conventions:**
- `feat/<short-description>`: New functionality
- `fix/<short-description>`: Bug fixes
- `docs/<short-description>`: Documentation additions or fixes
- `refactor/<short-description>`: Code restructuring without functional changes
- `test/<short-description>`: Adding or modifying tests
- `chore/<short-description>`: Maintenance, dependency updates, build tooling

### 3. Make Your Changes

- Keep your changes focused. Do not mix unrelated refactoring with a specific bug fix or feature.
- Follow existing patterns in the codebase (e.g. strict TypeScript types, Zod validation schemas for API routes).
- Add or update unit tests in `src/**/__tests__/` whenever modifying business logic.

### 4. Commit Guidelines & Conventional Commits

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```text
<type>(<scope>): <subject>

[optional body]

[optional footer(s)]
```

#### Commit Types
- `feat`: A new feature or capability
- `fix`: A bug fix
- `docs`: Documentation changes only
- `style`: Formatting, whitespace changes (no code behavior change)
- `refactor`: Code changes that neither fix a bug nor add a feature
- `test`: Adding missing tests or correcting existing tests
- `chore`: Tooling, build system, or dependencies updates

#### Examples
- `feat(translation): add DeepL glossaries support`
- `fix(parser): preserve milliseconds on short WebVTT timestamps`
- `docs(readme): add troubleshooting section for local MongoDB`
- `test(subtitles): add unit test for zero-duration cue splitting`

### 5. Submit a Pull Request

1. Push your branch to your GitHub fork:
   ```bash
   git push -u origin feat/my-new-feature
   ```
2. Navigate to your fork on GitHub and click **Compare & pull request**.
3. Fill out the provided [Pull Request Template](./.github/PULL_REQUEST_TEMPLATE.md) completely, including context, testing evidence, and any linked issues.
4. Ensure all CI checks pass. Maintainers will review your PR and provide feedback.

---

## Code Style & Verification

### Running Unit Tests

Subtivio uses [Vitest](https://vitest.dev/) for fast, isolated unit testing of parsers, serializers, timestamp math, and engine fallbacks.

```bash
# Run tests once
npm test

# Run tests in interactive watch mode
npx vitest
```

Always ensure all tests pass before opening a PR:

```bash
npm test
```

### Linting and Type Checking

We use TypeScript in strict mode and ESLint with Next.js flat configuration:

```bash
# Run ESLint
npm run lint

# Check TypeScript types without emitting files
npx tsc --noEmit
```

> [!TIP]
> If ESLint reports unused variables or formatting issues, fix them before opening your PR. Keep imports clean and avoid using `any` wherever possible.

---

## Pull Request Checklist

Before marking your PR as ready for review, check the following:

- [ ] My branch is rebased on top of the latest `upstream/master`.
- [ ] Code follows existing project style and patterns.
- [ ] TypeScript types check cleanly (`npx tsc --noEmit`).
- [ ] All unit tests pass (`npm test`).
- [ ] If I added new functionality or fixed a bug, I included corresponding unit tests.
- [ ] If I changed APIs or configuration options, I updated the relevant documentation in `docs/`.
- [ ] Commit messages follow the Conventional Commits format.

---

## Reporting Bugs & Requesting Features

- **Bug Reports:** Search [existing issues](https://github.com/Rahul0070050/SubLingo/issues) to avoid duplicates. If novel, submit a report using the [Bug Report Template](./.github/ISSUE_TEMPLATE/bug_report.md). Include sample subtitle cues, your browser/OS, and reproduction steps.
- **Feature Requests:** Open an issue using the [Feature Request Template](./.github/ISSUE_TEMPLATE/feature_request.md). Explain why the feature is valuable and provide examples of expected behavior.

---

## Questions and Support

Have questions or need guidance on how to implement something?
- Check the [Architecture Guide](./docs/architecture.md) for an overview of the design.
- Open a GitHub Discussion or submit an issue labeled `question`.
- Contact the project maintainer via [GitHub Issues](https://github.com/Rahul0070050/SubLingo/issues).

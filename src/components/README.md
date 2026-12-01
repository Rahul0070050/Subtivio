# UI Components (`src/components`)

Client-side React 19 components for Subtivio Studio, organized into layout navigation, workflow modals, studio workspaces, and design-system primitives.

---

## Directory Layout

```text
src/components/
├── layout/
│   └── Header.tsx                 # Global navigation, auth status, and quick links
├── modals/
│   ├── ExportModal.tsx            # Export format (SRT/VTT), mode, and millisecond offset
│   ├── PublishModal.tsx           # Publish subtitle release to community catalog
│   └── SettingsModal.tsx          # Provider selection, client-side API keys, glossary, tone
├── studio/
│   ├── CueStyleToolbar.tsx        # Inline HTML tags (b/i/u, color) & WebVTT positioning
│   ├── QuickTimeShift.tsx         # Global millisecond time-shift controls
│   ├── SubtitleEditor.tsx         # Cue list editor with search, status filters, CPS badges
│   ├── SubtitleUploader.tsx       # Drag-and-drop .srt/.vtt uploader and sample presets
│   ├── SynchronizedPreview.tsx    # Client-side video player + synthesized cue timeline
│   └── TransliteratedTextarea.tsx # Phonetic transliteration input with candidate bar
└── ui/
    ├── Badge.tsx                  # Status and CPS pill badges
    ├── Button.tsx                 # Button variants
    ├── Card.tsx                   # Surface containers
    ├── ConfirmDialog.tsx          # Imperative/async `confirmModal()` confirmation dialog
    ├── Input.tsx                  # Styled text input
    ├── Modal.tsx                  # Base accessible modal shell
    ├── Toast.tsx                  # Toast notification helpers
    └── __tests__/confirmDialog.test.ts
```

---

## Component Contracts & Behaviors

- **`SynchronizedPreview.tsx`:** Plays local `.mp4` or `.webm` files via browser object URLs without uploading media to the server. Synthesizes a scrubbable playback timeline from cue timestamps when no video file is loaded.
- **`SubtitleEditor.tsx`:** Displays cues alongside `calculateCPS()` badges (`<= 17` normal, `17.1–22` warning, `> 22` destructive `Fast`), status filters (`all`, `completed`, `pending`, `error`), and case-insensitive text/timestamp search.
- **`CueStyleToolbar.tsx`:** Toggles `<b>`, `<i>`, `<u>`, color tags, and WebVTT cue `settings` (`line:0% align:center`, `line:50% align:center`, `align:left`, `align:center`, `align:right`).
- **`TransliteratedTextarea.tsx`:** Connects to `fetchTransliterationCandidates()` (`/api/transliterate`) for phonetic input in Indic and non-Latin languages.
- **`SettingsModal.tsx`:** Manages `TranslationSettings` (`free-engine`, `gemini`, `openai`, glossaries, tone, and batch size) in browser `localStorage`.

---

## Conventions

- **Client Boundaries:** Interactive components declare `"use client"` at the top of the file.
- **Class Composition:** Merge conditional Tailwind classes with `cn()` from `@/lib/utils` (`clsx` + `tailwind-merge`).
- **Icons & Styling:** Use `lucide-react` icons and Tailwind utility tokens consistent with the dark studio theme (`slate-*`, `indigo-*`, translucent `white/*` borders).
- **Confirmations:** Use `confirmModal()` from `@/components/ui/ConfirmDialog` rather than native `window.confirm()`.

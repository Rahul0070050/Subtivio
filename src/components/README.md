# UI Components (`src/components`)

This directory contains the React component hierarchy for Subtivio Studio, structured into reusable UI primitives, workspace studio tools, interactive modals, and layout containers.

---

## Directory Structure

```text
src/components/
├── layout/                  # Page headers and navigation structures
│   └── Header.tsx           # Global header with navigation, auth triggers & settings
├── modals/                  # Contextual workflow dialogs
│   ├── ExportModal.tsx      # Subtitle export options (SRT/VTT, stacked/inline, offset)
│   ├── PublishModal.tsx     # Publishing to community catalog with cloud/local persistence
│   └── SettingsModal.tsx    # Client-side API key configuration and preferences
├── studio/                  # Core subtitle studio workspaces and controls
│   ├── CueStyleToolbar.tsx  # Formatting controls (bold, italic, underline, alignment)
│   ├── QuickTimeShift.tsx   # Millisecond time adjustment controls
│   ├── SubtitleEditor.tsx   # Granular cue editing table with split and merge controls
│   ├── SubtitleUploader.tsx # Drag-and-drop subtitle and sample file loaders
│   ├── SynchronizedPreview.tsx # In-browser video player with real-time subtitle sync
│   └── TransliteratedTextarea.tsx # Phonetic Indic script typing input
└── ui/                      # Reusable design system primitives
    ├── Badge.tsx            # Status pills and CPS speed indicators
    ├── Button.tsx           # Standard button component with variant styles
    ├── Card.tsx             # Surface containers
    ├── ConfirmDialog.tsx    # Accessible confirmation modal
    ├── Input.tsx            # Text input primitives
    ├── Modal.tsx            # Base modal wrapper
    └── Toast.tsx            # Notification banner and toast system
```

---

## Key Studio Workspaces

### 1. `SynchronizedPreview.tsx`
- Decodes user-supplied video files (`.mp4`, `.webm`) entirely inside the browser without uploading them to any server.
- Automatically generates a simulated scrubbing timeline if no video file is provided.
- Computes real-time cue display matching millisecond playback timestamps.

### 2. `SubtitleEditor.tsx`
- Renders an interactive cue list with start/end timecode fields, character counts, and CPS badges.
- Features one-click **Split Cue** and **Merge Cues** operations.
- Offers global search and replace across original and translated text fields.

### 3. `TransliteratedTextarea.tsx`
- Integrates phonetic transliteration for Indic languages (e.g. Malayalam, Hindi, Tamil).
- Converts Romanized English keystrokes into native script candidates in real time.

---

## Styling & Design Guidelines

- Components are built using **Tailwind CSS 3.4** and **Lucide React** icons.
- Avoid hardcoded color hex values; use theme tokens (`bg-slate-900`, `text-slate-100`, `border-slate-800`, etc.) to preserve consistent dark aesthetic.
- Interactive controls must include proper `aria` attributes and keyboard focus states.

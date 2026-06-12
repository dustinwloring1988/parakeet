<p align="center">
  <img src="public/cover.png" alt="Parakeet Flow" width="200" />
</p>

<h1 align="center">Parakeet Flow</h1>

<p align="center">
  A private, local-first voice dictation app powered by your own <strong>Parakeet TDT</strong> server.
</p>

<p align="center">
  <a href="https://github.com/yourusername/parakeet/actions"><img src="https://img.shields.io/github/actions/workflow/status/yourusername/parakeet/ci.yml?branch=main&label=CI" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/@tanstack/react-start"><img src="https://img.shields.io/npm/v/@tanstack/react-start?label=TanStack%20Start" alt="TanStack Start version" /></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript" alt="TypeScript" /></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?logo=tailwindcss" alt="Tailwind CSS" /></a>
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-green" alt="MIT License" /></a>
</p>

<p align="center">
  Hold <kbd>Space</kbd> to talk, get instant transcripts copied to your clipboard — no cloud, no tracking.
</p>

## Features

- **Push-to-talk** — Hold `Space` anywhere (except inputs) to record
- **Auto-copy** — Transcripts land on your clipboard instantly
- **History** — Past transcriptions saved locally, one-click re-copy
- **Configurable** — Point at any Parakeet TDT endpoint, pick model, optional API key
- **Fully local** — Audio never leaves your machine except to your own server

## Quick Start

### Prerequisites

- A running **Parakeet TDT server** (default: `http://localhost:5092`)
- Node.js 18+ / Bun

### Install & Run

```bash
# Install dependencies
bun install  # or pnpm install / npm install

# Start dev server
bun run dev  # or pnpm dev / npm run dev
```

Open `http://localhost:3000` (or the port shown in terminal).

### Configure

1. Click the **Settings** (gear) icon in the top right
2. Enter your Parakeet server URL (e.g., `http://localhost:5092`)
3. Select a model (`parakeet-tdt-0.6b-v2`, etc.)
4. Add API key if your server requires one
5. Click **Save**

## Usage

| Action | Shortcut |
|--------|----------|
| Start/Stop recording | Hold `Space` |
| Or click the mic button | — |
| Copy latest transcript | Click copy icon in transcript area |
| Re-copy from history | Click copy icon on any history item |
| Clear history | "Clear" button in History section |

## Tech Stack

- **Framework**: TanStack Start (React + SSR)
- **Router**: TanStack Router (type-safe file-based routing)
- **UI**: Radix UI + Tailwind CSS 4
- **State**: React hooks + localStorage
- **Audio**: MediaRecorder API (WebM/Opus)
- **Notifications**: Sonner

## Project Structure

```
src/
├── components/
│   ├── Dictation.tsx       # Main dictation UI & logic
│   └── ui/                 # Radix-based UI primitives
├── hooks/
│   └── use-recorder.ts     # MediaRecorder wrapper
├── lib/
│   └── transcribe.ts       # API calls, history, settings
├── routes/
│   └── index.tsx           # Home page (mounts Dictation)
└── ...
```

## API Contract (Parakeet TDT)

The app POSTs `audio/webm` to `/v1/audio/transcriptions` with form-data:

- `file` — audio blob
- `model` — selected model name
- `response_format` — `text`

Expects plain text response. Set `Authorization: Bearer <key>` if `apiKey` configured.

## Scripts

| Command | Description |
|---------|-------------|
| `dev` | Start Vite dev server |
| `build` | Production build |
| `build:dev` | Development build |
| `preview` | Preview production build |
| `lint` | ESLint |
| `format` | Prettier write |

## License

MIT
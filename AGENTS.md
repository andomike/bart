# AGENTS.md

## Cursor Cloud specific instructions

### Product

Bart is a Vite + React + TypeScript cold-call prep web app (`npm run dev` on port 5173) plus an optional Chrome extension in `extension/`.

### Commands

- Install: `npm install`
- Dev server: `npm run dev` (binds `0.0.0.0:5173`)
- Lint: `npm run lint` (oxlint)
- Tests: `npm test` (vitest)
- Build: `npm run build`

### Non-obvious notes

- **No backend.** All state is browser `localStorage`. Optional OpenAI key is stored locally in the browser (Settings), not in repo secrets.
- **Grounding is mandatory.** Core logic lives in `src/lib/grounding.ts`, `briefing.ts`, `coldCall.ts`. Answers without source support must refuse — do not add features that invent hypos or case law.
- **CourtListener** (`src/lib/courtListener.ts`) is used for real public opinions. In the browser, requests go through the Vite dev proxy at `/api/courtlistener` → `www.courtlistener.com` (CourtListener does not send CORS headers). Search works unauthenticated. Full opinion JSON requires a free CourtListener API token in Settings; without it, Import uses real search snippets returned by the API.
- **PDF extraction** uses `pdfjs-dist` with a Vite-bundled worker; if PDF upload fails in a new environment, check worker URL resolution in `src/lib/pdf.ts`.
- **Sample reading** (`src/lib/sampleReading.ts`) is a public-domain excerpt of *Palsgraf* for demos only — prefer the user’s assigned materials when available.
- Chrome extension capture lands in `localStorage['bart.extension.capture']` on the Bart origin; the web app imports it via the Reading library button.

# Bart — Cold-call prep from your real reading

Bart helps law students prepare for Socratic cold calls using **only**:

1. Assigned reading you paste, upload (PDF), or capture from a casebook page you already have open, and/or
2. Verified public opinions from [CourtListener](https://www.courtlistener.com/) (Free Law Project)

**Bart will not invent facts, cases, holdings, or hypotheticals.** If the sources do not support an answer, it refuses.

## Features

- **Reading library** — paste text, upload PDF, or import a Chrome extension capture
- **Grounded case brief** — Facts / Issue / Holding / Reasoning built from quotes in your sources
- **Cold-call sheet** — likely classroom questions with cited answers (or an explicit refusal)
- **Ask Bart** — question answering with mandatory citations
- **Public case lookup** — search and import real opinions via CourtListener
- **Optional OpenAI** — temperature-0, excerpt-only prompts; extractive mode works with no API key

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173

```bash
npm test
npm run lint
npm run build
```

## Chrome extension (optional)

1. Open Chrome → `chrome://extensions` → Enable Developer mode
2. Load unpacked → select the `extension/` folder
3. Open your online casebook while logged in
4. Click the Bart extension → Capture selection or page
5. In the Bart web app → **Import extension capture**

The extension only reads the DOM of pages you already opened. It does **not** bypass DRM or paywalls.

## Integrity rules

- No fictional scenarios
- Every extractive answer is backed by a source excerpt
- Unsupported questions are refused
- Optional AI mode is instructed to quote only provided excerpts

## Disclaimer

Study aid only. Verify quotes against your casebook before class. Follow your school’s honor code and the licenses on your course materials.

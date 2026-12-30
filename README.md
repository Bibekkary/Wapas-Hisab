<div align="center">

<img src="public/icons/icon-192.png" alt="Wapas Hisab logo" width="72">

# Wapas Hisab · वापस हिसाब

**Track a late or short refund: what's still owed, what's overdue, and what to do next.**

A private, offline-first web app for shoppers in India, in Hindi and English.

[![CI](https://github.com/Bibekkary/Wapas-Hisab/actions/workflows/ci.yml/badge.svg)](https://github.com/Bibekkary/Wapas-Hisab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![PWA](https://img.shields.io/badge/PWA-offline--first-1E4D78)

### [Open the app](https://jolly-summit-4af8.apps.grok.bot) · [Features](#features) · [Getting started](#getting-started) · [Sources](docs/SOURCES.md)

<img src="docs/screenshots/home.png" alt="Home screen showing ₹1,998 still owed across two sample cases" width="250">
<img src="docs/screenshots/case.png" alt="Case screen suggesting the next step and showing a refund 19 days late" width="250">
<img src="docs/screenshots/hindi.png" alt="Home screen in Hindi" width="250">

<sub>Screenshots use the app's built-in sample cases. To try them, go through the intro and tap <b>Load labelled sample cases</b>.</sub>

</div>

## Why this exists

When a refund is late or arrives short, the details end up scattered across order pages, chats, and emails. Wapas Hisab keeps each refund in one place on your phone and shows the next step.

## Features

| Feature | What it does |
| --- | --- |
| **Refund ledger** | Shows the total still owed, the amount recovered, and every open case |
| **Deadlines** | Tracks the promised refund date and the 48-hour and one-month complaint timelines |
| **Next step** | Suggests what to do next, from company support to the grievance officer, the National Consumer Helpline, and e-Jagriti |
| **Message drafts** | Writes a draft in Hindi or English for you to review, copy, and send yourself |
| **Partial refunds** | Records, edits, and removes payments, and warns when a payment is more than what is owed |
| **Evidence and history** | Keeps screenshots, receipts, a timeline, and notes from calls and chats |
| **Screenshot reading** | Optionally reads details from a screenshot on the device for you to check before saving |
| **Reminders and export** | Saves a calendar reminder (`.ics`), a PDF, or a text summary of a case |
| **Backup** | Exports and restores everything as a JSON file, or deletes it all |

The app supports light and dark themes and can be installed on the home screen.

## Tech stack

| Area | Tools |
| --- | --- |
| Interface | React, TypeScript, Vite |
| Offline support | `vite-plugin-pwa`, Workbox |
| Storage | IndexedDB |
| Text recognition | Tesseract.js |
| PDF export | pdf-lib |
| Quality | Vitest, Oxlint, GitHub Actions |

## How it works

```mermaid
flowchart LR
    UI[React interface] --> Domain[Domain logic]
    Domain --> Deadlines[Deadlines and next step]
    Domain --> Money[Payments and totals]
    Domain --> Drafts[Message drafts]
    Domain --> Export[PDF, calendar, and backup]
    UI --> DB[(IndexedDB on the device)]
    UI --> OCR[On-device text recognition]
```

- Business rules live in `src/domain/`, separate from the interface, so they can be tested on their own.
- Money is stored as whole paise to avoid floating-point rounding errors.
- Dates follow India Standard Time. When a month is shorter, a one-month deadline falls on its last day, so 31 January becomes 28 or 29 February.
- If a screenshot shows conflicting amounts, the app leaves the field blank for you to fill in.

## Getting started

You need Node.js 24.15 or newer.

```bash
git clone https://github.com/Bibekkary/Wapas-Hisab.git
cd Wapas-Hisab
npm ci
npm run dev
```

Open the address Vite prints. A phone-sized browser window works best.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm test` | Runs the tests once |
| `npm run test:watch` | Reruns tests as you edit |
| `npm run lint` | Checks the code with Oxlint |
| `npm run build` | Type-checks and builds the app into `dist/` |
| `npm run preview` | Serves the production build with offline support |

Serve the built app from the root of a domain.

## Project structure

```text
src/
├── App.tsx        Screens and user interaction
├── domain/        Deadlines, money, drafts, exports, backups, and sources
├── i18n/          English and Hindi text
├── storage/       IndexedDB storage
├── styles/        Styles and themes
└── ocr.ts         Screenshot reading and field detection
tests/             Unit tests
public/            Icons and fonts
docs/              Sources and screenshots
scripts/           Worked examples for the calculations
```

## Tests

The test suite covers deadlines across month ends and India time, partial refunds and totals, payment edits and overpayment warnings, drafts in both languages, calendar files, screenshot field detection, and backup and restore. GitHub Actions runs the tests, the linter, and the production build on every pull request and on pushes to `main`.

## Privacy

- There is no account, backend, or analytics.
- Cases, screenshots, and notes stay in IndexedDB on your device.
- Screenshot reading happens on the device. The first time you use it, the app downloads the recognition engine and language data from the jsDelivr CDN, so that step needs an internet connection. Your image is not uploaded.
- Clearing browser data removes your cases, so keep a backup.

## Sources

Deadlines and escalation steps are based on official Indian sources, including the Consumer Protection (E-Commerce) Rules, the National Consumer Helpline, and e-Jagriti. The full list, with links and the points left out, is in [docs/SOURCES.md](docs/SOURCES.md) and inside the app.

## Contributing

Bug reports and improvements are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Disclaimer

Wapas Hisab gives general information and is not legal advice. It never sends a message or files a complaint for you, and it does not promise that money will be recovered.

## License

The code is released under the [MIT License](LICENSE). The bundled Noto fonts are under the [SIL Open Font License](public/fonts/OFL.txt).

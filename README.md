# Wapas Hisab (वापस हिसाब)

A mobile-first installable web app that helps a shopper in India keep track of a stuck refund: what is still owed, whether a date has passed, and the next step to take.

This is general information, not legal advice. The app never sends a message and never promises that money will be recovered.

## Run

```bash
npm install
npm test
npm run build
npm run preview
```

Development:

```bash
npm run dev
```

Open the local URL on a phone-sized window. After the production build is loaded once, the service worker keeps the app usable offline.

## What stays on the phone

- No login, no backend, no analytics
- Cases, screenshots, and logs in IndexedDB
- Optional on-device text recognition; every extracted field must be confirmed
- Backup and restore as a JSON file
- Full delete

## Tests

`npm test` covers:

- deadline calculations, including month ends and India time
- partial refunds and totals
- editing and removing payments, and the warning for more than is owed
- draft generation in Hindi and English
- backup and restore

## Sources

See [docs/SOURCES.md](docs/SOURCES.md). The same sources are shown in the app.

## Not published

This repository is ready for the owner to review. It has not been deployed.

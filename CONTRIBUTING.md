# Contributing to Wapas Hisab

## Reporting a bug

Open an issue with what you did, what you expected, what happened, and your browser and device. Use the sample cases when you can. Never include real order numbers, receipts, or personal details.

## Outdated rules or contacts

If a deadline, helpline number, or official link has changed, open an issue with a link to the official source.

## Changing the code

1. Fork the repository and create a branch.
2. Run `npm ci` to install dependencies.
3. Make your change. Add or update tests in `tests/` when you change calculation or storage logic.
4. Add both English and Hindi text for any new wording in `src/i18n/`.
5. Run `npm test`, `npm run lint`, and `npm run build`.
6. Open a pull request that explains what changed and why.

## Guidelines

- Keep the app working without an account or a backend.
- Keep user data on the device.
- Base any rule or deadline on an official source and record it in `docs/SOURCES.md`.
- Do not add wording that promises a refund or threatens a company.

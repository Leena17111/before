# Implementation plan and status

- [x] Foundation and demo. Eight responsive pages, synthetic Malaysian account, asset passports, settings, onboarding suggestions and PWA manifest.
- [x] Capture and scheduling. Dictation where available, review, completion history, snoozing, recurring dates and mileage targets.
- [x] Scanning and planning. Receipt OCR, duplicate detection, linked history, explainable weights and CP-SAT planning.
- [x] Insights. Recorded and estimated spending, on-time rate, monthly activity, usage forecasts and local record search.
- [x] Engineering. Migration, seed, API guide, deployment configuration, CI, unit tests, local PostgreSQL isolation and Chromium walkthrough.
- [ ] Validate email login, account deletion, private uploads, Cron, OpenAI vision and pgvector answers against configured hosted services. Integration code is present. Local tests simulate Auth and do not call external AI.
- [x] Implement opt-in Resend and Web Push delivery with Cron queue. Provider delivery still requires hosted verification.
- [ ] Extend document support beyond image uploads and add multi-page manuals, richer neglect analytics and localization beyond Malaysia. The current UI uses Radix primitives and custom CSS with Tailwind. It has no dark theme.
- [ ] Verify hosted deployment, harden concurrency, rate limits and object cleanup before production.

- [x] Add belonging from product photos, labels and subscription screenshots with editable review.

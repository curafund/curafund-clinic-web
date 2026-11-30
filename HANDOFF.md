# Handoff

The state of this repo for whoever works on it next, human or agent. Rewrite this file at the end of every working session; do not append a diary. Keep it under one screen.

Last updated: 2026-11-30 (M0 bootstrap)

## Status

Current milestone: M0 bootstrap done on branch `m0-bootstrap`; M2 (this repo's next milestone) waits for `curafund-contracts` M1 to be deployed on testnet.
Local checks pass: lint, typecheck, 22 tests, production build. `npm audit --omit=dev` finds 0 vulnerabilities.
Lighthouse (mobile, local production build, Edge): performance 96, accessibility 100, best practices 100, SEO 100; LCP 1.8 s, CLS 0, TBT 220 ms, 135 KB of JavaScript.

## Done in the last session

- `docs/SCREENS.md` (routes and milestones, shared behaviour, contract error table) and `docs/DESIGN.md` (palette contrast calculated, all pairs AA).
- `lib/format.ts`, `lib/stellar.ts`, `lib/errors.ts`, `PriceList`, home page, tokens, fonts, icon, testnet banner, security headers.
- Screenshots at 400 px and 1280 px in light and dark mode through the DevTools protocol: no horizontal overflow in any of the four.
- CI, LICENSE, CODE_OF_CONDUCT, README, ARCHITECTURE, DECISIONS, CHANGELOG.

## In progress

- Nothing.

## Next step

When the contracts' M1 is deployed: add Stellar Wallets Kit and the generated contract bindings to `lib/stellar.ts`, then build `/visit/new` from `docs/SCREENS.md` with its tests, one screen per batch.

## Open questions

- Hosting (Vercel, Netlify or Cloudflare Pages), which decides how the CDN and Brotli items of the performance checklist are met.
- Settlement reports older than the RPC's event history need an indexer (see `docs/DECISIONS.md`).

## Things that will bite you

- `next/font/google` downloads fonts at build time, so `npm run build` needs network access.
- Headless Edge with `--window-size` below about 500 px lays out wider than asked; take narrow screenshots with `Emulation.setDeviceMetricsOverride` instead. An iframe does not work: the app sends `frame-ancestors 'none'`.
- A full Content-Security-Policy with script nonces is still to do; it belongs with the wallet integration in M2.

## Do not change without asking

- The palette values and their contrast claim in `docs/DESIGN.md` without re-running the contrast check.
- The repo and organization names (checked as free on 2026-11-28).

# Handoff

The state of this repo for whoever works on it next, human or agent. Rewrite this file at the end of every working session; do not append a diary. Keep it under one screen.

Last updated: 2026-11-30 (M2 clinic web)

## Status

Current milestone: M2 clinic web done on branch `m2-claim-flow`; M0 merged into `main`.
Local checks pass: lint, typecheck, 62 tests, production build. `npm audit --omit=dev` finds 0 vulnerabilities.
Verified end to end on testnet in headless Edge (production build, a stand-in for Freighter's message protocol signing with the `curafund-clinic` key): connect, plan with uses left, receipt hash, `request_claim` through all four states, patient approval by CLI, the claim page turning Paid by itself, claims list, settlement. Claims 4 to 7 came from these runs. No CSP violations, no console errors, no horizontal overflow at 400 or 1280 px in light or dark mode.
Lighthouse mobile on this machine under about 50% CPU load from other work: accessibility, best practices and SEO 100; performance 75 to 85, LCP 1.6 to 2.9 s, CLS 0, 145 to 150 KB of JavaScript. `main` (M0) measured 82 to 85 under the same load (96 when the machine was idle), so the 90 budget is unconfirmed, not known to be broken.

## Done in the last session

- Freighter sign-in, `/visit/new` with QR scanning, `/claims`, `/claims/[id]`, `/settlement`, generated contract clients, a nonce-based CSP, the SDK loaded only after sign-in.
- README (testnet walkthrough), CHANGELOG, ARCHITECTURE (data flow), five decisions.

## In progress

- Nothing.

## Next step

Open and merge the M2 pull request, then build `curafund-patient-app` M3: QR code of the patient's address (exactly what `readPatientCode` accepts), claim approval, balance and sponsor link.

## Open questions

- Hosting: pages now render per request, so it must run the Next.js server (Vercel, Netlify or a Node host), not a static export.
- Re-measure Lighthouse on an idle machine, or add Lighthouse CI, before claiming the performance budget.
- Settlement reports older than about 7 days need an indexer.

## Things that will bite you

- `next/font/google` downloads fonts at build time, so `npm run build` needs network access.
- `next start` launched from a background shell survives stopping that shell on Windows; free port 3100 with `Get-NetTCPConnection -LocalPort 3100` before starting another, or it serves a stale build.
- The RPC refuses a `getEvents` start ledger outside its window, and nodes disagree on the window; keep the 1,000-ledger margin in `lib/stellar.ts`.
- A cursor page from `getEvents` is not bounded by `endLedger`; the scan stops at the window's end itself.
- Headless Edge with `--window-size` below about 500 px lays out wider than asked; use `Emulation.setDeviceMetricsOverride`.

## Do not change without asking

- The palette values and their contrast claim in `docs/DESIGN.md` without re-running the contrast check.
- The repo and organization names.

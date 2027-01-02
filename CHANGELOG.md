# Changelog

All notable changes to this repo are recorded here. The format follows Keep a Changelog.

## [Unreleased]

## [0.1.0] - 2027-01-02

### Security

- axios is held at 1.23.0 or newer (override), which clears two high-severity advisories in the SDK's HTTP client.

### Added

- Opened issue #12 for a read-only spending report for sponsors, from the owner's decision on threat T5 (not built yet).

- M4 Wave-ready:
  - `SECURITY.md` points to the shared threat model in `curafund-contracts`.
  - 7 issues (#4 to #10) written from the threat model, the project plan's starter issues and recorded gaps, each with files, acceptance criteria and a complexity label (25 across the three repos).
  - The issue standard and task form follow Drips' guide for maintainers: Trivial, Medium and High complexity, and what a pull request must include.

- M2 clinic web, against the testnet contracts:
  - Freighter sign-in with a registered-clinic check, and a silent reconnect on clinic pages.
  - `/visit/new`: QR scanning with the camera (jsQR) or a typed code, the patient's plan with uses left this year, a receipt hashed in the browser, and `request_claim` with its four transaction states and plain-language errors; a banner and a disabled button while the wallet is paused.
  - `/claims` and `/claims/[id]`: recent claims from wallet events with live status, the receipt hash, and a stellar.expert link to the payment.
  - `/settlement`: one UTC day's payments and total.
  - Typed contract clients generated from testnet (`scripts/generate-bindings.sh`).
  - A nonce-based Content-Security-Policy on every page (`proxy.ts`).
  - 62 tests (from 22).

### Changed

- The Stellar SDK loads only once a clinic signs in, keeping first-load JavaScript at about 150 KB per page.
- Pages render per request, so each one gets a fresh CSP nonce.

### Added in M0

- M0 bootstrap: Next.js 16 project with TypeScript, Tailwind CSS 4, ESLint and Vitest, pinned exactly.
- `docs/SCREENS.md` (routes, shared behaviour, contract error messages) and `docs/DESIGN.md` (clinic ledger direction, palette checked for WCAG AA contrast, type, spacing, copy).
- `lib/format.ts` (exact `bigint` amounts, short addresses, UTC times), `lib/stellar.ts` (testnet-only network and contract id configuration), `lib/errors.ts` (wallet error codes in plain language), with 22 tests.
- Home page for clinics with the visit flow, an example price list and the privacy rule, in light and dark mode from 400 px.
- Security headers, including a camera permission for this site only (QR scanning in M2).
- CI: lint, typecheck, tests, build, `npm audit` and a gitleaks secret scan, with every action pinned to a commit SHA.
- Apache-2.0 licence and Contributor Covenant code of conduct.

# Changelog

All notable changes to this repo are recorded here. The format follows Keep a Changelog.

## [Unreleased]

### Added

- M0 bootstrap: Next.js 16 project with TypeScript, Tailwind CSS 4, ESLint and Vitest, pinned exactly.
- `docs/SCREENS.md` (routes, shared behaviour, contract error messages) and `docs/DESIGN.md` (clinic ledger direction, palette checked for WCAG AA contrast, type, spacing, copy).
- `lib/format.ts` (exact `bigint` amounts, short addresses, UTC times), `lib/stellar.ts` (testnet-only network and contract id configuration), `lib/errors.ts` (wallet error codes in plain language), with 22 tests.
- Home page for clinics with the visit flow, an example price list and the privacy rule, in light and dark mode from 400 px.
- Security headers, including a camera permission for this site only (QR scanning in M2).
- CI: lint, typecheck, tests, build, `npm audit` and a gitleaks secret scan, with every action pinned to a commit SHA.
- Apache-2.0 licence and Contributor Covenant code of conduct.

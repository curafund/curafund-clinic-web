# Decisions

Architecture and product decisions for this repo, newest first. Add an entry whenever a choice is made that the PRD, SPEC or standards do not already settle. Never edit an old entry; if a decision changes, add a new entry that supersedes it.

## 2026-11-30: No backend; the app reads the chain directly

- Status: accepted
- Context: the template `.env.example` had `NEXT_PUBLIC_API_URL`, but the CuraFund project plan lists no service repo.
- Options: add a backend for claim lists and reports; read contract state and events straight from Stellar RPC.
- Decision: no backend in v1. Claims lists and the daily settlement come from `getEvents` filtered by the clinic's address, and views such as `wallet.claim`.
- Reason: one fewer thing to run and secure; no clinic or patient data is stored anywhere but the chain and the clinic's own records.
- Consequences: Stellar RPC keeps only a limited event history (about a week on testnet), so settlement reports further back need an indexer; that is a candidate issue after M2. `NEXT_PUBLIC_API_URL` was replaced with the two contract id variables.

## 2026-11-30: One claim per service

- Status: accepted
- Context: the PRD says the clinic chooses "services" for a visit, but the wallet's `request_claim` prices one service per claim.
- Decision: a visit with several services is several claims, each approved by the patient.
- Reason: matches the contract exactly; no batching logic that could drift from it.
- Consequences: M2's visit screen may queue several claims for one visit; the patient app shows each.

## 2026-11-30: Front-end stack and versions

- Status: accepted
- Context: the standards fix Next.js, TypeScript and Tailwind but not versions.
- Decision: next 16.4.6, react 19.3.1, tailwindcss 4.3.5, typescript 6.0.3, vitest 5.1.2, eslint 9.39.5 with eslint-config-next, all pinned exactly; Node 22 in CI.
- Reason: the same set the sibling cropvane-web builds and tests with, so both projects move together.
- Consequences: upgrades are deliberate pull requests that change `package.json` and the lockfile together.

## 2026-11-30: Visual identity

- Status: accepted
- Context: the standards ask each project for its own identity drawn from its subject.
- Decision: "clinic ledger card": gauze background, ink text, scrub green for the main action, iodine amber for waiting, Public Sans with IBM Plex Mono for figures. Details and contrast numbers in `docs/DESIGN.md`.
- Reason: calm and trustworthy for front-desk staff, receipt-like figures that can be read back to a patient.
- Consequences: changing a colour means re-running the contrast check recorded in `docs/DESIGN.md`.

## 2026-11-30: Licence and security contact

- Status: accepted
- Decision: Apache-2.0; vulnerability reports through GitHub private vulnerability reporting.
- Reason: the standards' default, and no personal email is published.
- Consequences: private vulnerability reporting must be switched on in the repository settings.

## 2026-11-28: Project and repo names

- Status: accepted
- Context: The first names proposed were already used on GitHub.
- Options: keep the original names; choose new names that are free.
- Decision: `curafund` for the organization and `curafund-clinic-web` for this repo.
- Reason: on 2026-11-28 no GitHub account, organization or repo used the name, and no Stellar Wave repo did.
- Consequences: re-check right before creating the organization; names can be taken at any time.

# curafund-clinic-web

Part of **CuraFund**. Web app for partner clinics (Next.js, TypeScript).

Patients (or relatives abroad) prepay a health plan in USDC that covers a set number of visits and services at partner clinics. At the clinic, the patient approves a visit and the clinic is paid from the plan straight away, without the patient carrying cash and without the clinic waiting weeks for reimbursement.

This app is the clinic's side: sign in with the clinic's Stellar wallet, scan the patient's QR code, choose the service, and see the claim paid once the patient approves it. Then check the day's settlement.

```mermaid
flowchart LR
  staff([Clinic staff]) --> web[curafund-clinic-web]
  web -- lib/stellar.ts --> rpc[Stellar RPC testnet]
  rpc --> wallet[wallet contract]
  wallet -- is_clinic, get_plan --> registry[registry contract]
  phone([Patient app]) -- approve claim --> wallet
```

## Status

Milestone **M0 (bootstrap) done**: Next.js project, design direction and tokens ([`docs/DESIGN.md`](docs/DESIGN.md)), screen specification ([`docs/SCREENS.md`](docs/SCREENS.md)), exact money formatting, testnet-only network configuration, plain-language contract errors, the home page, and CI.

Next is **M2**: wallet sign-in and the claim flow against the testnet contracts, once `curafund-contracts` M1 is deployed. See [`HANDOFF.md`](HANDOFF.md).

Testnet only. No real money moves.

## Quick start

You need Node.js 22 or newer.

```bash
git clone https://github.com/curafund/curafund-clinic-web.git
cd curafund-clinic-web
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The checks CI runs:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm run build` downloads the two fonts from Google Fonts at build time (they are then served by the app itself), so it needs network access.

## Documents

| Document | What it holds |
| --- | --- |
| [`docs/SCREENS.md`](docs/SCREENS.md) | Routes, users, shared behaviour and contract error messages |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Design direction, palette with contrast, type, spacing, copy |
| [`docs/PRD.md`](docs/PRD.md) | What the product must do and for whom |
| [`docs/PROJECT_PLAN.md`](docs/PROJECT_PLAN.md) | The full project plan: every repo, milestones, starter issues |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | How this repo fits into CuraFund |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Dated decisions |
| [`docs/standards/`](docs/standards/) | Engineering standards shared by every CuraFund repo |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to pick an issue and open a pull request |
| [`AGENTS.md`](AGENTS.md) | Rules for anyone, human or agent, changing this repo |

## Other CuraFund repos

- [`curafund-contracts`](https://github.com/curafund/curafund-contracts) (Soroban smart contracts, Rust)
- [`curafund-patient-app`](https://github.com/curafund/curafund-patient-app) (mobile app for patients, Expo)

## Licence

[Apache-2.0](LICENSE).

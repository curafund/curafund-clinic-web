# curafund-clinic-web

Part of **CuraFund**. Web app for partner clinics (Next.js, TypeScript).

**Live (testnet):** https://curafund-clinic-web.vercel.app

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

Latest release: [v0.1.0](https://github.com/curafund/curafund-clinic-web/releases/tag/v0.1.0).

Milestone **M2 (clinic web) done** against the testnet contracts:

- **Sign in** with the clinic's [Freighter](https://www.freighter.app/) wallet; the app checks the address is a registered CuraFund clinic.
- **`/visit/new`**: scan the patient's QR code (or type their code), see their plan with this year's uses left, choose the service, pick the receipt (hashed in the browser, never uploaded) and request the plan price. The four transaction states and any contract error are shown in plain words.
- **`/claims`** and **`/claims/[id]`**: the clinic's claims of the last 7 days with live status; a waiting claim turns to Paid by itself once the patient approves, with a link to the payment on stellar.expert.
- **`/settlement`**: the payments received on one UTC day, with the total.

Earlier milestones: M0 set up the project, design ([`docs/DESIGN.md`](docs/DESIGN.md)), screen specification ([`docs/SCREENS.md`](docs/SCREENS.md)) and CI. Next: the patient app's M3, which approves claims on a phone. See [`HANDOFF.md`](HANDOFF.md).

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

Open http://localhost:3000. `.env.example` already holds the testnet contract ids from `curafund-contracts/deployments/testnet.json`.

### Trying the claim flow on testnet

1. Install the Freighter extension, switch it to **Testnet** and import the secret key of a registered clinic. On a machine that ran `curafund-contracts/scripts/visit-testnet.sh`, that is the `curafund-clinic` identity (`stellar keys show curafund-clinic`); the plan admin registers new clinics with `registry.add_clinic`.
2. Enroll and fund a patient with the contracts repo's scripts, or reuse a patient from `visit-testnet.sh`.
3. Connect the clinic wallet, enter the patient's address on `/visit/new`, choose a service and a receipt file, and send the request.
4. Approve it as the patient. Until the patient app's M3 that is `stellar contract invoke --source <patient> --id <wallet> -- approve_claim --patient <address> --claim_id <id>`. The claim page turns to Paid within 10 seconds.

### Checks

The checks CI runs:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`scripts/generate-bindings.sh REGISTRY_ID WALLET_ID` regenerates the typed contract clients in `lib/contracts/` after a contract upgrade (needs the Stellar CLI).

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
| [`docs/roadmap.md`](docs/roadmap.md) | What comes next, by open issue |
| [`docs/standards/`](docs/standards/) | Engineering standards shared by every CuraFund repo |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to pick an issue and open a pull request |
| [`AGENTS.md`](AGENTS.md) | Rules for anyone, human or agent, changing this repo |

## Other CuraFund repos

- [`curafund-contracts`](https://github.com/curafund/curafund-contracts) (Soroban smart contracts, Rust)
- [`curafund-patient-app`](https://github.com/curafund/curafund-patient-app) (mobile app for patients, Expo)

## Licence

[Apache-2.0](LICENSE).

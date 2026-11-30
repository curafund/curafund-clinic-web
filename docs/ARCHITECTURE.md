# Architecture: curafund-clinic-web

How this repo fits into CuraFund and how it is built inside. Update it in the same pull request as any change that adds a component, a dependency between repos, or a trust boundary.

## The project as a whole

```mermaid
flowchart LR
  subgraph phones[Patients and sponsors]
    app[curafund-patient-app<br/>Expo]
  end
  subgraph clinics[Partner clinics]
    web[curafund-clinic-web<br/>this repo]:::this
  end
  subgraph stellar[Stellar testnet]
    registry[registry contract]
    wallet[wallet contract]
    usdc[(USDC Stellar Asset Contract)]
  end
  contracts[curafund-contracts] -. builds and deploys .-> registry & wallet
  app -- enroll, approve or reject, withdraw, SEP-7 funding link --> wallet
  web -- request_claim, read claims and events --> wallet
  wallet -- is_clinic, get_plan --> registry
  wallet -- transfer --> usdc
  classDef this stroke-width:3px
```

Both front ends talk to Stellar RPC directly through their own `lib/stellar.ts` with bindings generated from the deployed contracts; there is no CuraFund backend in v1. Wallet keys stay in the user's wallet (Freighter and others through Stellar Wallets Kit on the web).

| Repo | What it is |
| --- | --- |
| [`curafund-contracts`](https://github.com/curafund/curafund-contracts) | Soroban smart contracts (Rust) |
| [`curafund-clinic-web`](https://github.com/curafund/curafund-clinic-web) | Web front end (Next.js, TypeScript) |
| [`curafund-patient-app`](https://github.com/curafund/curafund-patient-app) | Mobile app (React Native, Expo) |

This repo: **curafund-clinic-web** (Web front end (Next.js, TypeScript)).

## Inside this repo

| Component | Path | Responsibility |
| --- | --- | --- |
| Pages | `app/` | Next.js App Router routes from `docs/SCREENS.md`; M0 has the home page |
| Components | `components/` | presentational pieces using design tokens only (`PriceList`) |
| Network | `lib/stellar.ts` | the only module that talks to Stellar: validated testnet configuration and contract ids; M2 adds wallet kit, bindings and transactions |
| Formatting | `lib/format.ts` | exact `bigint` amounts, short addresses, UTC times |
| Errors | `lib/errors.ts` | contract error codes to plain-language messages |
| Text | `messages/en.json` | every string shown to users |
| Tokens | `app/globals.css` | palette, fonts and radii from `docs/DESIGN.md`, light and dark |

## Data flow

Filled in at M1: step by step for the main flow, naming which component does each step.

## Trust boundaries

| Boundary | What crosses it | How it is checked |
| --- | --- | --- |
| User wallet to contract | signed invocation | `require_auth` on the acting address |
| Browser to clinic wallet extension | transactions to sign | the clinic's wallet shows the transaction; this app never holds a secret key |
| Clinic's files to browser | the receipt file | hashed in the browser; the file never leaves the device, only its SHA-256 goes on chain |
| Environment to app | network settings and contract ids | `readNetworkConfig` refuses anything but testnet, non-https RPC and malformed contract ids |

## State

| Where | What is stored | Who can change it |
| --- | --- | --- |
| Browser | nothing beyond the wallet kit's choice of wallet (M2) | the clinic user |
| Chain | claims, balances, clinic registration (see `curafund-contracts/SPEC.md`) | contracts only |

The app has no server and no database: everything it shows is read from the contracts and their events.

## External dependencies

| Dependency | Used for | What happens if it is down |
| --- | --- | --- |
| Stellar RPC (testnet) | reads, simulation, submission | the home page still works (static); claim screens show that the network cannot be reached and offer a retry |
| Google Fonts (build time only) | downloading the two fonts during `next build` | the build fails; nothing is fetched at runtime |

## Deployment

Testnet only until the mainnet milestone. Contract ids are recorded in `deployments/testnet.json` in the contracts repo.

# curafund-clinic-web specification

The public surface of this repo: its routes, who uses them, what each shows and does, and the behaviour every screen shares. Change this file first, in its own commit, then the code, then the tests.

The **M** column says which milestone builds each route. Contract functions, errors and events are defined in [`curafund-contracts/SPEC.md`](https://github.com/curafund/curafund-contracts/blob/main/SPEC.md); this app never invents a price, a status or an error that the contracts do not have.

## Privacy rule

No medical information on chain. A visit claim carries only: plan id, clinic address, service code from the plan's price list, amount, and a hash of the clinic's off-chain receipt.

This app adds: no patient name, phone number or diagnosis is typed into, stored by, or logged by this app. The receipt itself stays in the clinic's own records; the app hashes it in the browser (SHA-256) and sends only the hash.

## Users

- **Clinic staff** at the front desk of a partner clinic, signed in with the clinic's Stellar wallet. Usually on a shared desktop or a tablet, sometimes a phone.
- No other users. Patients use `curafund-patient-app`; the plan admin uses the Stellar CLI scripts in `curafund-contracts` in v1.

## Routes

| Route | What it shows and does | Contract calls | M |
| --- | --- | --- | --- |
| `/` | What CuraFund does for a clinic in three steps, and a "Connect clinic wallet" button. Once connected, goes to `/visit/new`, or shows "This wallet is not a registered CuraFund clinic" when `is_clinic` is false. | `registry.is_clinic` | M0 page, M2 wallet |
| `/visit/new` | Step 1: scan the patient's QR code (their Stellar address) with the camera, or paste the address. Step 2: shows the patient's plan and remaining uses per service this year; staff choose one service. Step 3: staff pick the receipt file, which is hashed in the browser; review shows service, plan price and "Request 12.50 USDC from the patient". Submitting calls `request_claim`. | `wallet.account`, `registry.get_plan`, `wallet.usage`, `wallet.request_claim` | M2 |
| `/claims` | Claims requested by this clinic, newest first: claim id, time, service, amount, status (waiting for patient, paid, declined). Pending claims refresh until the patient decides. | `claim_requested`, `claim_paid`, `claim_rejected` events filtered by clinic; `wallet.claim` | M2 |
| `/claims/[id]` | One claim: everything above plus the receipt hash, the patient address shortened, and the payment transaction link on stellar.expert once paid. | `wallet.claim` | M2 |
| `/settlement` | Daily settlement report for a chosen day (UTC): number of paid claims, total received, a row per paid claim. | `claim_paid` events filtered by clinic | M2 |

One claim covers one service, because the contract prices one service per claim. A visit with two services is two claims, each approved separately by the patient.

## How M2 fills in the routes

- **Wallet sign-in:** the clinic signs with the Freighter browser extension (`@stellar/freighter-api`). Signing goes through one `signTransaction` function in `lib/wallet.ts`, so other wallets can be added without touching the screens. The connected address is kept in memory only; reloading the page asks Freighter again, which answers without a prompt once the site is allowed.
- **Patient QR code:** the code holds the patient's Stellar address (`G…`, 56 characters) as plain text and nothing else. `curafund-patient-app` M3 shows exactly this. A pasted address is checked the same way, including its checksum.
- **Service names:** the plan stores service codes (`consult`). Screens show a name from `messages/en.json` (`services`) when the code is known, and the code itself otherwise.
- **Remaining uses:** `max_per_year - usage(patient, service, year)`, where `year` is the current UTC year. A service with no uses left cannot be chosen.
- **Receipt hash:** the SHA-256 of the receipt file's bytes, computed with Web Crypto. The file is read in the browser and never uploaded.
- **Claims list and settlement:** both come from the wallet's events through the RPC `getEvents` call, which keeps only recent history (about 7 days on the public testnet RPC). Older claims still open by id at `/claims/[id]`; older settlement days need the indexer in `docs/DECISIONS.md`. Pending claims are re-read every 10 seconds while the page is visible.
- **Transaction states:** preparing (simulation), waiting for the wallet signature, submitted, confirmed. A failed simulation shows the contract error from the table below before anything is signed.

## Shared behaviour

- **Money** is a `bigint` in the asset's smallest unit (7 decimals) from the contract to the screen, formatted by `lib/format.ts`, never through floating point. Every amount shows its asset code: "12.50 USDC".
- **Prices come from the plan.** The app shows the plan's price; there is no amount field anywhere in the clinic app.
- **Transactions** go through `lib/stellar.ts` only and show four states: preparing, waiting for the wallet signature, submitted, confirmed (or failed, with the contract error in plain language).
- **Contract errors** are translated by `lib/errors.ts` from the wallet and registry error codes into one plain sentence and a next step, using `messages/en.json`.
- **Paused wallet:** when `wallet.is_paused()` is true, a banner says new claims are on hold and the submit button is disabled.
- **Network:** testnet only until the mainnet milestone; a banner on every page says so. The network, RPC URL, passphrase and contract ids come from `NEXT_PUBLIC_*` variables in `.env.example`.
- **Layout:** works from 400 px wide, light and dark mode, every control reachable by keyboard and labelled, touch targets at least 44 px.
- **Text** lives in `messages/en.json`.

## Contract error messages

| Contract | Code | Name | What the clinic sees |
| --- | --- | --- | --- |
| wallet | 1 | `PlanNotFound` | This patient's plan no longer exists. Ask the patient to contact CuraFund. |
| wallet | 3 | `NotEnrolled` | This patient has no CuraFund plan yet. They can enroll in the CuraFund app. |
| wallet | 5 | `NotClinic` | This wallet is not a registered CuraFund clinic. Connect the clinic's registered wallet. |
| wallet | 6 | `ServiceNotCovered` | The patient's plan does not cover this service. Choose a service from their plan. |
| wallet | 7 | `YearlyLimitReached` | The patient has used this service as many times as their plan allows this year. |
| wallet | 10 | `InsufficientBalance` | The patient's plan balance is too low for this claim. A sponsor can top it up. |
| wallet | 12 | `Paused` | CuraFund has paused new claims for now. Try again later. |
| wallet | 13 | `Overflow` | The amount is too large to process. Contact CuraFund. |
| wallet | other | | Something went wrong with the claim (error N). Try again; if it keeps happening, contact CuraFund. |

Codes 2, 4, 8, 9, 11, 14 and 15 are never caused by an action in this app and fall back to the last row.

# Design: curafund-clinic-web

Design direction and tokens for the clinic app, following `docs/standards/08-ui-and-design.md`. Every colour, font and spacing value in the code comes from the tokens here (`app/globals.css`); no component uses a literal colour.

## Subject and audience

- **Subject:** getting paid at the front desk of a small clinic, in seconds, from a patient's prepaid plan.
- **Audience:** front-desk staff and clinic managers in places like Lagos, Kano, Nairobi or Addis Ababa. Busy, interrupted, often on a shared desktop or a mid-range Android tablet, sometimes on a slow connection, often reading in a second language. Not crypto users: they should never need to know what a ledger is.
- **The one job of the main screen (`/visit/new`):** turn "the patient had a consultation" into a claim on the patient's phone, without typing an amount.

## Direction: the clinic ledger card

The app looks like a clean, well-kept clinic record: off-white paper with a faint cool tint (gauze), dark ink, a calm scrub green for the one action that matters, and an iodine amber that means "waiting". Numbers (amounts, claim ids, receipt hashes) are set in a monospace face like a printed receipt, so staff can read them back to a patient digit by digit.

Avoid: hospital-blue gradients, stock photos of doctors, heart-rate lines, red crosses (a protected emblem), cards nested in cards, icon tiles above headings.

## Palette

All text and interactive colours pass WCAG 2.2 AA (4.5:1) against both background colours in their theme; contrast was calculated on 2026-11-30.

| Token | Role | Light | Dark | Lowest contrast (light / dark) |
| --- | --- | --- | --- | --- |
| `gauze` | page background | `#F3F6F5` | `#0E1614` | |
| `card` | raised surfaces, inputs | `#FFFFFF` | `#16211F` | |
| `line` | borders, dividers | `#D5DEDB` | `#2A3936` | decorative only |
| `ink` | body text, headings | `#14211F` | `#E4EDEA` | 15.2 / 13.8 |
| `chart` | secondary text, labels | `#4A5A57` | `#A1B2AE` | 6.7 / 7.5 |
| `scrub` | primary action, paid status, links | `#0D6B5B` | `#5CC4AF` | 5.9 / 7.8 |
| `iodine` | waiting for patient, testnet banner | `#9A4A12` | `#E9A06A` | 5.7 / 7.6 |
| `pulse` | errors, declined status | `#B3261E` | `#F28B82` | 6.0 / 6.9 |

Text on a `scrub` button is `card` in light mode (6.4:1) and `gauze` in dark mode (8.7:1). Status is never shown by colour alone: every status chip also has its word ("Paid", "Waiting for patient", "Declined").

## Type

| Family | Use | Why |
| --- | --- | --- |
| Public Sans | everything except numbers | plain, highly legible, wide language coverage, designed for public-service forms |
| IBM Plex Mono | amounts, claim ids, addresses, receipt hashes | tabular digits that read back clearly, like a printed receipt |

Both are self-hosted through `next/font`. Scale (rem, 1 rem = 16 px): 0.875 small, 1 body, 1.125 lead, 1.5 heading 3, 2 heading 2, 2.5 heading 1 (2 below 640 px). Body line height 1.55; headings 1.15. Weights: 400 and 600 only.

## Space and shape

- Spacing steps (Tailwind's 4 px scale): 1, 2, 3, 4, 6, 8, 12, 16. Page gutter 4 (16 px) on phones, 8 (32 px) from 768 px.
- Radius: `--radius-sm` 6 px (inputs, chips), `--radius-md` 10 px (cards, buttons). No pill buttons.
- Borders over shadows: cards have a 1 px `line` border and no shadow.
- Touch targets at least 44 px high. Content width at most 72 rem.

## Motion

Only to confirm an outcome: a claim turning from "Waiting for patient" to "Paid" fades its chip colour in 200 ms. Nothing moves on first paint, and all motion is off under `prefers-reduced-motion`. No effects libraries on app screens.

## Copy

- Say what happens, with the amount: "Request 12.50 USDC from the patient", then "Waiting for the patient to approve", then "Paid 12.50 USDC".
- Name things as the clinic does: "patient", "visit", "service", "receipt", "paid today". Never "claim id hash", "invoke", "ledger".
- Errors say what went wrong and what to do next (see `docs/SCREENS.md`, "Contract error messages").

## References

1. GOV.UK Design System: calm forms, one thing per page, plain error messages.
2. A printed pharmacy receipt: monospace figures, totals on the right, nothing decorative.
3. M-Pesa's transaction confirmation screens: the amount and the other party first, in large type.

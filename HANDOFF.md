# Handoff

The state of this repo for whoever works on it next, human or agent. Rewrite this file at the end of every working session; do not append a diary. Keep it under one screen.

Last updated: 2026-12-01 (M4 Wave-ready)

## Status

Owner account: OlyraCreations (`294754306+OlyraCreations@users.noreply.github.com`). Every commit uses this identity, with no AI co-author lines, and merges are done locally (`docs/standards/11-wave-launch.md`, Part A).

Current milestone: M4 Wave-ready done on branch `m4-wave-ready`; M0, M2 and the RPC timeout fix merged into `main`.
Open issues: 7 here (#4 to #10), 25 across CuraFund, each with editable files, testable acceptance criteria and a `complexity:` label.
App unchanged since M2 and the timeout fix: 62 tests; the claim flow verified on testnet in headless Edge.

## Done in the last session

- Issue standard and task form updated from Drips' "Creating Meaningful Issues" guide (Trivial, Medium and High complexity; what a pull request must include).
- `SECURITY.md` links to the shared threat model.
- The issues above, created on GitHub with `complexity: trivial | medium | high` labels.

## In progress

- Nothing.

## Next step

Next: launch. Run Part B of `docs/standards/11-wave-launch.md` across the three CuraFund repos, in order, without waiting to be asked. Known gaps on 2026-12-04:

1. **B1 fails.** The history has `Co-Authored-By` lines for an AI tool (contracts 36 commits, patient-app 32, clinic-web 26), and merge commits made with GitHub's merge button carry the account's profile name instead of the noreply identity. Back up, prepare the rewrite to OlyraCreations only, and have the owner run the force-push script.
2. **B2.** Each repo still has five old branches on GitHub besides `main`.
3. **B4.** `curafund-patient-app` and `curafund-clinic-web` are not live yet: deploy them to Vercel after the owner runs `npx vercel login`, and add the links to the READMEs.
4. **B6.** `curafund-contracts` has no `docs/THREAT_MODEL.md` yet; write it and link its open problems to issues.
5. **B5, B7, B8.** Check the live sites, metadata and CI, then run the drips-wave-readiness skill on every repo until each is READY.
6. **B11 and B12.** Write `wave-orgs/curafund/drips-application-answers.txt`; the owner (OlyraCreations) then applies.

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

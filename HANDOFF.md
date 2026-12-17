# Handoff

The state of this repo for whoever works on it next, human or agent. Rewrite this file at the end of every working session; do not append a diary. Keep it under one screen.

Last updated: 2026-12-07

## Status

Owner account: OlyraCreations (`294754306+OlyraCreations@users.noreply.github.com`). Every commit uses this identity, with no AI co-author lines, and merges are done locally (`docs/standards/11-wave-launch.md`, Part A).

Current milestone: M4 Wave-ready done on branch `m4-wave-ready`; M0, M2 and the RPC timeout fix merged into `main`.
Open issues: 7 here (#4 to #10), 25 across CuraFund, each with editable files, testable acceptance criteria and a `complexity:` label.
App unchanged since M2 and the timeout fix: 62 tests; the claim flow verified on testnet in headless Edge.

## Done in the last session

- 2026-12-07 design audit with the Impeccable, Unslop, Taste, Hallmark and Vercel Web Interface Guidelines skills (installed in `~/.claude/skills`). Kept the existing look. Fixed: skip link on every page, palette-themed selection, checkboxes and caret, paragraph wrapping, home lead paragraph under 80 characters a line. Deployed to Vercel on 2026-12-07 with the owner's go-ahead. The CSP inline-style errors seen under `next dev` come from dev tooling; the live site has none.
- Issue standard and task form updated from Drips' "Creating Meaningful Issues" guide (Trivial, Medium and High complexity; what a pull request must include).
- `SECURITY.md` links to the shared threat model.
- The issues above, created on GitHub with `complexity: trivial | medium | high` labels.

## In progress

- Nothing.

## Next step

Repo upkeep, spread out so the history grows steadily: security checks (Dependabot, dependency review, ClamAV scan) were added on 2026-12-17. Week of 2026-12-21: add a release workflow and tag `v0.1.0` (branch `chore/release-workflow`). Week of 2026-12-28: add `roadmap.md` (branch `docs/roadmap`). The release branch is prepared locally; before tagging, rename `## [Unreleased]` in CHANGELOG.md to `## [0.1.0] - <date>`, because the release workflow takes its notes from that section. The roadmap is written that week from the open issues.

Next: launch. Run Part B of `docs/standards/11-wave-launch.md` across the three CuraFund repos, in order, without waiting to be asked. Known gaps on 2026-12-04:

1. **B1 done** on 2026-12-06: the rewritten history (backups in `wave-orgs/curafund/history-backup-2026-12-04/`) was force-pushed by the owner; GitHub's contributors list shows only OlyraCreations on all four repos.
2. **B2 done** on 2026-12-04: every merged branch deleted locally and on GitHub; `git ls-remote --heads origin` lists only `main`.
3. **B4 done** on 2026-12-07: clinic web live at https://curafund-clinic-web.vercel.app and the patient web build at https://curafund-patient-app.vercel.app, both on the owner's Vercel team `olyracreations`, linked from the READMEs. Deploy from the CLI with `npx vercel deploy --prod --scope olyracreations`: Vercel could not connect to the `curafund` GitHub org, so pushes do not deploy. The patient build copies `.env.example` (public testnet values) at build time. Owner decision 2026-12-07: the patient web preview stays live without the per-screen warning until a contributor does patient-app#13.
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

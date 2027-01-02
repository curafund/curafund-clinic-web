# Roadmap

What comes next for the clinic web app, taken from the open issues. Order, not dates: the project is early, testnet only and not audited. Contract changes are on the [contracts roadmap](https://github.com/curafund/curafund-contracts/blob/main/docs/roadmap.md).

## Next: everyday clinic use

- Warn before requesting a claim when the patient's balance is below the price ([#5](https://github.com/curafund/curafund-clinic-web/issues/5)).
- Download a day's settlement as a CSV file ([#4](https://github.com/curafund/curafund-clinic-web/issues/4)).
- A plain-language page on how settlement works ([#9](https://github.com/curafund/curafund-clinic-web/issues/9)).
- Give contract reads and the claim transaction the 30-second RPC limit ([#6](https://github.com/curafund/curafund-clinic-web/issues/6)).

## Then: wider use and checks

- Sign in with xBull as well as Freighter ([#8](https://github.com/curafund/curafund-clinic-web/issues/8)).
- A read-only spending report for one patient, for sponsors ([#12](https://github.com/curafund/curafund-clinic-web/issues/12)).
- Run Lighthouse in CI and fail on the performance budget ([#7](https://github.com/curafund/curafund-clinic-web/issues/7)).
- A browser test of the claim flow in CI with a stand-in wallet ([#10](https://github.com/curafund/curafund-clinic-web/issues/10)).

## Before mainnet

Not started and not scheduled: an external security review of the contracts this app calls.

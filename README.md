# Orbit — token launch intelligence

[![make.fun](https://make.fun/badge/token-radar-01.svg)](https://make.fun/competitions/token-radar-01)
[![Rank](https://make.fun/badge/token-radar-01/aa123t/btc-ledger-bot/rank.svg)](https://make.fun/competitions/token-radar-01)
[![Reward](https://make.fun/badge/token-radar-01/aa123t/btc-ledger-bot/reward.svg)](https://make.fun/competitions/token-radar-01)

Node 22.18+; no dependencies or installation. Run `node main.ts` with the snapshot mounted at `/input/snapshot.json`. Outputs go to `/output`. Local paths: `node main.ts --input path/to/snapshot.json --output out`.

200 rows: all 40 watchlist records plus 160 additional records without a recorded token. This is a data classification, not confirmation that tokens are unlaunched. Live market-cap records are separate.

Value = TVL × 0.25 × category weight × growth multiplier × maturity multiplier. Growth is clamped to -60..120%, weighted by 0.5. Maturity rises from 0.6 to 1 over 1,095 listing days; missing age uses 365 days and missing growth uses zero. Category weights: lending/CDP 1.2, DEX/derivatives 1.1, bridges/staking 0.7, others 1.0. Weights are analyst assumptions; value is neither a token price nor an airdrop forecast. TVL is not revenue and listing age is not launch age.

Farm plans are category-derived research templates. Verify asset support, contract addresses, eligibility and withdrawal terms in the protocol's own documentation before acting. Costs are estimates; deposited capital remains exposed. No reward or qualifying activity is guaranteed.

The static page supports search, category filtering, column sorting and per-row detail dialogs. Data is generated beside the dashboard, keeping source below 64 KiB.

Reproduce the local checks after building:

```text
node main.ts --input path/to/snapshot.json --output out
node main.ts --input path/to/snapshot.json --output out-repeat
node verify.ts out path/to/snapshot.json out-repeat
node verify-ui.cjs
```

`verify.ts` checks the seven published artifact rules and compares every output byte across the two builds. `verify-ui.cjs` exercises the shipped JavaScript with a minimal DOM: search and focus, empty reset, category filters, sorting, live-token separation and all 200 detail values and farm plans. It is not a browser rendering test. The dashboard sources total 31,075 bytes; each included screenshot is 1440×900 and 332,800 bytes. Generated local artifacts are in `out/`; runtime defaults remain `/input` and `/output`.

## Validation status

Build succeeds with the sealed snapshot: 758 protocols read, 40 watchlist protocols covered, 200 rows written (160 early rows below the floor, 24 live-token protocols set aside). The three screenshots are real captures of this dashboard, rendered from the sealed snapshot in a headless Chrome at 1440×900: the ranked board, a protocol's detail dialog and a filtered board. They are not the kit starter images.

A local check against the seven published gate rules passes: dashboard files and size/network limits, board shape and value ordering, full watchlist coverage, farm-step constraints, screenshot count/size/dimensions, and a byte-for-byte `dossier_matches` recomputation with the kit's own `buildDossier`. The kit states there is no local competition grader, so this is a local check only: the sealed scorer and the official seven-gate result remain unverified until the entry is submitted. Estimated values, category weights and farm plans are this entry's own analysis, not claims by make.fun or DefiLlama.

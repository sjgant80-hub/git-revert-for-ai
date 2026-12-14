# Results

Made from the sealed runs; `CLAIMS.md` and `SEAL.json` (seal commit `3b8463e`, hash `287ee2f8fb46`) are untouched. Each run
records the seal's hash, is made again byte for byte in CI (`node scripts/run.mjs <part> --check`) and in the reader's browser.

| Claim | Run | Result |
| --- | --- | --- |
| **C1** revert restores the exact prior behaviour | 9 December | **PASS**: 30 of 30 trials; control: X changed 22 to 32 of 40 held answers |
| **A1** attribution pinpoints what an item changed | 9 December | **PASS**: 30 of 30 planted items; 60 of 60 unrelated, 20 of 20 never-seen and 2 of 2 held name nothing |
| **E1** an erased customer influences nothing | 14 December | **PASS**: 4 of 4 erased customers proven; control 4 of 4 still influence; 8 of 8 naive erasures refused |

## E1, the real figures (`data/run-e1.json`, seed 1209300, 45 made-up episodes, 4 waiting in escrow)

| Erased customer | Name written before, after | Removed (items, ledger entries, escrow, snapshots) | Answers it influenced before, after | Proof |
| --- | --- | --- | --- | --- |
| cust-0001 | 224, 0 | 3, 3, 0, 3 | 3, 0 | tombstone, repository, no trace, re-derivation, influence: all true |
| cust-0005 | 250, 0 | 3, 3, 0, 3 | 2, 0 | all true |
| cust-0010 | 226, 0 | 2, 3, 1, 2 | 3, 0 | all true |
| cust-0012 | 158, 0 | 2, 3, 1, 2 | 2, 0 | all true |

Control: customers not erased (cust-0002, 0003, 0006, 0007) still influence 3, 4, 3 and 2 test answers when re-derived without them.
Erased one after another in a single repository, all four proofs still hold, with four chained tombstones. Eight naive erasures
(four that delete the rows and leave the adapter cells, which still moved 2, 1, 2 and 1 answers; four that clean the newest state
and leave the history) were each refused by the same proof.

## How E1 was released, and what was not touched
E1's claim, bar, control, kernels and seed were sealed and pushed before any run (`3b8463e`). The run waited for its owner. On
14 December 2026 his words were relayed verbatim by the master session and written to `data/e1-grant.json` with the seal's hash
and where they came from, and committed before the run (`c9166f9`). The seal, the seeds and the kernels were not touched, and the
run script's requirement for a grant was not removed (it is a sealed file; removing it would break the seal that C1 and A1 were
run under).

`CLAIMS.md` still carries the status line it was sealed with ("the run waits for Simon's seal"). That line is superseded by this
file and by `data/run-e1.json`; editing it would break the seal, so it is left as it was.

## What this does not show
Made-up customers in a small, additive agent. A real adapter trained by gradient steps is not a sum and was not tested. Erasure
reaches the repository it is given, not copies, backups, source systems or provider logs. The checks, seeds and runs come from one
supplier.

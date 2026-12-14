**Live: https://sjgant80-hub.github.io/git-revert-for-ai/**

# AI Data Rights · Git Revert for AI

Where a customer's data went in an agent that keeps learning, what it influenced, and what happens when their rights change: version control, revert, attribution and erasure for the agent's learned state.

| Claim | Result |
| --- | --- |
| **C1** · revert restores the exact prior behaviour | see the live page: sealed, then run |
| **A1** · attribution pinpoints what an item changed | see the live page: sealed, then run |
| **E1** · an erased customer influences nothing | **PASS**, 4 of 4 erased customers proven (run 14 Dec, after its owner released it); see the live page |

Every number is a receipt on the live page, re-derivable in your browser. A claim is written, committed and pushed
before its run (the commit is the seal), and a failed claim stays on the page, in red.

E1 was run on 14 December 2026 from the sealed seed, after its owner released it (`data/e1-grant.json` holds his words and the seal's hash). Its result is `data/run-e1.json`; the sealed `CLAIMS.md` still carries the status line it was sealed with, which `RESULTS.md` supersedes.

```
node --test test/*.test.mjs     # the tests, the page build, the house standard
node scripts/make-page.mjs      # build index.html from page/ and the kernels
node scripts/seal.mjs           # freeze the kernels and the claims, before the runs
node scripts/run.mjs c1         # make a sealed run (refuses until the seal commit is on GitHub)
```

<details><summary>How it is built</summary>

Built from [the house standard](https://github.com/sjgant80-hub/house-standard). The three deltas are
`src/learned-checkpoint.mjs` (checkpoint, branch and revert the learned state), `src/attribution.mjs` (which rows and
adapter cells an item moved) and `src/erasure.mjs` (rebuild history without an entity; a hash-attested tombstone and a
re-derivation). `page/desk.mjs` is the page's data-rights desk (where a customer's data went; withdraw, correct, hold; a counted erasure plan that removes nothing). `src/synth.mjs` is a made-up agent and made-up customers, `src/run.mjs` the three runs, `src/claims.mjs`
the verdicts; `src/saving.mjs` is the page's cost line. Claims and their controls: [CLAIMS.md](CLAIMS.md).

Reused, byte for byte, in `vendor/organs`: the roll engine and its sealed contract (`roll.mjs`, `genome-spec.mjs`, from
house-standard at d75ace0), the immune kernel's escrow (`escrow.mjs`, sovereign-mind at 7d62fe0) and the assertion
store's wage parser (`cost.mjs`, assertion-store at 49f4796). Memory is verified-only, the assertion store's rule.

Every kernel and the desk are mutation-gated with [witness](https://github.com/sjgant80-hub/witness) v0.7: every mutant killed,
nothing baselined (counts in `data/gates.json`, re-checked in CI). WALKTHROUGH.md records the simulated buyer readers and what changed. `scripts/scale.mjs` measures ledger size and revert time into `data/scale.json`. The runs use made-up data only.

</details>

MIT licence, holder Simon Gant. Supplied by [AI Native Solutions](https://www.ai-nativesolutions.com). Powered by the
Konomi architecture, created by Thomas Frumkin.

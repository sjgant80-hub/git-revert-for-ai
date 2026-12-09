# Git Revert for AI: the claims, registered before the runs

This file is committed, with the seal (`SEAL.json`), before any run is made. The verdicts are worked out by
`src/claims.mjs` from the recorded runs, and the bars in that file are the bars below, word for word. A claim that
fails stays on the page, failed, in red. No bar is moved after a run, and no seed is chosen after a result: the seeds
are in `src/run.mjs` (`SEEDS`), which is sealed too. Practice runs, made while the kernels were built, used other seeds (4242,
4343 and some small ones); the sealed seeds (1209100, 1209200, 1209300) were not run before the seal.

## What is built, and what is reused

Reused, byte for byte, not rewritten (`vendor/organs`): the roll engine and its sealed contract (`roll.mjs`,
`genome-spec.mjs`, from house-standard at d75ace0), whose ledger rules and rollback this build's ledger follows and
checks with; and the immune kernel's escrow (`escrow.mjs`, from sovereign-mind at 7d62fe0), where a suspect source's
episodes wait. The verified-only memory rule is the assertion store's: a row that is not verified is kept, provisional,
and influences nothing.

Built here, and gated by mutation: `src/learned-checkpoint.mjs`, `src/attribution.mjs`, `src/erasure.mjs`; and the
made-up world and the runs they are judged on, `src/synth.mjs` and `src/run.mjs`.

The world is made up: an agent with four possible answers, a frozen base, a LoRA-style adapter (one sparse delta) and a
memory of verified rows, learning from made-up customers. No real customer data is used anywhere.

## The claims

**C1 · Revert restores the exact prior behaviour.** In each of 30 trials the agent learns X (new facts on six held
keys and adapter cells that move the novel held queries) and then two more things. Reverting to the checkpoint just
before X gives back the identical learned state (the same hash) and the identical answer on all 40 held queries, and
the ledger still verifies. **Control:** after X, at least 3 of the 40 held answers differ, in every trial, so the test
could have failed.

**A1 · Attribution pinpoints what an item changed.** Thirty items are planted among made-up episodes, each with adapter
cells that sit on cells other episodes already moved (the first taken back to exactly nothing). For each, attribution,
read off the two checkpoints either side of it and not off the item's own word, names exactly the memory rows and the
adapter cells it moved, with the amount each moved; the declared footprint agrees; and taking that one item out alone
moves only those rows and cells. **Control:** 60 unrelated ingested items each show only their own footprint and touch
no planted row; 20 items never ingested name nothing; 2 items held in escrow name nothing, and one, once released, is
named.

**E1 · An erased customer influences nothing.** *Sealed and pushed; the run waits for Simon's seal.* For each of 4
customers erased (two of them with an item waiting in escrow): no trace of the customer's name is left in the ledger,
the snapshots, the escrow or the tombstones; the tombstone verifies; the repository verifies; and the learned state is
exactly the state re-derived from the source with that customer left out, so the customer influences 0 memory rows, 0
adapter cells and 0 of the probe outputs. The proof is made again, after all four are erased one after another.
**Control:** 4 customers not erased still influence the outputs when re-derived without them; and the same proof refuses
8 naive erasures (4 that delete the rows and leave the adapter cells, 4 that clean the newest state and leave the
history). `scripts/run.mjs e1` refuses to run without `data/e1-grant.json`: Simon's own words, for this seal's hash.

## What is not claimed

These are runs on made-up data in a small made-up agent. They say the kernels do what they say on that world, in the
way a reader can check; they do not say how a production model or a real customer database behaves. Erasure reaches
what is in the repository: it cannot reach a copy somebody made outside it, or weights a base model was trained on
before. One sealed run is one sealed run.

# Simulated buyer walkthrough

**Limit, stated plainly: these readers are software personas, not real buyers.** Nothing below is a real buyer's view. Each had a
bounded window so none could hang. No persona output here is invented or edited for effect.

## Rounds one and two (earlier, on the page as it then stood): all three returned
A CTO and security officer, a CFO and a data-protection officer each read the full page text with every fold opened and the
output of every button. Round one found: erasure shown as delivered while unrun; a fine ceiling read as a saving; "runs in
minutes" against a calculator that assumed an hour; a calculator that hid its formula, wages and counts; unexplained jargon;
a ledger that detects but does not sign; nothing said about who may revert or erase; and the copies erasure cannot reach.
**Changed on the page:** "proven" no longer sits beside an unrun claim; the regulation is cited and not overstated; the
calculator shows its formula, occupations, a multiplier and a net; a glossary; the erasure scope, the personal-data status of
the tombstone, the unsigned ledger, who may revert, fit with real adapters, scale and failure modes are all stated. Round two
found the last overclaims (scope on the first screen, "self-checked", bare answers in the demo, a revert demo with no later
items) and they were fixed.

## Round three (14 December 2026, after the data-rights framing and the desk were added): all three returned
Three readers on a local model, each given a digest of the page (its default view, the rights table, the limits and what the
buttons showed) and a fixed window of 11 minutes. They returned in 628, 489 and 363 seconds. The machine was shared with other
work and the model ran on the processor, which is why a digest and not the whole page was used (fuller texts did not return within
their windows in earlier attempts: those attempts are not claimed). Their words, unedited:

### Data-protection officer of a retailer
STILL UNCLEAR:
- How the system handles large-scale erasures or multiple customer requests.
- The exact process for sealing and verifying erasure requests.
- The impact of the made-up agent on real-world performance.

DO NOT TRUST:
- The claim that the system is exact by design without independent validation.
- The assertion that sealed runs are not a discovery of exactness, given the limited testing scope.

NEEDED BEFORE YES:
- Independent testing of the system with real-world data.
- Clear documentation on how erasures are handled and verified in production environments.
- Assurance that the system can scale to handle multiple customer requests efficiently.

VERDICT: Proceed if X (X being the conditions that the system is independently validated and scaled for real-world use).

### Head of the AI platform at a retailer
STILL UNCLEAR: 
- How the system handles real-world data, not just made-up data.
- The exact process for sealing and pushing a claim.
- The impact of erasure on the learned state beyond the repository.

DO NOT TRUST: 
- "Exactness is hard" claim; the tests are not a discovery that exactness is achievable.
- Limited testing to one supplier for checks, seeds, and runs.

NEEDED BEFORE YES: 
- Real-world data testing.
- More detailed documentation on sealing and pushing claims.
- Independent verification of the erasure process.

VERDICT: Proceed if real-world data testing is conducted and passes, and if the sealing and pushing process is fully documented.

### Chief operating officer of a retailer
STILL UNCLEAR: 
- How the system handles real-world data versus the made-up agent.
- The exact process for sealing and verifying erasure requests.
- The impact of the adapter being a plain sum on real-world performance.

DO NOT TRUST: 
- "Exactness is hard" claim; the system has not been tested in a real-world scenario.
- "Not a discovery that exactness is hard" - this is not a well-established fact.

NEEDED BEFORE YES: 
- Real-world testing data to validate the system.
- A clear process for how sealed claims are verified and executed.
- Documentation on how the system handles data across different systems and backups.

VERDICT: Proceed if real-world testing data and verification processes are provided.

**What they agreed on, and what changed.** All three wanted real-world data and an independent check: the page already says
nothing real was tested and that the runs are the supplier's own, and now says it in the limits beside the buttons, with the
plain-sum caveat. Two misread "exactness is not a discovery" as a claim that exactness is hard: reworded so that exactness is
a property of the design, not a finding. All three asked how a claim is sealed and how an erasure request is verified: the
claims section now points to the blueprint, and the adoption plan has the erasure request end to end, including several in a
row. They read a digest, and they are small models: their questions are prompts to check, not findings about real buyers.

## Round four (14 December 2026, on a free cloud model): the whole page, seven readers
These readers were given the full text of the page, with every fold opened and what the buttons showed. It is public text only, and
it went to a free cloud model through the estate's own router, so it was fast and cost nothing. Each had a window of 170 seconds.
Six returned a clean answer in 12 to 22 seconds. The seventh, a security officer, returned its working notes instead of an answer, so
nothing is claimed from it. (A first pass the same afternoon, with a shorter limit on the reply, returned the models' working notes for
most readers and two timed out at 150 seconds; it is not claimed.) Their words, unedited:

### Data-protection officer of a retailer
STILL UNCLEAR:
- Data‑rights desk runs only on made‑up agents (section “The data‑rights desk”).
- Real‑world adapter behaviour not shown (section “A real adapter trained by gradient steps is not”).
- Erasure claim (E1) not executed yet (section “E1, erasure: the claim…”).
- Article 19 notifications not built (section “Tell everyone you passed it to”).
- Tombstone hash may be reverse‑engineered (section “The tombstone names the entity only by a sha‑256 commitment”).

OVERCLAIMED OR WRONG:
- “Exactness here is a property of the design, not a finding.” – claims exactness despite only synthetic tests.
- “The erasure claim is sealed and its run waits for its owner.” – implies erasure works, but claim not run.
- “Agent can keep learning from live work because lessons can be reversed.” – overstates; reversal only proven on fake data.
- “Product answers withdraw consent, correct fact, ask to be forgotten.” – mechanisms exist but real‑world proof missing.

MISSING:
- Integration steps for production agents.
- Proof that revert works with gradient‑trained adapters.
- Process for notifying recipients per Article 19.
- Guidance for handling multiple erasures in one rebuild.

TOO HARD TO FOLLOW:
- “Four checks, then chained. The parent is intact, the new state re‑derives from its episodes, outside checks agree.”
- “The adapter: each square is one number, for an answer (row) and a feature (column). moved by this customer's items moved only by others untouched.”
- “The ledger is a chain of checkpoints in the roll engine's own entry shape, each carrying the hash of the one before and of a snapshot of the state.”

VERDICT: The product provides mechanisms for consent withdrawal, fact correction, and erasure, but its real‑world effectiveness on production models is unproven and requires integration.

### Head of the AI platform at a retailer
STILL UNCLEAR:
- "What it is" section lacks real‑world adapter details.
- Ledger diagram in "How it works" is abstract and unlabeled.
- cust‑0001 desk demo doesn’t map to our CRM data.
- Week 0‑4 adoption plan missing concrete tasks.
- Cost calculator hides wage and incident assumptions.

OVERCLAIMED OR WRONG:
- “Revert restores exact prior behaviour 30 of 30 trials” – only proven on toy agent, not real gradient model.
- “Two claims passed, self‑checked” – checks are self‑contained, not independent verification.
- “Cost saving is invented” yet brochure cites $22,300 based on untested assumptions.
- “Erasure claim sealed, waiting for Simon’s seal” suggests readiness, but run not executed on real data.

MISSING:
- No guidance for real LoRA adapters and source removal without retraining.
- No integration steps for existing model registries, backups, or source systems.
- No details on escrow suspicion detector configuration and verdict supply.
- No storage growth or cost estimates for production snapshot scale.

TOO HARD TO FOLLOW:
- “How it works” diagram uses unlabeled boxes and a dashed arc, confusing flow.
- Claims section mixes bar descriptions and trial numbers without clear table layout.
- Desk output for cust‑0001 includes dense grid and cryptic references, hard to parse.

VERDICT: Do not pilot; prototype unproven and missing critical details.

### Chief operating officer of a retailer
STILL UNCLEAR:
- Under the summary line “2 claims passed, self‑checked · 0 failed and kept · 1 sealed, waiting”: unclear what “self‑checked” means for our audit.
- In the “What it is” section: unclear how revert, attribution, and erasure map to our business processes (withdraw consent, correct fact, forget me).
- In the cost calculator: unclear whether the assumed incident frequencies (4 bad episodes per year) apply to our operation.
- In the adoption plan: unclear what legal sign‑off “Agree the data‑processing terms per deployment” requires.
- In the “E1 sealed, waiting for Simon’s seal” note: unclear what delay this introduces before we can use erasure.

OVERCLAIMED OR WRONG:
- “30 of 30 trials restored the exact state and all 40 held answers” – overclaimed because tests were on made‑up data, not a real production model.
- “Two claims passed, self‑checked” – overclaimed; self‑checked means the vendor verified, not an independent audit.
- “The cost line shows $19,685 net savings” – overclaimed; it assumes specific incident counts and wages that may not match our reality.
- “Erasure reaches what is in the repository” – wrong; it cannot delete copies, backups, or source systems, leaving personal data elsewhere.

MISSING:
- No details on integration effort with our existing AI model (e.g., adapter architecture differences).
- No storage growth estimate (storage grows with the square of episodes) and whether it fits our budget.
- No SLA or support commitment from the vendor beyond the MIT license.
- No guidance on handling data outside the repository (CRM, backups, provider logs).

TOO HARD TO FOLLOW:
- “Memory rows plus a sparse adapter delta. A row no outside check has verified influences nothing.” – confusing for non‑technical staff.
- “The bars and controls, word for word” – unclear what the bars represent in the claims.
- “Each button runs the real kernels on a made‑up agent of eight customers.” – unclear why a made‑up agent matters for our decision.

VERDICT:
Do not approve pilot until missing integration, cost, and support details are provided.

### CFO of a retailer
STILL UNCLEAR:
- Cost savings rely on assumed incident frequency and wage multipliers (Cost line section).
- Real‑world adapter behavior not demonstrated; only additive mock adapter tested (Adapter description).
- E1 erasure claim not executed; its run waits for owner (E1 claim status).
- GDPR fine ceiling cited but applicability to retailer not confirmed (CFO risk section).
- Integration effort and license costs omitted from cost line (Cost line footnote).

OVERCLAIMED OR WRONG:
- “30 of 30 trials restored the exact state” – only on made‑up data, not a real model (C1 claim).
- “Erasure reaches what is in the repository” – ignores backups, source systems, and pre‑trained weights (Erasure limitations).
- “No licence fee (MIT)” – integration, support, and deployment services are not free (Cost line footnote).
- “The detector for a poisoned source is not here” – implies escrow handles suspicion, but detection logic is external and unproven (Escrow description).

MISSING:
- Detailed breakdown of storage growth in production (Scale section).
- Evidence of revert speed for large episode counts (Revert performance).
- Comparison with current manual erasure process cost (Cost line comparison missing).
- Legal counsel confirmation of GDPR fine applicability (Risk section).

TOO HARD TO FOLLOW:
- “The ledger is a chain of checkpoints” – diagram not shown, making flow unclear (How it works diagram).
- “Adapter cells moved only by others untouched” – grid legend confusing (Desk Where output).
- “Sealed runs re‑derived here” – unclear how re‑run matches original without seed exposure (Sealed runs description).

VERDICT:
Cost case is speculative; risk case is partially validated but limited to mock environment.

### Inspector at a data-protection authority
STILL UNCLEAR:
- Under “What it is” – unclear whether the demo agent represents a real production model.
- In the claims table – unclear why E1 is shown as “sealed, waiting” while C1 and A1 are “passed”.
- In the “How it works” diagram – unclear how the outside check integrates with real data pipelines.
- In the “Erasure” description – unclear what happens to data copied outside the repository.
- In the cost calculator – unclear how the assumed frequencies were derived.

OVERCLAIMED OR WRONG:
- “Exactness here is a property of the design, not a finding.” – claims exactness proven, but only on made‑up data.
- “Erasure reaches what is in the repository.” – ignores copies, backups, and pre‑trained model weights.
- “Two claims passed, self‑checked.” – E1 has not been run; it is sealed and waiting.
- “The adapter here is a plain sum… removing a customer works for real models.” – real adapters are not additive, so the claim is unsupported.

MISSING:
- No disclosure of how to handle data in external systems (e.g., CRM, logs).
- No description of integration steps for a production model with gradient‑trained adapters.
- No explanation of how to verify the outside check’s correctness or audit it.
- No mention of retention policy for tombstones or who holds the original customer identifier.

TOO HARD TO FOLLOW:
- “The ledger is a chain of checkpoints… each carrying the hash of the one before and of a snapshot of the state.”
- “Revert reads an earlier snapshot back and checks its hash is the one the ledger names; it does not subtract.”
- “The adapter: each square is one number, for an answer (row) and a feature (column). moved by this customer's items moved only by others untouched”

VERDICT:
The page overpromises real‑world applicability and omits critical operational details.

### Customer-support team lead, not technical
STILL UNCLEAR:
- In “What it is”: the sentence about the agent keeping “mistakes and personal data too.”
- In “Where it went”: “memory rows and adapter cells it moved” (unclear).
- In “The result”: “22 or more of 40 → 30 of 30 held answers X changed” (confusing).
- In “The claims, written down first”: the bar/control descriptions for C1, A1, E1 (dense).
- In “Five steps”: “Press ‘Learn X, then revert it’” (what is X?).

OVERCLAIMED OR WRONG:
- Quote “Two claims passed, self‑checked · 0 failed and kept · 1 sealed, waiting” – overclaimed because it claims no failures, yet the third claim is still pending, not proven failed.
- Quote “The cost saving is invented.” – wrong because they provide a calculator based on real wage data.
- Quote “The adapter here is a plain sum. A real adapter trained by gradient steps is not” – overclaimed by suggesting the tool works for real adapters when it only works for this simplified model.
- Quote “Exactness here is a property of the design, not a finding.” – misleading because they present test results as evidence of exactness.

MISSING:
- A one‑sentence plain summary of what the product does for a business.
- Definition of what a “customer” represents in the demo (mock ID).
- Simple description of the data‑rights desk UI functionality.
- Any licence fee or ongoing cost beyond the calculator.

TOO HARD TO FOLLOW:
- Quote “adapter cells moved only by others untouched” – jargon.
- Quote “The ledger’s rules and rollback (verifyLedger, head, rollback) over the sealed canonical form.” – jargon.
- Quote “The bars and controls, word for word” – vague technical phrase.

VERDICT: The page is packed with technical detail and hard for a non‑expert to follow, but the core promise of reversible AI learning is clear.

**What they agreed on, and what changed.** Every reader said the proof is on made-up data and an unrun erasure: the page already says
so, and now says it in plain words at the top and beside the buttons. Several could not follow the first receipt ("22 or more of 40 to
30 of 30"), the line "2 claims passed, self-checked, 0 failed", "point at a face", "adapter cells moved only by others untouched" and
"the bars and controls": each is reworded, and the receipt is now a sentence. The non-technical reader wanted one plain sentence and to
know what X and a customer are in the demo: both added. Readers asked for integration steps, storage growth and revert speed: the page
now shows the code an agent calls, and a measured table (data/scale.json, scripts/scale.mjs) of ledger size and revert time: a ledger
of 213 learning steps is 12.6 megabytes and takes about 6 seconds to revert on a shared machine. They asked how it compares with deletion
in vector stores, model registries and the regulator's guidance: a table of those pages, as read on 14 December (one address, the EDPB
opinion, returned an error and is not relied on). Cost, support and legal terms are agreed per deployment, and the page says so. The page
also gained a skip link, a main landmark and column headers; an automated contrast check over every text element found no failures. These
are small models in a hurry, and some of what they call overclaimed quotes the page's own limits: their points are prompts to check.

## The builder's own cold read, every control pressed in a real browser (desktop and phone width)
Found and fixed: a heading left open so that it swallowed the paragraphs after it; receipt numbers overflowing their tiles on
a phone; a recorded run served from a stale cache; the revert label overlapping its arc in the diagram. Still open, and said
on the page: nothing has been tested on a real, non-additive adapter or at scale; the erasure run waits for its owner; there
is no independent re-run; price, service levels and data-processing terms are agreed per deployment.

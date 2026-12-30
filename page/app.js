// app.js — the page. The kernels above it are this build's gated code, inlined byte for byte; the house kit draws.
// Every verdict it writes is worked out here from the recorded runs (data/run-*.json) by src/claims.mjs, and every
// button runs the same kernels the sealed runs used. With no run on file, a claim says "sealing now".
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p, { cache: 'no-cache' }); return r.ok ? await r.json() : null; } catch { return null; } };
const getText = async (p) => { try { const r = await fetch(p, { cache: 'no-cache' }); return r.ok ? await r.text() : null; } catch { return null; } };
const SEALING = '<span class="tag gd">sealing now</span>';
const WAITING = '<span class="tag gd">sealed · waiting for Simon\'s seal</span>';
const PARTS = ['c1', 'a1', 'e1'];
const SCOPE = { E1: 'Scope: the repository passed in; the name as written. Not outputs, logs, copies or other stores.' };
const LABELS = { c1: 'trials in which the revert gave back the exact state and every held answer. Learning X had changed 22 to 32 of the 40 answers.', a1: 'planted items, then those whose rows and adapter cells attribution named exactly (a consistency check of the ledger)', e1: 'probe outputs the erased customers influenced, before and after the erasure' };
const S = { scale: null, run: { c1: null, a1: null, e1: null }, gates: null, wages: {}, crystal: null };
const bind = (key, text) => { for (const e of document.querySelectorAll(`[data-bind="${key}"]`)) e.textContent = text; };
const money = (cents) => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const hours = (minutes) => `${(minutes / 60).toLocaleString('en-US', { maximumFractionDigits: 1 })} hours`;

function render() {
  const v = CLAIMS.verdicts(S.run), rc = CLAIMS.receipts(S.run), present = PARTS.filter((p) => S.run[p]);
  const waiting = S.run.e1 ? '' : `<div class="stat reveal"><div class="n" style="font-size:clamp(18px,5.2cqi,38px)"><span class="wait">waiting</span></div><div class="lab">E1, erasure: the claim, its bar and its control are sealed and pushed. The run waits for its owner. ${WAITING}</div><a class="src" href="https://github.com/sjgant80-hub/git-revert-for-ai/blob/main/CLAIMS.md">the sealed claim ↗</a></div>`;
  $('receipts').innerHTML = rc.length
    ? rc.map((r, i) => `<div class="stat reveal"><div class="n" style="font-size:clamp(18px,5.2cqi,38px)">${present[i] === 'c1' ? '' : `<span class="was">${esc(r.was)}</span><span class="arrow">→</span>`}<span class="now">${esc(r.now)}</span></div><div class="lab">${esc(LABELS[present[i]] || r.label)}</div><a class="src" href="data/run-${present[i]}.json">receipt: the recorded ${present[i].toUpperCase()} run ↗</a></div>`).join('') + waiting
    : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The first sealed run. ${SEALING}</div></div>${waiting}`;
  $('claimStack').innerHTML = v.map((x) => `<div class="srow ${x.pass === false ? 'red' : x.pass === null ? 'gold' : ''}"><div class="d">${x.id}</div><div class="nm"><b>${esc(x.name)}</b><span>${esc(x.result)}</span>${x.pass === true ? '<span class="tag cy">pass</span>' : x.pass === false ? '<span class="tag rd">fail · kept</span>' : WAITING}</div></div>`).join('');
  $('bars').innerHTML = `<details class="honest"><summary>The pass marks and controls, word for word</summary><div class="in">${v.map((x) => `<p><b>${x.id} · ${esc(x.name)}.</b> Bar: ${esc(x.bar)}.${SCOPE[x.id] ? ' ' + esc(SCOPE[x.id]) : ''}</p>`).join('')}</div></details>`;
  const n = (p) => v.filter((x) => x.pass === p).length;
  $('facet').innerHTML = 'Each lit face is a tested claim · point at one';
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (v[i] ? (v[i].pass === true ? 1 : v[i].pass === false ? 3 : 2) : 0)));
  const g = S.gates;
  bind('gateKilled', g ? String(g.killed) : '0'); bind('gateTotal', g ? String(g.total) : '0'); bind('gateFiles', g ? String(Object.keys(g.files).length) : '0');
  trace();
  const c = S.run.c1 && S.run.c1.trials && S.run.c1.trials[0];
  $('ledgerDiagram').innerHTML = c && c.ledger && c.versions ? ledgerSvg(c) : 'Drawn from the recorded run when it is on file.';
}

// the trace: trial 0 of the recorded C1 run, and the first planted item of the recorded A1 run, as they were recorded
function trace() {
  const c = S.run.c1 && S.run.c1.trials && S.run.c1.trials[0], a = S.run.a1 && S.run.a1.planted && S.run.a1.planted[0], out = [];
  if (c) {
    const word = { a: 'adopted', h: 'hibernated', s: 'seed' };
    out.push(`<p><b>C1, trial 0</b> (seed ${esc(c.seed)}). The last six checkpoints of the ledger, then the revert to just before <code>learn-x</code>:</p><table><tr><th scope="col">Entry</th><th scope="col">Verdict</th><th scope="col">Episode</th></tr>${c.ledger.map((e, i) => `<tr><td>${i + 1}</td><td>${esc(word[e[0]] || e[0])}</td><td><code>${esc(e.slice(2))}</code></td></tr>`).join('')}</table>`);
    out.push(`<p>The state before X was <code>${esc(c.versions.before)}</code>; after X and two more things, <code>${esc(c.versions.afterX)}</code>; after the revert, <code>${esc(c.versions.reverted)}</code>. ${c.stateSame ? 'The last is the first.' : 'The last is not the first.'} ${esc(c.restored)} of ${esc(c.held)} held answers came back; X had changed ${esc(c.differAfterX)} of them; ${esc(c.dropped)} episodes were dropped by the revert.</p>`);
  }
  if (a) {
    const cells = a.named.cells.map((x) => `<code>${esc(x.t)}[${esc(x.i)}]</code> by ${x.by > 0 ? '+' : '−'}${Math.abs(x.by)}`).join(', ');
    out.push(`<p><b>A1, planted item <code>${esc(a.id)}</code></b>. Attribution, read off the two checkpoints around it, names rows ${a.named.rows.map((r) => `<code>${esc(r)}</code>`).join(', ')} and cells ${cells}. Taking it out alone moved ${a.targeted ? 'only those' : 'more than those'}. ${esc(a.overlaps)} later items touched the same ground.</p>`);
  }
  const e = S.run.e1 && S.run.e1.people && S.run.e1.people[0];
  if (e) out.push(`<p><b>E1, erased customer ${esc(e.entity)}</b> (the first of four, seed ${esc(S.run.e1.seed)}). Their name was written ${esc(e.tracesBefore)} times in the repository; after the erasure, ${esc(e.tracesAfter)}. The rebuild removed ${esc(e.removed.episodes)} items, ${esc(e.removed.entries)} ledger entries and ${esc(e.removed.snapshots)} snapshots; the tombstone is <code>${esc(e.tombstone)}</code>. Re-derived without them, the state is the same: ${esc(e.influenceAfter.rows)} rows, ${esc(e.influenceAfter.cells)} cells and ${esc(e.influenceAfter.outputs)} test answers differ (before, ${esc(e.outputsBefore)} answers depended on them). A naive eraser that left their adapter cells still moved ${esc(S.run.e1.naive[0].left.outputs)} answers, and was refused.</p>`);
  else out.push('<p><b>E1</b> has no record on file.</p>');
  $('trace').innerHTML = c || a ? out.join('') : 'The recorded runs are read when this page opens.';
}

// ── the buttons ─────────────────────────────────────────────────────────────────────────────────────────────────
const tick = (ok) => (ok ? '<span class="tick">✓</span>' : '<span class="cross">✗</span>');
async function tryRevert() {
  const out = $('tryOut');
  out.textContent = 'Learning…';
  const w = SYNTH.makeWorld(7, 6), facts = {}, deps = { check: SYNTH.check(facts) };
  const start = await RUN.build(w.episodes, deps), held = SYNTH.heldSet(11, 40), at0 = CHECKPOINT.latest(start.repo);
  const before = held.map((q) => SYNTH.behave(at0.state, q)), x = RUN.makeX(held, before, facts);
  const learned = await RUN.build([x, ...SYNTH.makeWorld(7005, 1, 'later').episodes.slice(0, 2)], deps, start.repo), now = CHECKPOINT.latest(learned.repo);
  const after = held.map((q) => SYNTH.behave(now.state, q)), rev = await CHECKPOINT.revertBefore(learned.repo, 'learn-x');
  const back = CHECKPOINT.latest(rev.repo), reverted = held.map((q) => SYNTH.behave(back.state, q));
  const changed = held.filter((q, i) => after[i] !== before[i]).length, same = held.filter((q, i) => reverted[i] === before[i]).length;
  const rows = held.map((q, i) => ({ q, i })).filter(({ i }) => after[i] !== before[i]).slice(0, 6);
  out.innerHTML = `${start.adopted} episodes learned, then <code>learn-x</code> and two more. Held-out questions: ${held.length}, each with four possible answers numbered 0 to 3.<br>`
    + `<b>X changed ${changed} of ${held.length} answers.</b> After the revert, <b>${same} of ${held.length}</b> match what they were ${tick(same === held.length)}<br>`
    + `state before X <code>${esc(at0.version.slice(0, 12))}</code> · after X <code>${esc(now.version.slice(0, 12))}</code> · reverted <code>${esc(back.version.slice(0, 12))}</code> ${tick(back.version === at0.version)}<br>`
    + `ledger verifies after the revert ${tick((await CHECKPOINT.verifyRepo(rev.repo)).ok)}<br><br>`
    + `Answers, for six of the questions X changed (question · answer before · after X and two more · after the revert). What must hold is that the revert gives back the old answer, not which answer is right:<br>${rows.map(({ q, i }) => `<code>${esc(q.key)}</code>  ${before[i]} → ${after[i]} → ${reverted[i]}`).join('<br>')}`;
}
async function tryAttribute() {
  const out = $('tryOut');
  out.textContent = 'Planting an item…';
  const w = SYNTH.makeWorld(21, 8), facts = {}, deps = { check: SYNTH.check(facts) }, next = SYNTH.rng(5);
  let repo = (await RUN.build(w.episodes.slice(0, 12), deps)).repo;
  const item = RUN.plant(next, CHECKPOINT.latest(repo).state, 'plant-demo', facts);
  repo = (await RUN.build([item], deps, repo)).repo;
  repo = (await RUN.build(w.episodes.slice(12), deps, repo)).repo;
  const a = ATTRIBUTION.attribute(repo, 'plant-demo'), t = ATTRIBUTION.targeted(repo, 'plant-demo');
  const d = ATTRIBUTION.diff(CHECKPOINT.latest(repo).state, t.state), fp = ATTRIBUTION.footprint(item);
  const cells = (xs) => xs.map((x) => `<code>${esc(x.t)}[${esc(x.i)}]</code> ${x.by > 0 ? '+' : '−'}${Math.abs(x.by)}`).join(', ');
  out.innerHTML = `Item <code>plant-demo</code>, among ${w.episodes.length} others. It touches cells that earlier items moved, and later items touch them too.<br>`
    + `<b>Attribution names</b> (from the two snapshots around the item) rows ${a.rows.map((r) => `<code>${esc(r)}</code>`).join(', ')} and cells ${cells(a.cells)}<br>`
    + `the item's own account of what it moved agrees ${tick(a.exact)} (a cross-check, not the source) · ${a.overlaps.length} later ${a.overlaps.length === 1 ? 'item' : 'items'} touched the same ground<br>`
    + `taking it out alone moves ${d.rows.length} rows and ${d.cells.length} cells, which are exactly those ${tick(JSON.stringify(d.rows.map((r) => r.id)) === JSON.stringify(fp.rows) && d.cells.length === fp.cells.length)}`;
}
function rejudge() {
  const again = CLAIMS.verdicts(S.run);
  $('rejudgeOut').innerHTML = `<b>Judged again here.</b><br>${again.map((v) => `${v.id} ${v.pass === true ? 'pass ' + tick(true) : v.pass === false ? 'FAIL ' + tick(false) : 'sealed, waiting'} · ${esc(v.result)}`).join('<br>')}`;
}
async function rerun() {
  const out = $('rejudgeOut'), lines = [];
  for (const [p, make] of [['c1', () => RUN.runC1(RUN.SEEDS.c1, 30)], ['a1', () => RUN.runA1(RUN.SEEDS.a1, 30)], ['e1', () => RUN.runE1(RUN.SEEDS.e1)]]) {
    if (!S.run[p]) { lines.push(`${p.toUpperCase()}: no recorded run to compare with`); continue; }
    out.innerHTML = `Making the ${p.toUpperCase()} run again from its seed (about half a minute each)…<br>${lines.join('<br>')}`;
    const made = await make(), kept = { ...S.run[p] };
    delete kept.seal; delete kept.sealCommit;
    const ok = GENOME.canon(made) === GENOME.canon(kept);
    lines.push(`${p.toUpperCase()}: ${ok ? 'identical to the recorded run, byte for byte' : 'DIFFERS from the recorded run'} ${tick(ok)}`);
  }
  out.innerHTML = `<b>Made again in this tab.</b><br>${lines.join('<br>')}`;
}

// ── the cost line: published wages, assumed counts ──────────────────────────────────────────────────────────────
function calc() {
  const num = (id, d) => { const e = document.getElementById(id); return e && e.value !== '' && Number(e.value) >= 0 ? Number(e.value) : d; };
  const mult = num('c-multiplier', 1), runHours = num('c-runHours', 40);
  const rows = SAVING.LINES.map((l) => {
    const get = (k) => { const e = document.getElementById(`c-${l.id}-${k}`); return e && e.value !== '' ? Number(e.value) : l[k]; };
    const n = { perYear: get('perYear'), handMinutes: get('handMinutes'), toolMinutes: get('toolMinutes') };
    return { l, n, saved: SAVING.saving(S.wages[l.staff], n) };
  });
  const sum = SAVING.total(rows.map((r) => r.saved).filter(Boolean));
  const loaded = sum ? Math.round(sum.cents * mult) : 0, own = S.wages['software-developers'] ? Math.round(runHours * S.wages['software-developers'].cents) : 0;
  $('calcOut').innerHTML = rows.map((r) => `${esc(r.l.job)}: ${esc(r.n.perYear)} a year, ${esc(r.n.handMinutes)} minutes by hand against ${esc(r.n.toolMinutes)} with it: ${r.saved ? `${hours(r.saved.minutes)} saved, ${money(r.saved.cents)}` : 'check the numbers'}`).join('<br>') + `<br><b>By hand versus with it, over a year of those jobs at the counts above: ${sum ? `${hours(sum.minutes)} saved, ${money(loaded)} at a multiplier of ${esc(mult)}` : '—'}.</b><br>Less your own running cost (${esc(runHours)} hours of a software developer's time, ${money(own)}): <b>${sum ? `${money(loaded - own)} net` : '—'}</b>. Every count here is an assumption you can change.`;
}
async function loadCalc() {
  for (const l of SAVING.LINES) { const t = await getText(`costs/bls-oews-${l.staff}.json`); S.wages[l.staff] = t ? COST.wageOf(t) : null; }
  const ok = SAVING.LINES.every((l) => S.wages[l.staff]);
  $('calc').innerHTML = ok
    ? `<span class="h">Job (staff, median hourly wage)</span><span class="h">Times a year</span><span class="h">Minutes by hand</span><span class="h">Minutes with it</span>` + SAVING.LINES.map((l) => `<span>${esc(l.job)} (${esc(l.staff.replace('-', ' '))}, $${(S.wages[l.staff].cents / 100).toFixed(2)} an hour, ${esc(S.wages[l.staff].year)})</span><input id="c-${l.id}-perYear" type="number" min="0" value="${l.perYear}" aria-label="${esc(l.job)}: times a year"><input id="c-${l.id}-handMinutes" type="number" min="0" value="${l.handMinutes}" aria-label="${esc(l.job)}: minutes by hand"><input id="c-${l.id}-toolMinutes" type="number" min="0" value="${l.toolMinutes}" aria-label="${esc(l.job)}: minutes with it">`).join('') + `<span>Multiplier for benefits and overhead (1 = the wage alone)</span><input id="c-multiplier" type="number" min="0" step="0.1" value="1" aria-label="Multiplier for benefits and overhead"><span></span><span></span><span>Your own running cost: staff hours a year to run drills and keep the checker</span><input id="c-runHours" type="number" min="0" value="40" aria-label="Staff hours a year to run it"><span></span><span></span>`
    : 'The wage snapshots could not be read.';
  if (ok) calc();
}

// the ledger of the recorded trial 0: the last six checkpoints, their real state hashes, and the revert arc
function ledgerSvg(c) {
  const e = c.ledger, n = e.length, bw = 124, gap = n > 1 ? (880 - 28 - n * bw) / (n - 1) : 0, y = 46, X = (i) => Math.round(14 + i * (bw + gap));
  const word = { a: 'adopted', h: 'held', s: 'seed' }, xi = e.findIndex((s) => s.endsWith('learn-x')), V = c.versions;
  const box = (s, i) => { const hot = i === xi, x = X(i); return `<rect x="${x}" y="${y}" width="${bw}" height="52" rx="10" fill="#06111b" stroke="${hot ? '#ffcf6a' : '#1a2c3f'}"/><text x="${x + bw / 2}" y="${y + 22}" text-anchor="middle" fill="${hot ? '#ffcf6a' : '#c9d6e2'}">${esc(s.slice(2))}</text><text x="${x + bw / 2}" y="${y + 40}" text-anchor="middle" fill="#7d93a8" font-size="10.5">${esc(word[s[0]] || s[0])}</text>`; };
  const arrows = e.slice(1).map((s, i) => `<path d="M${X(i) + bw} ${y + 26} H${X(i + 1)}" stroke="#49e8c8" fill="none" stroke-width="1.5"/>`).join('');
  const same = V.reverted === V.before, from = X(n - 1) + bw / 2, to = X(Math.max(xi - 1, 0)) + bw / 2, col = same ? '#49e8c8' : '#ff6b6b';
  const arc = xi > 0 ? `<path d="M${from} ${y + 76} C${from} ${y + 150} ${to} ${y + 150} ${to} ${y + 78}" stroke="${col}" fill="none" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${Math.round((from + to) / 2)}" y="${y + 156}" text-anchor="middle" fill="${col}">revert to before learn-x: ${esc(V.reverted)} ${same ? '= the state before X' : 'is NOT the state before X'}</text>` : '';
  const hash = (i, h, fill) => `<text x="${X(i) + bw / 2}" y="${y + 70}" text-anchor="middle" fill="${fill}" font-size="10.5">state ${esc(h)}</text>`;
  return `<svg class="diagram" viewBox="0 0 880 214" role="img" aria-label="The last six checkpoints of a recorded trial, with their state hashes, and an arc reverting to the checkpoint before X; the hash it returns to is the one before X."><g font-family="JetBrains Mono, monospace" font-size="12">${e.map(box).join('')}${arrows}${xi > 0 ? hash(xi - 1, V.before, '#c9d6e2') : ''}${hash(n - 1, V.afterX, '#ffcf6a')}${arc}</g></svg>`;
}

// ── the data-rights desk: the page's second glass ───────────────────────────────────────────────────────────────
const who = () => $('deskWho').value;
const deskOf = async () => { if (!S.desk) S.desk = await DESK.openDesk(21, 8); return S.desk; };
function gridSvg(g) {
  const cw = 24, gap = 3, left = 62, top = 20, strength = (by) => (0.4 + (Math.min(Math.abs(by), 12) / 12) * 0.6).toFixed(2);
  const cells = g.map((row, l) => row.map((c, f) => `<rect x="${left + f * (cw + gap)}" y="${top + l * (cw + gap)}" width="${cw}" height="${cw}" rx="5" fill="${c.touched ? '#49e8c8' : c.now !== 0 ? '#3a5168' : '#0b1824'}" fill-opacity="${c.touched ? strength(c.by) : 1}" stroke="#1a2c3f"><title>answer ${l}, feature ${f}: value now ${c.now}; this customer moved it by ${c.by}</title></rect>`).join('')).join('');
  const rows = g.map((row, l) => `<text x="${left - 8}" y="${top + l * (cw + gap) + 17}" text-anchor="end" fill="#7d93a8">answer ${l}</text>`).join('');
  const cols = g[0].map((c, f) => (f % 4 === 0 ? `<text x="${left + f * (cw + gap) + 12}" y="12" text-anchor="middle" fill="#7d93a8">${f}</text>` : '')).join('');
  return `<svg viewBox="0 0 ${left + 24 * (cw + gap)} ${top + 4 * (cw + gap) + 4}" role="img" aria-label="The adapter: four answers by twenty-four features. Cells this customer's items moved are bright; cells only others moved are grey."><g font-family="JetBrains Mono, monospace" font-size="10.5">${rows}${cols}${cells}</g></svg>`;
}
const chg = (n, total) => `${n} of ${total} test answers ${n === 1 ? 'changes' : 'change'}`;
const pl = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const kv = (pairs) => `<div class="kv">${pairs.map(([n, l]) => `<div><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
async function desk(fn) {
  const out = $('deskOut');
  out.textContent = 'Working…';
  try { await fn(await deskOf(), who(), out); } catch (e) { out.textContent = 'The desk could not run here: ' + (e && e.message ? e.message : 'unknown error'); }
}
const deskWhere = () => desk(async (d, e, out) => {
  const w = DESK.whereItWent(d, e);
  $('deskGrid').innerHTML = gridSvg(w.grid);
  out.innerHTML = `<b>${esc(e)}</b> taught the agent through ${w.episodes.length} items.` + kv([[w.rows.total, `memory rows (${w.rows.verified} verified; the rest are kept but influence nothing)`], [w.cells, 'adapter cells moved'], [`${w.outputs} of ${w.probes}`, 'test answers they influence'], [w.laterItems, 'later items from others touched the same cells']]) + `Because later items sit on the same cells, a bare delete of this customer's rows would not be clean.`;
});
const deskWithdraw = () => desk(async (d, e, out) => {
  const w = DESK.withdraw(d, e);
  $('deskGrid').innerHTML = '';
  out.innerHTML = `<b>Consent withdrawn for ${esc(w.episode)}</b>, the one of ${esc(e)}'s ${w.sources} sources that moves the most answers. It comes out alone: ${pl(w.rows, 'row')} and ${pl(w.cells, 'adapter cell')}, exactly its own footprint ${tick(w.exact)}. ${w.kept} of ${w.was} items stay, and ${chg(w.outputs, d.probes.length)}.`;
});
const deskCorrect = () => desk(async (d, e, out) => {
  const c = DESK.correct(d, e);
  $('deskGrid').innerHTML = '';
  out.innerHTML = `<b>A fact corrected.</b> The item ${esc(c.episode)} said <code>${esc(c.key)}</code> was ${c.from}. The wrong item comes out, and the right one (now ${c.to}) goes in through the same checks and passes the outside check ${tick(c.passes)}. ${c.kept} items are kept, and ${chg(c.outputs, d.probes.length)}.`;
});
const deskHold = () => desk(async (d, e, out) => {
  const h = await DESK.hold(d, e);
  $('deskGrid').innerHTML = '';
  out.innerHTML = `<b>A new source for ${esc(e)}</b> (a fact on <code>${esc(h.key)}</code>) is held in escrow ${tick(h.held)}. While held it changes <b>${pl(h.whileHeld, 'answer')}</b>. On release it changes <b>${h.afterRelease}</b>. The ledger records ${h.entries.map(esc).join(' then ')}.`;
});
const deskPlan = () => desk(async (d, e, out) => {
  const p = await DESK.planErase(d, e);
  $('deskGrid').innerHTML = '';
  out.innerHTML = `<b>If ${esc(e)} asked to be erased</b>, the rebuild would remove ${p.episodes} items, ${p.entries} ledger entries and ${p.snapshots} snapshots, and leave the name written nowhere (it is written ${pl(p.traces, 'time')} today). ${p.rows} rows, ${p.cells} cells and ${pl(p.outputs, 'test answer')} depend on them now.<br><span class="tag gd">plan only · nothing was removed</span> The sealed erasure run (E1) is under The result: this desk plans and never erases.`;
});

// the measured size of the ledger and the time to revert (data/scale.json: sizes exact, times one run on a shared machine)
function scaleTable() {
  const s = S.scale, mb = (b) => (b / 1e6 >= 10 ? (b / 1e6).toFixed(0) : (b / 1e6).toFixed(1)) + ' MB';
  $('scale').innerHTML = s && s.rows ? 'A whole snapshot is kept for every learning step, so the ledger grows with the square of the steps: ' + s.rows.map((r) => `${r.episodes} steps, ${mb(r.bytes)}, revert ${(r.revertMs / 1000).toFixed(1)} s`).join('; ') + '. Sizes are exact for the seeded made-up world; times are one run on a shared machine, indicative only. Attributing one item took under 30 ms throughout. A production build would store differences.' : 'The size of the ledger and the time to revert are measured when this page opens.';
}

const ready = (async () => {
  const published = await getJSON('data/published.json');
  for (const p of PARTS) S.run[p] = published && Array.isArray(published.parts) && published.parts.includes(p) ? await getJSON(`data/run-${p}.json`) : null;   // asked for only when it is on file
  S.gates = await getJSON('data/gates.json');
  S.scale = await getJSON('data/scale.json');
  render();
  scaleTable();
  await loadCalc();
  $('saveResult').addEventListener('click', saveResult);
  $('tryRevert').addEventListener('click', tryRevert);
  $('tryAttribute').addEventListener('click', tryAttribute);
  $('rejudge').addEventListener('click', rejudge);
  $('rerun').addEventListener('click', rerun);
  $('deskWhere').addEventListener('click', deskWhere);
  $('deskWithdraw').addEventListener('click', deskWithdraw);
  $('deskCorrect').addEventListener('click', deskCorrect);
  $('deskHold').addEventListener('click', deskHold);
  $('deskPlan').addEventListener('click', deskPlan);
  $('calc').addEventListener('input', calc);
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const v = CLAIMS.verdicts(S.run)[i]; if (v) $('facet').innerHTML = `<b>${v.id} ${esc(v.name)}</b> · ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL, kept' : 'sealed, waiting'} · ${esc(v.result)}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, render, rejudge, tryRevert, tryAttribute, rerun, deskWhere, deskWithdraw, deskCorrect, deskHold, deskPlan };

// save what is on the glass, as it stands: every answer, and what the visitor typed
function saveResult() {
  const lines = [document.title, location.href.split('#')[0], new Date().toISOString(), ''];
  for (const g of document.querySelectorAll('.glass')) {
    lines.push(g.innerText.trim());
    for (const el of g.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=password]),select,textarea')) if (el.value) lines.push((el.getAttribute('aria-label') || (el.labels && el.labels[0] && el.labels[0].innerText.split('\n')[0].trim()) || el.id) + ': ' + el.value);
    lines.push('', '---', '');
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain' }));
  a.download = 'git-revert-for-ai-result.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

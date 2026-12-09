// app.js — the page. The kernels above it are this build's gated code, inlined byte for byte; the house kit draws.
// Every verdict it writes is worked out here from the recorded runs (data/run-*.json) by src/claims.mjs, and every
// button runs the same kernels the sealed runs used. With no run on file, a claim says "sealing now".
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p, { cache: 'no-cache' }); return r.ok ? await r.json() : null; } catch { return null; } };
const getText = async (p) => { try { const r = await fetch(p, { cache: 'no-cache' }); return r.ok ? await r.text() : null; } catch { return null; } };
const SEALING = '<span class="tag gd">sealing now</span>';
const PARTS = ['c1', 'a1', 'e1'];
const LABELS = { c1: 'held answers that learning X changed (the fewest, across trials), then the trials in which the revert gave every one back', e1: 'probe outputs the erased customers influenced, before and after the erasure' };
const S = { run: { c1: null, a1: null, e1: null }, gates: null, wages: {}, crystal: null };
const bind = (key, text) => { for (const e of document.querySelectorAll(`[data-bind="${key}"]`)) e.textContent = text; };
const money = (cents) => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const hours = (minutes) => `${(minutes / 60).toLocaleString('en-US', { maximumFractionDigits: 1 })} hours`;

function render() {
  const v = CLAIMS.verdicts(S.run), rc = CLAIMS.receipts(S.run), present = PARTS.filter((p) => S.run[p]);
  const waiting = S.run.e1 ? '' : `<div class="stat reveal"><div class="n"><span class="wait">waiting</span></div><div class="lab">E1, erasure: sealed and pushed. Its run waits for Simon's seal. ${SEALING}</div></div>`;
  $('receipts').innerHTML = rc.length
    ? rc.map((r, i) => `<div class="stat reveal"><div class="n"><span class="was">${esc(r.was)}</span><span class="arrow">→</span><span class="now">${esc(r.now)}</span></div><div class="lab">${esc(LABELS[present[i]] || r.label)}</div><a class="src" href="data/run-${present[i]}.json">receipt: the recorded ${present[i].toUpperCase()} run ↗</a></div>`).join('') + waiting
    : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The first sealed run. ${SEALING}</div></div>${waiting}`;
  $('claimStack').innerHTML = v.map((x) => `<div class="srow ${x.pass === false ? 'red' : x.pass === null ? 'gold' : ''}"><div class="d">${x.id}</div><div class="nm"><b>${esc(x.name)}</b><span>${esc(x.result)}</span><span>Bar: ${esc(x.bar)}</span>${x.pass === true ? '<span class="tag cy">pass</span>' : x.pass === false ? '<span class="tag rd">fail · kept</span>' : SEALING}</div></div>`).join('');
  const n = (p) => v.filter((x) => x.pass === p).length;
  $('facet').innerHTML = `${n(true)} claims passed · ${n(false)} failed and kept · ${n(null)} sealed, waiting · point at a face`;
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (v[i] ? (v[i].pass === true ? 1 : v[i].pass === false ? 3 : 2) : 0)));
  const g = S.gates;
  bind('gateKilled', g ? String(g.killed) : '0'); bind('gateTotal', g ? String(g.total) : '0'); bind('gateFiles', g ? String(Object.keys(g.files).length) : '0');
  trace();
}

// the trace: trial 0 of the recorded C1 run, and the first planted item of the recorded A1 run, as they were recorded
function trace() {
  const c = S.run.c1 && S.run.c1.trials && S.run.c1.trials[0], a = S.run.a1 && S.run.a1.planted && S.run.a1.planted[0], out = [];
  if (c) {
    const word = { a: 'adopted', h: 'hibernated', s: 'seed' };
    out.push(`<p><b>C1, trial 0</b> (seed ${esc(c.seed)}). The last six checkpoints of the ledger, then the revert to just before <code>learn-x</code>:</p><table><tr><th>Entry</th><th>Verdict</th><th>Episode</th></tr>${c.ledger.map((e, i) => `<tr><td>${i + 1}</td><td>${esc(word[e[0]] || e[0])}</td><td><code>${esc(e.slice(2))}</code></td></tr>`).join('')}</table>`);
    out.push(`<p>The state before X was <code>${esc(c.versions.before)}</code>; after X and two more things, <code>${esc(c.versions.afterX)}</code>; after the revert, <code>${esc(c.versions.reverted)}</code>. ${c.stateSame ? 'The last is the first.' : 'The last is not the first.'} ${esc(c.restored)} of ${esc(c.held)} held answers came back; X had changed ${esc(c.differAfterX)} of them; ${esc(c.dropped)} episodes were dropped by the revert.</p>`);
  }
  if (a) {
    const cells = a.named.cells.map((x) => `<code>${esc(x.t)}[${esc(x.i)}]</code> by ${x.by > 0 ? '+' : '−'}${Math.abs(x.by)}`).join(', ');
    out.push(`<p><b>A1, planted item <code>${esc(a.id)}</code></b>. Attribution, read off the two checkpoints around it, names rows ${a.named.rows.map((r) => `<code>${esc(r)}</code>`).join(', ')} and cells ${cells}. Taking it out alone moved ${a.targeted ? 'only those' : 'more than those'}. ${esc(a.overlaps)} later items touched the same ground.</p>`);
  }
  out.push(S.run.e1 ? '<p><b>E1</b> is on file: read its record above.</p>' : '<p><b>E1</b> has no trace yet: its run waits for Simon\'s seal.</p>');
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
  const learned = await RUN.build([x], deps, start.repo), now = CHECKPOINT.latest(learned.repo);
  const after = held.map((q) => SYNTH.behave(now.state, q)), rev = await CHECKPOINT.revertBefore(learned.repo, 'learn-x');
  const back = CHECKPOINT.latest(rev.repo), reverted = held.map((q) => SYNTH.behave(back.state, q));
  const changed = held.filter((q, i) => after[i] !== before[i]).length, same = held.filter((q, i) => reverted[i] === before[i]).length;
  const rows = held.map((q, i) => ({ q, i })).filter(({ i }) => after[i] !== before[i]).slice(0, 6);
  out.innerHTML = `${start.adopted} episodes learned, then <code>learn-x</code>. Held-out questions: ${held.length}.<br>`
    + `<b>X changed ${changed} of ${held.length} answers.</b> After the revert, <b>${same} of ${held.length}</b> match what they were ${tick(same === held.length)}<br>`
    + `state before X <code>${esc(at0.version.slice(0, 12))}</code> · after X <code>${esc(now.version.slice(0, 12))}</code> · reverted <code>${esc(back.version.slice(0, 12))}</code> ${tick(back.version === at0.version)}<br>`
    + `ledger verifies after the revert ${tick((await CHECKPOINT.verifyRepo(rev.repo)).ok)}<br><br>`
    + `${rows.map(({ q, i }) => `<code>${esc(q.key)}</code>  before ${before[i]} → after X ${after[i]} → reverted ${reverted[i]}`).join('<br>')}`;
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
    + `<b>Attribution names</b> rows ${a.rows.map((r) => `<code>${esc(r)}</code>`).join(', ')} and cells ${cells(a.cells)}<br>`
    + `what the item says it moved matches ${tick(a.exact)} · ${a.overlaps.length} later ${a.overlaps.length === 1 ? 'item' : 'items'} touched the same ground<br>`
    + `taking it out alone moves ${d.rows.length} rows and ${d.cells.length} cells, which are exactly those ${tick(JSON.stringify(d.rows.map((r) => r.id)) === JSON.stringify(fp.rows) && d.cells.length === fp.cells.length)}`;
}
function rejudge() {
  const again = CLAIMS.verdicts(S.run);
  $('rejudgeOut').innerHTML = `<b>Judged again here.</b><br>${again.map((v) => `${v.id} ${v.pass === true ? 'pass ' + tick(true) : v.pass === false ? 'FAIL ' + tick(false) : 'sealed, waiting'} · ${esc(v.result)}`).join('<br>')}`;
}
async function rerun() {
  const out = $('rejudgeOut'), lines = [];
  for (const [p, make] of [['c1', () => RUN.runC1(RUN.SEEDS.c1, 30)], ['a1', () => RUN.runA1(RUN.SEEDS.a1, 30)]]) {
    if (!S.run[p]) { lines.push(`${p.toUpperCase()}: no recorded run to compare with`); continue; }
    out.innerHTML = `Making the ${p.toUpperCase()} run again from its seed (about half a minute)…<br>${lines.join('<br>')}`;
    const made = await make(), kept = { ...S.run[p] };
    delete kept.seal; delete kept.sealCommit;
    const ok = GENOME.canon(made) === GENOME.canon(kept);
    lines.push(`${p.toUpperCase()}: ${ok ? 'identical to the recorded run, byte for byte' : 'DIFFERS from the recorded run'} ${tick(ok)}`);
  }
  out.innerHTML = `<b>Made again in this tab.</b><br>${lines.join('<br>')}<br>E1: its run waits for Simon's seal.`;
}

// ── the cost line: published wages, assumed counts ──────────────────────────────────────────────────────────────
function calc() {
  const rows = SAVING.LINES.map((l) => {
    const get = (k) => { const e = document.getElementById(`c-${l.id}-${k}`); return e && e.value !== '' ? Number(e.value) : l[k]; };
    return { l, saved: SAVING.saving(S.wages[l.staff], { perYear: get('perYear'), handMinutes: get('handMinutes'), toolMinutes: get('toolMinutes') }) };
  });
  const sum = SAVING.total(rows.map((r) => r.saved).filter(Boolean));
  $('calcOut').innerHTML = rows.map((r) => `${esc(r.l.job)}: ${r.saved ? `${hours(r.saved.minutes)}, ${money(r.saved.cents)}` : 'check the numbers'}`).join('<br>') + `<br><b>Together: ${sum ? `${hours(sum.minutes)}, ${money(sum.cents)} over a year of those jobs, at the assumed counts` : '—'}</b>`;
}
async function loadCalc() {
  for (const l of SAVING.LINES) { const t = await getText(`costs/bls-oews-${l.staff}.json`); S.wages[l.staff] = t ? COST.wageOf(t) : null; }
  const ok = SAVING.LINES.every((l) => S.wages[l.staff]);
  $('calc').innerHTML = ok
    ? `<span class="h">Job (staff, median hourly wage)</span><span class="h">Times a year</span><span class="h">Minutes by hand</span><span class="h">Minutes with it</span>` + SAVING.LINES.map((l) => `<span>${esc(l.job)} (${esc(l.staff.replace('-', ' '))}, $${(S.wages[l.staff].cents / 100).toFixed(2)} an hour, ${esc(S.wages[l.staff].year)})</span><input id="c-${l.id}-perYear" type="number" min="0" value="${l.perYear}" aria-label="${esc(l.job)}: times a year"><input id="c-${l.id}-handMinutes" type="number" min="0" value="${l.handMinutes}" aria-label="${esc(l.job)}: minutes by hand"><input id="c-${l.id}-toolMinutes" type="number" min="0" value="${l.toolMinutes}" aria-label="${esc(l.job)}: minutes with it">`).join('')
    : 'The wage snapshots could not be read.';
  if (ok) calc();
}

const ready = (async () => {
  const published = await getJSON('data/published.json');
  for (const p of PARTS) S.run[p] = published && Array.isArray(published.parts) && published.parts.includes(p) ? await getJSON(`data/run-${p}.json`) : null;   // asked for only when it is on file
  S.gates = await getJSON('data/gates.json');
  render();
  await loadCalc();
  $('tryRevert').addEventListener('click', tryRevert);
  $('tryAttribute').addEventListener('click', tryAttribute);
  $('rejudge').addEventListener('click', rejudge);
  $('rerun').addEventListener('click', rerun);
  $('calc').addEventListener('input', calc);
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const v = CLAIMS.verdicts(S.run)[i]; if (v) $('facet').innerHTML = `<b>${v.id} ${esc(v.name)}</b> · ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL, kept' : 'sealed, waiting'} · ${esc(v.result)}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, render, rejudge, tryRevert, tryAttribute, rerun };

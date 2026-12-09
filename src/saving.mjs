// saving.mjs — what the three kernels save in staff time, worked out from a published wage and counts that are said, out
// loud, to be assumptions. The wages are the U.S. Bureau of Labor Statistics' median hourly wages (costs/, parsed by the
// reused wageOf of the assertion store, vendor/organs/cost.mjs). The counts are not measured: they are ASSUMED, and the
// page lets a visitor change every one. It is not one of the sealed claims, and no price of ours is anywhere here.
//   LINES                  the three jobs: what each is, whose time it takes, and the assumed counts
//   saving(wage, line)     → { minutes, cents }: perYear × (minutes by hand − minutes with the tool), at the wage
//   total(rows)            → { minutes, cents } over every row
// Whole numbers throughout (minutes, cents), so no rounding drifts. Pure and total: garbage gives null, never a throw.
export const LINES = Object.freeze([
  Object.freeze({ id: 'unpick', job: 'Find and unpick a bad learning episode', staff: 'data-scientists', perYear: 4, handMinutes: 2400, toolMinutes: 120 }),
  Object.freeze({ id: 'remove', job: 'Remove a customer from memory, snapshots and the adapter', staff: 'software-developers', perYear: 12, handMinutes: 960, toolMinutes: 60 }),
  Object.freeze({ id: 'prove', job: 'Prove the erasure to the data-protection officer', staff: 'compliance-officers', perYear: 12, handMinutes: 240, toolMinutes: 15 }),
]);
const whole = (x) => Number.isInteger(x) && x >= 0;
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

export function saving(wage, line) {
  try {
    if (!isObj(wage) || !isObj(line) || !whole(wage.cents) || ![line.perYear, line.handMinutes, line.toolMinutes].every(whole) || line.toolMinutes > line.handMinutes) return null;
    const minutes = line.perYear * (line.handMinutes - line.toolMinutes);
    return { minutes, cents: Math.round((minutes * wage.cents) / 60) };
  } catch { return null; }
}

export function total(rows) {
  try {
    if (!Array.isArray(rows) || rows.some((r) => !isObj(r) || !whole(r.minutes) || !whole(r.cents))) return null;
    return { minutes: rows.reduce((a, r) => a + r.minutes, 0), cents: rows.reduce((a, r) => a + r.cents, 0) };
  } catch { return null; }
}

export default { LINES, saving, total };

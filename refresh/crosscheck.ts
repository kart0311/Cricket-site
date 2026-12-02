// Cross-checks the numbers the site shows against each other, so two screens never disagree.
// Prints a short report. Exits with an error only for hard contradictions (a team's results that do not add up).
import { TESTS, TEAMS, BAT, BOWL, PLAYERS, PAIRS, GROUNDS, isIndia, oppOf, CREDITED_LETTERS, CODE_LETTER } from '../app/india';

const problems: string[] = []; const notes: string[] = [];
const hard = (s: string) => problems.push(s); const soft = (s: string) => notes.push(s);

// 1. Every India Test is counted exactly once in its opponent's won / lost / drawn / tied / no-result.
const byOpp = new Map<number, any>();
for (const t of TESTS) {
    if (!isIndia(t)) continue; const o = oppOf(t); const r = byOpp.get(o) || { n: 0, w: 0, l: 0, d: 0, o: 0 }; r.n++;
    if (t.res === 'draw') r.d++; else if (t.res === 'tie' || t.res === 'other') r.o++; else if (t.res === 0) r.w++; else if (t.res === o) r.l++; else hard(`Test ${t.n} (${t.d}) has an unrecognised result ${JSON.stringify(t.res)}`);
    byOpp.set(o, r);
}
let indiaTests = 0; for (const [o, r] of byOpp) { indiaTests += r.n; if (r.w + r.l + r.d + r.o !== r.n) hard(`India v ${TEAMS[o]}: ${r.w}+${r.l}+${r.d}+${r.o} does not make ${r.n}`); }
if (indiaTests !== TESTS.filter(isIndia).length) hard('India Test count differs between opponents and the full list');

// 2. Every India Test has a ground, and the ground list has no empty names.
for (const t of TESTS) if (isIndia(t) && !GROUNDS[t.g]?.name) hard(`Test ${t.n} (${t.d}) has no ground`);

// 3. Wickets credited to bowlers (bowling rows) against dismissals credited to bowlers (batting rows), per player and per Test.
const wk = new Map<number, number>(); for (const r of BOWL) wk.set(r[2], (wk.get(r[2]) || 0) + r[5]);
const cr = new Map<number, number>(); const testsWithBat = new Set<number>();
for (const r of BAT) { testsWithBat.add(r[0]); if (r[8] >= 0 && CREDITED_LETTERS.has(CODE_LETTER[r[7]])) cr.set(r[8], (cr.get(r[8]) || 0) + 1); }
let off = 0, checked = 0; const ex: string[] = [];
for (const [p, w] of wk) { const c = cr.get(p) || 0; if (!PLAYERS[p]) continue; checked++; if (c !== w) { off++; if (ex.length < 6) ex.push(`${PLAYERS[p].name}: ${w} wickets in bowling rows, ${c} credited in batting rows`); } }
if (off) soft(`${off} of ${checked} bowlers have different wicket totals in the bowling rows and the dismissal rows`); ex.forEach((e) => soft('   ' + e));

// 4. Dismissals in each Test: wickets that fell vs batters shown as out.
const fell = new Map<number, number>(), out = new Map<number, number>();
for (const t of TESTS) { let w = 0; for (const i of t.inns) w += i[2] < 10 || true ? i[2] : 0; fell.set(t.i, w); }
for (const r of BAT) if (r[7] > 0) out.set(r[0], (out.get(r[0]) || 0) + 1);
let tOff = 0, tChk = 0; const tex: string[] = [];
for (const t of TESTS) { if (!isIndia(t) || !testsWithBat.has(t.i)) continue; tChk++; if ((out.get(t.i) || 0) !== fell.get(t.i)) { tOff++; if (tex.length < 6) tex.push(`Test ${t.n} (${t.d}): ${fell.get(t.i)} wickets in the scorecard totals, ${out.get(t.i) || 0} batters out`); } }
if (tOff) soft(`${tOff} of ${tChk} India Tests: wickets in totals differ from batters out`); tex.forEach((e) => soft('   ' + e));

// 5. Bowler v batter pairs never hold more dismissals than either player has in total.
let pOff = 0; const pex: string[] = [];
const outsBy = new Map<number, number>(); for (const r of BAT) if (r[7] > 0) outsBy.set(r[2], (outsBy.get(r[2]) || 0) + 1);
for (const [k, v] of Object.entries(PAIRS)) { const [b, t] = k.split(',').map(Number); let o = 0; for (const [, , s] of v.m) o += (s.match(/W/g) || []).length; if (o > (outsBy.get(t) || 0) || o > (wk.get(b) || 0)) { pOff++; if (pex.length < 5) pex.push(`${PLAYERS[b]?.name} to ${PLAYERS[t]?.name}: ${o} dismissals`); } }
if (pOff) soft(`${pOff} bowler v batter pairs show more dismissals than a player has in total`); pex.forEach((e) => soft('   ' + e));

console.log(`[crosscheck] ${indiaTests} India Tests, ${checked} bowlers, ${Object.keys(PAIRS).length} pairs checked`);
notes.forEach((n) => console.log('[crosscheck] note: ' + n));
if (problems.length) { problems.forEach((p) => console.log('[crosscheck] PROBLEM: ' + p)); process.exit(1); }
console.log('[crosscheck] OK: no hard contradictions');

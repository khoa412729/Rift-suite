// Chạy bộ đề của Yi, của Yuumi và bộ đề giao tranh cho mọi lối chơi trên Strat hiện tại: node lab/exam/run.mjs (thêm "de" để chỉ chấm đề)
// Phần sau đo độ thích ứng: giữ nguyên một tướng, đổi cả chín người còn lại, xem lời khuyên lặp lại bao nhiêu.
import {fileURLToPath} from 'node:url';
import {loadData} from '../../app/build.mjs';
import {loadout} from '../../app/src/match.js';
import {suggestPicks} from '../../app/src/pick.js';
import {seen as shown, stateOf} from '../../app/tests/load.mjs';
import {CASES, ME} from './cases.mjs';
import {YUUMI, YUUMI_CASES} from './yuumi.mjs';
import {CLASH_CASES} from './clash.mjs';
import {YI_LIVE, YUUMI_LIVE} from './live.mjs';
import {ROSTER_CASES, ROSTER_LIVE} from './roster.mjs';
import {runMatch} from '../../app/src/match.js';
import {runLive} from '../../app/src/live.js';
import {LIVE} from '../../app/src/state.js';

const data = loadData(), LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
/** Bộ đề viết tên chiêu bằng phím như trong Core, còn màn hình ghi "chiêu 1", "chiêu cuối". */
const keys = s => s.replace(/chiêu (1|2|3|cuối)(?![\p{L}\p{N}])/giu, (_, k) => ({1: 'Q', 2: 'W', 3: 'E'})[k] ?? 'R');
/** Những gì người chơi đọc được ở bước sẵn sàng cho một trận. `frame` là câu giao tranh sau khi bỏ tên tướng và tên chiêu. */
export function advice(d, mode = 'match') {
  const {m, ...x} = shown(d), build = mode === 'match' ? m.loadout : loadout(data, m.draft, mode), fight = keys(x.fight.join(' '));
  return {title: m.verdict.title, items: build.items.map(i => i.name), runes: build.runes, spells: build.spells, early: keys(x.early.join(' ')), fight, frame: strip(fight, d), win: keys(m.endings.win.slice(0, 2).map(l => l.text).join(' ')), brief: keys([...x.all, m.reminder].join(' '))};
}
/** Những gì người chơi đọc được ở bước trong trận với tình hình `live`. `lines` là mọi câu, `now` là khối "Nên làm", `fight` là khối giao tranh. */
export function during(d, live = {}) {
  const m = runMatch(data, stateOf(d)), {advice: l, clash, kit} = runLive(data, m, {...LIVE, ...live}), now = l.map(x => keys(x.text)), fight = (clash?.lines ?? []).map(keys), verdict = clash?.verdict ?? '';
  return {now: now.join(' '), title: clash?.title ?? '', fight: fight.join(' '), verdict, targets: (clash?.targets ?? []).map(t => t.name), lines: [...now, ...verdict ? [verdict] : [], ...fight], next: kit.next?.name ?? null, why: kit.next?.why ?? '', kitWhy: kit.why ?? '', items: kit.items.map(i => i.name), trades: kit.trades.map(t => t.item), spells: m.loadout.spells};
}
const strip = (s, d) => [...Object.values(d.enemies), ...Object.values(d.allies)].filter(Boolean).sort((a, b) => b.length - a.length).reduce((t, n) => t.replaceAll(n, '•'), s).replace(/\b[QWER]\b/g, '◦');

const clean = d => ({...d, allies: Object.fromEntries(Object.entries(d.allies).filter(([, n]) => n)), enemies: Object.fromEntries(Object.entries(d.enemies).filter(([, n]) => n))});
/** Chấm bộ đề giữa trận. `each` là nhiều tình hình cùng phải đạt, `other` là đội hình thứ hai để so. */
export const gradeLive = cases => cases.map(c => ({...c, ok: (c.each ?? [c.live]).every(live => Boolean(c.want(during(c.d, live), c.other && during(c.other, live))))}));
/** Chấm bộ đề trước trận. `each` là nhiều đội hình cùng phải đạt. */
export const grade = (cases = CASES) => cases.map(c => ({...c, ok: Boolean(c.pick ? c.want(suggestPicks(data, clean(c.pick))) : (c.each ?? [c.d]).every(d => c.want(advice(clean(d), c.mode), c.other && advice(clean(c.other)))))}));

/** Tỉ lệ trận dùng đúng phương án hay gặp nhất, theo từng phần. 100% là trận nào cũng như nhau. */
export function spread(me, lane, count = 300) {
  let s = 7;
  const rnd = n => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0; return ((s ^ s >>> 13) >>> 0) % 65536 % n; }, seen = {};
  for (let i = 0; i < count; i++) {
    const used = new Set([me]), take = l => { const pool = Object.keys(data.builds).filter(n => data.builds[n][l] && !used.has(n)), n = pool[rnd(pool.length)]; used.add(n); return n; }, d = {lane, me, allies: {}, enemies: {}, bans: []};
    for (const l of LANES) { if (l !== lane) d.allies[l] = take(l); d.enemies[l] = take(l); }
    const o = advice(d), first = strip(o.early, d), last = strip(o.win, d);
    for (const [k, v] of Object.entries({'trang bị': [...o.items].sort().join(), 'ngọc': o.runes.join(), 'phép': o.spells.join(), 'đầu trận': first, 'giao tranh': o.frame, 'hướng thắng': last})) (seen[k] ??= {})[v] = (seen[k][v] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(seen).map(([k, c]) => [k, {kinds: Object.keys(c).length, top: Math.round(100 * Math.max(...Object.values(c)) / count)}]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [me, cases, mark = grade] of [[ME, CASES], [YUUMI, YUUMI_CASES], ['giao tranh, mọi lối chơi', CLASH_CASES], ['giữa trận, Yi', YI_LIVE, gradeLive], ['giữa trận, Yuumi', YUUMI_LIVE, gradeLive], ['từng tướng, trước trận', ROSTER_CASES], ['từng tướng, trong trận', ROSTER_LIVE, gradeLive]]) {
    const all = mark(cases), of = l => `${l.filter(c => c.ok).length}/${l.length}`;
    console.log(`\n${me.toUpperCase()}: ${of(all)}`);
    for (const g of new Set(all.map(c => c.group))) {
      const l = all.filter(c => c.group === g);
      console.log(`\n${g}: ${of(l)}`);
      for (const c of l) console.log(`  ${c.ok ? 'đạt ' : 'HỎNG'} ${c.id} ${c.say}`);
    }
  }
  if (process.argv.includes('de')) process.exit();
  console.log(`\nĐổi cả chín tướng còn lại, 300 trận mỗi dòng: số phương án, và tỉ lệ trận dùng phương án hay gặp nhất`);
  for (const [n, l] of [[ME, 'jungle'], [ME, 'baron'], ['Rammus', 'jungle'], ['Volibear', 'jungle'], ['Darius', 'baron'], ['Ahri', 'mid'], ['Jinx', 'dragon'], ['Leona', 'support'], [YUUMI, 'support']]) console.log(`  ${n}, ${l}: ${Object.entries(spread(n, l)).map(([k, v]) => `${k} ${v.kinds} (${v.top}%)`).join(', ')}`);
}

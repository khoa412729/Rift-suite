// Người chơi bỏ được bất kỳ trang bị nào khỏi dữ liệu. Thử từng món một nên lâu: chia hai nửa cho hai tệp để chạy song song.
import assert from 'node:assert/strict';
import {data, randomDraft, stateOf} from './load.mjs';
import {makePlan, whenFed} from '../src/play.js';
import {makeBuild, nextBuys} from '../src/build.js';
import {applyUpdates, noUpdates} from '../src/patch.js';
import {runMatch} from '../src/match.js';
import {LIVE} from '../src/state.js';
import {runLive} from '../src/live.js';

export const TITLE = 'bỏ bất kỳ trang bị nào khỏi dữ liệu thì mọi bộ trang bị, kế hoạch và lời khuyên trong trận vẫn chạy, không còn nhắc tới món đó';
export function tryGone(half) {
  const bad = new Set();
  for (const [k, gone] of Object.keys(data.items).entries()) {
    if (k % 2 !== half) continue;
    const now = applyUpdates(data, {...noUpdates(), gone: [gone]});
    for (let i = 0; i < 24; i++) {
      const d = randomDraft(k * 24 + i, {full: true}), foe = Object.values(d.enemies)[i % 5];
      if (i % 6 === 0 && ![...Object.values(d.allies), ...Object.values(d.enemies)].includes('Master Yi')) d.me = 'Master Yi';
      try {
        const plan = makePlan(now, d), used = ['match', 'ahead', 'behind', 'base', 'alt'].flatMap(m => { const b = makeBuild(now, d, m); return [...b.items.map(x => x.name), ...b.swaps.map(x => x.item)]; }), fed = whenFed(now, d, plan, foe);
        if ([...used, ...['ahead', 'behind'].flatMap(x => nextBuys(now, d, x)), fed.item].includes(gone)) bad.add(`${gone} vẫn được khuyên cho ${d.me}`);
        if (i % 4) continue;
        const m = runMatch(now, stateOf(d)), x = runLive(now, m, {...LIVE, foe, team: 'behind', self: 'behind', bought: m.loadout.items.slice(0, i % 3 * 3).map(y => y.name)});
        if ([...x.kit.items.map(y => y.name), ...x.kit.trades.map(t => t.item)].includes(gone) || x.advice.some(l => l.text.includes(data.items[gone].vn))) bad.add(`trong trận vẫn khuyên ${gone} cho ${d.me}`);
      } catch (e) { bad.add(`${gone}: ${e.message}`); }
    }
  }
  assert.deepEqual([...bad].slice(0, 12), []);
}

// Màn Sẵn sàng: một nhiệm vụ kèm lý do. Khu thử thế trận: tướng địch nào vượt trội thì đổi gì. Lượt chọn: đã thấy những ai.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, randomDraft, randomMatch, stateOf, wordCount} from './load.mjs';
import {makePlan, whenFed} from '../src/play.js';
import {makeBuild, nextBuys} from '../src/build.js';
import {applyUpdates, noUpdates} from '../src/patch.js';
import {outlook} from '../src/state.js';
import {view} from '../src/advise.js';
import {LENS, runMatch, sandbox} from '../src/match.js';
import {suggestPicks} from '../src/pick.js';

const team = l => Object.fromEntries(LANES.map((k, i) => [k, l[i]]).filter(([, n]) => n));
const plan = (lane, us, them) => { const {[lane]: me, ...allies} = team(us), d = draft({lane, me, allies, enemies: team(them)}); return {d, ...makePlan(data, d)}; };

test('nhiệm vụ gọi đúng tên người liên quan và nói vì sao', () => {
  const task = (lane, us, them) => { const {title, why} = plan(lane, us, them).task; return `${title}. ${why}`; };
  const foes = ['Darius', 'Vi', 'Yasuo', 'Vayne', 'Braum'];
  assert.match(task('mid', ['Garen', 'Lee Sin', 'Ahri', 'Jinx', 'Leona'], foes), /^Kết liễu Vayne\. .*mỏng/);
  assert.match(task('support', ['Ornn', 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Darius', 'Rengar', 'Zed', 'Ashe', 'Leona']), /^Bảo vệ Jinx\. .*(Rengar|Zed)/);
  assert.match(task('dragon', ['Malphite', 'Vi', 'Ziggs', 'Jinx', 'Lulu'], ['Darius', 'Zed', 'Yasuo', 'Vayne', 'Nautilus']), /^Giữ khoảng cách với Zed\. /);
  assert.match(task('jungle', ['Garen', 'Rammus', 'Ahri', 'Jinx', 'Lulu'], ['Vladimir', "Kha'Zix", 'Orianna', 'Ziggs', 'Brand']), /^Mở giao tranh vào Ziggs\. .*không có chiêu cơ động/);
  assert.match(task('baron', ['Fiora', 'Amumu', 'Ahri', 'Ezreal', 'Thresh'], ['Darius', 'Vi', 'Yasuo', 'Jinx', 'Braum']), /^Đẩy đường xa\. .*Darius/);
});

test('Master Yi: nhiệm vụ theo mục tiêu Lab chọn, đổi đội địch là đổi nhiệm vụ', () => {
  const us = ['Ornn', 'Master Yi', 'Orianna', 'Jinx', 'Lulu'], thin = plan('jungle', us, ['Malphite', 'Lee Sin', 'Lissandra', 'Ashe', 'Leona']), wall = plan('jungle', us, ['Malphite', 'Amumu', 'Galio', 'Ornn', 'Leona']);
  assert.equal(thin.task.title, 'Kết liễu Ashe');
  assert.match(thin.task.why, /^Mỏng/);
  assert.match(wall.task.title, /gần nhất/);
  assert.match(wall.task.why, /không có mục tiêu mỏng/);
});

test('800 đội hình ngẫu nhiên: nhiệm vụ ngắn, chỉ nhắc người có trong trận, không nhắc lại câu nào của phần tóm tắt', () => {
  const names = Object.keys(data.champions).sort((a, b) => b.length - a.length), seen = {};
  for (let i = 0; i < 800; i++) {
    const d = randomDraft(i, {full: i % 2 === 0}), p = makePlan(data, d), {title, why} = p.task, at = `#${i} ${d.me}: ${title}. ${why}`, here = [d.me, ...Object.values(d.allies), ...Object.values(d.enemies)];
    assert.ok(wordCount(title) <= 8, at);
    assert.ok(!/[.]$/.test(title), at);
    if (why) { assert.ok(wordCount(why) <= 18, at); assert.match(why, /^[A-ZĐÀ-Ỹ].*\.$/, at); }
    assert.doesNotMatch(`${title} ${why}`, /undefined|\bnull (?!$)|NaN/, at);
    let left = `${title}. ${why ?? ''}`;
    for (const n of names) if (left.includes(n)) { left = left.replaceAll(n, ''); assert.ok(here.includes(n), `${at} nhắc ${n} không có trong trận`); }
    const said = p.phases.flatMap(x => x.lines);
    if (why) assert.ok(!said.includes(why), at);
    if (i % 2 === 0) { assert.ok(why, at); seen[title] = (seen[title] ?? 0) + 1; }
  }
  assert.ok(Math.max(...Object.values(seen)) <= 400 * 0.1, `nhiệm vụ lặp lại nhiều nhất: ${JSON.stringify(Object.entries(seen).sort((a, b) => b[1] - a[1])[0])}`);
});

test('câu giao tranh cạnh nhiệm vụ của Master Yi không nói lý do chọn mục tiêu lần nữa', () => {
  const p = plan('jungle', ['Ornn', 'Master Yi', 'Orianna', 'Jinx', 'Lulu'], ['Malphite', 'Lee Sin', 'Lissandra', 'Ashe', 'Leona']), fight = p.bare;
  assert.match(fight, /^Chờ .*Ashe/);
  assert.doesNotMatch(fight, /mỏng/);
  assert.match(p.fight, /mỏng/, 'phần diễn biến đứng riêng nên vẫn giữ lý do');
});

test('tướng địch vượt trội: nói cách đối phó và món cần mua, đúng vì tướng đó', () => {
  const {d, ...p} = plan('dragon', ['Malphite', 'Vi', 'Ahri', 'Jinx', 'Lulu'], ['Darius', 'Zed', 'Vladimir', 'Vayne', 'Soraka']);
  const vlad = whenFed(data, d, p, 'Vladimir'), zed = whenFed(data, d, p, 'Zed');
  assert.match(vlad.why, /Vladimir/);
  assert.match(zed.why, /Zed/);
  assert.notEqual(vlad.item, zed.item);
  assert.ok(vlad.lines.length && zed.lines.length);
});

test('400 đội hình đủ mười tướng: chọn tướng địch nào cũng có lời khuyên, món đối phó không trùng món đầu hay nhóm của món đầu', () => {
  for (let i = 0; i < 400; i++) {
    const d = randomDraft(i, {full: true}), p = makePlan(data, d);
    for (const foe of Object.values(d.enemies)) {
      const f = whenFed(data, d, p, foe), at = `#${i} ${d.me} gặp ${foe}`;
      assert.ok(f.lines.length, at);
      assert.equal(Boolean(f.item), Boolean(f.why), at);
      for (const side of ['behind', 'ahead']) {
        const first = makeBuild(data, d, side).items[0].name, group = n => data.items[n].group;
        if (f.item) assert.ok(f.item !== first && !(group(first) && group(first) === group(f.item)), `${at} ${side}: ${first}, ${f.item}`);
      }
    }
  }
});

test('tới lượt mình: gợi ý chỉ nhắc tướng đã lộ; tướng chưa ai chọn chỉ được nêu như rủi ro', () => {
  const all = Object.keys(data.champions), wrong = [];
  for (let i = 0; i < 400; i++) {
    const s = randomMatch(i, {mine: false}), {draft: now} = view(data, s, 'turn'), on = [...Object.values(now.allies), ...Object.values(now.enemies)], o = outlook(s), {picks} = suggestPicks(data, now);
    assert.deepEqual([Object.keys(now.enemies).length, Object.keys(now.allies).length], [o.foes, o.mates], `#${i}`);
    for (const p of picks) for (const x of [...p.all, ...p.reasons]) {
      const names = all.filter(n => n !== p.name && new RegExp(`(?<![\\p{L}'])${n}(?![\\p{L}'])`, 'u').test(x.text));
      if (x.kind === 'open' ? o.left === 0 || names.some(n => on.includes(n)) : names.some(n => !on.includes(n))) wrong.push(`#${i} lượt ${o.id} ${p.name}: ${x.text}`);
    }
  }
  assert.deepEqual([...new Set(wrong)].slice(0, 10), []);
});

test('bỏ bất kỳ trang bị nào khỏi dữ liệu thì mọi bộ trang bị, kế hoạch và khu thử vẫn chạy, không còn nhắc tới món đó', () => {
  const bad = new Set();
  for (const [k, gone] of Object.keys(data.items).entries()) {
    const now = applyUpdates(data, {...noUpdates(), gone: [gone]});
    for (let i = 0; i < 24; i++) {
      const d = randomDraft(k * 24 + i, {full: true}), foe = Object.values(d.enemies)[i % 5];
      if (i % 6 === 0 && ![...Object.values(d.allies), ...Object.values(d.enemies)].includes('Master Yi')) d.me = 'Master Yi';
      try {
        const plan = makePlan(now, d), used = ['match', 'ahead', 'behind', 'base', 'alt'].flatMap(m => { const b = makeBuild(now, d, m); return [...b.items.map(x => x.name), ...b.swaps.map(x => x.item)]; }), fed = whenFed(now, d, plan, foe);
        if ([...used, ...['ahead', 'behind'].flatMap(x => nextBuys(now, d, x)), fed.item].includes(gone)) bad.add(`${gone} vẫn được khuyên cho ${d.me}`);
        if (i % 4) continue;
        const m = runMatch(now, stateOf(d)), x = sandbox(now, m, {...LENS, armor: true, heal: true, pressure: i % 8 ? 'ad' : 'ap', fed: foe, state: 'behind'});
        if (x.loadout.items.some(y => y.name === gone) || x.lines.some(l => l.text.includes(data.items[gone].vn))) bad.add(`khu thử vẫn khuyên ${gone} cho ${d.me}`);
      } catch (e) { bad.add(`${gone}: ${e.message}`); }
    }
  }
  assert.deepEqual([...bad].slice(0, 12), []);
});

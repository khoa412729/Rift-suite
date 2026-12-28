import test from 'node:test';
import assert from 'node:assert/strict';
import {data} from './load.mjs';
import {applyUpdates, noUpdates} from '../src/patch.js';
import {adviceShift} from '../src/shift.js';
import {newState} from '../src/state.js';
import {view, rankPicks, rankBans, severity, roster} from '../src/advise.js';

const patched = (champions, items = []) => applyUpdates(data, {...noUpdates(), patches: [{v: '9.9', date: '2027-02-03', champions, items}]});
const me = (playerRole, championPool = [], intendedPrimary = null) => ({...newState(), playerRole, championPool, intendedPrimary});
const names = (d, s, k) => { const r = rankPicks(d, s, view(d, s)); return r[k].map(x => x.name); };

test('không có gì đổi thì không báo gì', () => {
  assert.deepEqual(adviceShift(data, data, me('mid', ['Fizz', 'Hwei'])), []);
  assert.deepEqual(adviceShift(data, patched([{name: 'Fizz', dir: 0}]), me('mid', ['Fizz', 'Hwei'])), []);
});

test('tướng của bạn lên hay xuống hạng, chỉ nêu tướng thật sự bị chỉnh', () => {
  const s = me('mid', names(data, me('mid'), 'all').slice(0, 3)), before = names(data, s, 'pool'), last = before.at(-1), l = adviceShift(data, patched([{name: last, dir: 2}]), s);
  const now = names(patched([{name: last, dir: 2}]), s, 'pool').indexOf(last) + 1;
  assert.ok(now < 3);
  assert.deepEqual(l.filter(x => x.id === 'pool'), [{id: 'pool', text: `${last} lên thứ ${now}, trước đó thứ 3.`}]);
  const first = before[0], down = adviceShift(data, patched([{name: first, dir: -2}]), s).filter(x => x.id === 'pool');
  assert.equal(down.length, 1);
  assert.match(down[0].text, new RegExp(`^${first} xuống thứ [23], trước đó thứ 1\\.$`));
});

test('nhóm gợi ý của vị trí: ai vào, ai ra; chưa chọn vị trí thì xét cả năm', () => {
  const s = me('baron'), top = names(data, s, 'all'), rise = top[6], after = patched([{name: rise, dir: 2}]), l = adviceShift(data, after, s).find(x => x.id === 'list');
  assert.ok(names(after, s, 'all').slice(0, 5).includes(rise));
  assert.equal(l.text, `Thêm ${rise}, bỏ ${top[4]}.`);
  const all = adviceShift(data, after, me(null));
  assert.ok(all.some(x => x.lane === 'baron' && x.text === l.text));
  assert.ok(all.every(x => x.id === 'list' && x.lane));
  const [one, two] = top, swap = adviceShift(data, patched([{name: one, dir: -1}, {name: two, dir: 1}]), s).find(x => x.id === 'list');
  assert.equal(swap?.text, `${two} đứng đầu thay cho ${one}.`);
});

test('lượt cấm: đổi tướng nên cấm, hoặc đổi phương án dự phòng', () => {
  const s = me('support', ['Janna']), a = rankBans(data, s).map(x => x.name), seen = new Set();
  for (const name of rankBans(data, s, 8).map(x => x.name)) for (const dir of [2, -2]) {
    const after = patched([{name, dir}]), b = rankBans(after, s).map(x => x.name), text = adviceShift(data, after, s).find(x => x.id === 'ban')?.text;
    if (a[0] !== b[0]) { seen.add('first'); assert.equal(text, `Nên cấm ${b[0]} thay cho ${a[0]}.`); }
    else if (b.some(n => !a.includes(n))) { seen.add('spare'); assert.equal(text, `Phương án dự phòng: thêm ${b.find(n => !a.includes(n))}, bỏ ${a.find(n => !b.includes(n))}.`); }
    else assert.equal(text, undefined);
  }
  assert.deepEqual([...seen].sort(), ['first', 'spare']);
});

test('kèo do Lab tính: chiêu của địch đổi thì báo địch thôi gây khó, hoặc bắt đầu gây khó', () => {
  const known = new Set(data.counters.flatMap(c => [`${c.by}|${c.vs}`, `${c.vs}|${c.by}`])), s = me('mid', ['Hwei']);
  const foe = roster(data).find(n => n !== 'Hwei' && !known.has(`${n}|Hwei`) && severity(data, 'Hwei', 'mid', n).value > 2);
  assert.ok(foe, 'không còn cặp nào do Lab tính để thử');
  const plain = {...data.core.champions[foe], P: 'grow', Q: 'cd10', W: 'cd10', E: 'cd10', R: 'cd90'}, weak = {...data, core: {...data.core, champions: {...data.core.champions, [foe]: plain}, yard: data.core}}, duel = (x, y) => adviceShift(x, y, s).filter(l => l.id === 'duel').map(l => l.text);
  assert.deepEqual(duel(data, weak), [`${foe} không còn gây khó cho Hwei.`]);
  assert.deepEqual(duel(weak, data), [`${foe} nay gây khó cho Hwei.`]);
});

test('không quá dài: mỗi loại vài dòng, câu nào cũng là câu trọn vẹn', () => {
  const after = patched(Object.keys(data.champions).slice(0, 40).map((name, i) => ({name, dir: i % 2 ? 2 : -2})));
  for (const s of [me(null), me('support', ['Brand', 'Braum', 'Blitzcrank', 'Alistar', 'Hwei', 'Janna', 'Karma']), me('support'), me('dragon', ['Jinx', 'Ashe', 'Ezreal'], 'Jinx')]) {
    const l = adviceShift(data, after, s);
    assert.ok(l.length && l.length <= 8, String(l.length));
    for (const x of l) assert.match(x.text, /^\S.*\.$/);
  }
});

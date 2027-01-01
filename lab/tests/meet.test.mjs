import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {counterBench, held} from '../bench.mjs';
import {meet, edge, against, FACET_IDS} from '../meet.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta}, names = Object.keys(core.champions);
const gain = (a, b, id) => meet(core, a, b).gain.find(x => x.id === id);
const said = (a, b, id) => { const x = gain(a, b, id); return x ? `${x.by.join('')}${x.how ? ` ${x.how}` : ''}${x.vs.length ? ` > ${x.vs.join('')}` : ''}` : null; };

/** Bản chấm tay trước đây (nhãn tướng và luật chiêu gặp chiêu, không tính bảng khắc chế) đạt chừng này trên cùng những cặp đó. */
const HAND = {all: {rank: 0.661, side: 0.683}, aside: {rank: 0.643, side: 0.622}};
test('khắc chế đã đối chiếu: Lab hơn bản chấm tay, cả ở nhóm cặp không dùng khi khớp trọng số', () => {
  const {run} = counterBench(data), all = run((a, b) => edge(core, a, b)), aside = run((a, b) => edge(core, a, b), held);
  assert.equal(all.n, 500);
  assert.ok(aside.n > 80, String(aside.n));
  assert.ok(all.rank > HAND.all.rank + 0.01 && all.side > HAND.all.side + 0.01, JSON.stringify(all));
  assert.ok(aside.rank > HAND.aside.rank && aside.side > HAND.aside.side, JSON.stringify(aside));
});

test('nêu đúng chiêu của mình và chiêu của địch', () => {
  for (const [a, b, id, want] of [
    ['Rammus', 'Master Yi', 'deny', 'W thorns'], ['Jax', 'Tryndamere', 'deny', 'E dodge'], ['Teemo', 'Jinx', 'deny', 'Q blind'], ['Malphite', 'Jinx', 'deny', 'E weaken'],
    ['Morgana', 'Thresh', 'shrug', 'E guard > Q'], ['Olaf', 'Leona', 'shrug', 'R immune > QRE'], ['Poppy', 'Camille', 'ground', 'W > ER'], ['Yasuo', 'Ezreal', 'wall', 'W > QW'],
    ['Fizz', 'Ahri', 'dodge', 'E > QE'], ['Ezreal', 'Lux', 'dodge', 'E > QE'], ['Malphite', 'Jinx', 'plate', 'W'], ['Janna', 'Leona', 'repel', 'Q > E'], ['Kassadin', 'Lux', 'mshield', 'P'],
  ]) assert.equal(said(a, b, id), want, `${a} gặp ${b}`);
  assert.equal(said('Nautilus', 'Katarina', 'stop')?.at(-1), 'R');
});

test('không có dữ kiện thì không kết luận', () => {
  assert.equal(gain('Jax', 'Ahri', 'deny'), undefined, 'Ahri không sống nhờ đòn đánh');
  assert.equal(gain('Poppy', 'Jinx', 'ground'), undefined, 'Jinx không có chiêu lướt');
  assert.equal(gain('Garen', 'Lux', 'wall'), undefined);
  assert.deepEqual(meet(core, 'Tướng lạ', 'Ahri'), {gain: [], loss: []});
  assert.equal(edge(core, 'Tướng lạ', 'Ahri'), 0);
});

test('né và giảm sát thương chỉ tính khi địch thật sự có thứ để né, để giảm', () => {
  const w = (a, b, id) => gain(a, b, id)?.w ?? 0;
  assert.ok(w('Ezreal', 'Lux', 'dodge') > w('Ezreal', 'Vayne', 'dodge') * 3, 'Vayne đánh thường, không có gì nhiều để né');
  assert.equal(gain('Lux', 'Ezreal', 'dodge'), undefined, 'Lux không có chiêu lướt');
  assert.equal(gain('Braum', 'Lux', 'dodge'), undefined, 'Braum chỉ nhảy về đồng đội');
  assert.equal(gain('Malphite', 'Lux', 'plate'), undefined, 'Lux gây sát thương phép');
  assert.equal(gain('Jinx', 'Draven', 'plate'), undefined, 'Jinx không có chiêu tăng giáp');
  assert.equal(gain('Pantheon', 'Draven', 'plate'), undefined, 'khiên chắn một hướng đã tính ở chiêu cản đòn đánh');
  assert.ok(w('Rammus', 'Draven', 'plate') > w('Poppy', 'Draven', 'plate'), 'W của Rammus cho nhiều giáp hơn và dùng được thường xuyên hơn');
});

test('mọi cặp: lợi của bên này là thiệt của bên kia, và chỉ nêu chiêu có thật', () => {
  for (const [i, a] of names.entries()) for (const b of names.filter((_, k) => k !== i && (k + i) % 9 === 0)) {
    const x = meet(core, a, b), y = meet(core, b, a);
    assert.deepEqual(x.gain, y.loss); assert.deepEqual(x.loss, y.gain);
    assert.ok(Math.abs(edge(core, a, b) + edge(core, b, a)) < 1e-9);
    for (const g of x.gain) {
      assert.ok(FACET_IDS.includes(g.id) && g.w > 0 && Number.isFinite(g.w), `${a} ${b} ${g.id}`);
      for (const k of g.by) assert.ok(core.champions[a][k], `${a} ${k}`);
      for (const k of g.vs) assert.ok(core.champions[b][k], `${b} ${k}`);
    }
  }
});

test('so với bình thường: gặp toàn địch hay gặp thì mức chênh trung bình của mỗi tướng quanh số không', () => {
  const use = Object.fromEntries(names.map(n => [n, Object.values(data.meta.lanes).reduce((s, l) => s + (l[n]?.[1] ?? 0), 0)]));
  for (const a of names) { let s = 0, w = 0; for (const b of names) if (b !== a) { s += use[b] * edge(core, a, b); w += use[b]; } assert.ok(Math.abs(s / w) < 0.35, `${a} ${s / w}`); }
});

test('gặp cả đội: cộng những gì hơn mức bình thường, thiếu hẳn thứ mình trị được thì bị trừ', () => {
  const said = (me, foes) => against(core, me, foes.map(name => ({name, near: 1}))), find = (l, id, mine) => l.find(x => x.id === id && x.mine === mine);
  const hitters = said('Rammus', ['Tryndamere', 'Master Yi', 'Yasuo', 'Jinx']), casters = said('Rammus', ['Rumble', 'Lillia', 'Syndra', 'Lux']);
  assert.ok(find(hitters, 'deny', true).w > 1.5);
  assert.deepEqual(find(hitters, 'deny', true).foes.map(f => f.name).sort(), ['Jinx', 'Master Yi', 'Tryndamere']);
  assert.ok(find(casters, 'deny', true).w < -0.2 && find(casters, 'deny', true).foes.length === 0, 'địch không đánh thường thì chiêu phản đòn mất giá trị');
  const open = said('Master Yi', ['Ezreal', 'Ziggs', 'Soraka', 'Fiora']), locks = said('Master Yi', ['Leona', 'Lissandra', 'Malphite', 'Lulu']), sum = l => l.reduce((s, x) => s + x.w, 0);
  assert.ok(sum(open) > 0.4 && sum(locks) < -1.5, `${sum(open)} ${sum(locks)}`);
  assert.ok(find(open, 'repel', false).w > 0, 'địch ít khống chế là điều có lợi cho Yi');
  for (const x of said('Rammus', ['Lux'])) assert.ok(x.foes.length, 'mới biết một địch thì không nói về thứ địch không có');
  assert.deepEqual(said('Tướng lạ', ['Lux', 'Jinx', 'Leona']), []);
});

test('cặp đã có trong bảng khắc chế thì Lab không nói lại, cũng không vì bỏ cặp đó mà tưởng địch thiếu', () => {
  const foes = l => l.map(name => ({name, near: 1}));
  const jax = against(core, 'Jax', foes(['Gnar', 'Volibear', 'Galio']), new Set(['Jax|Gnar', 'Jax|Volibear']));
  assert.deepEqual(jax.filter(x => x.mine && !x.foes.length).map(x => x.id), [], 'mới xét được một địch thì chưa thể nói địch thiếu gì');
  const malphite = against(core, 'Malphite', foes(['Urgot']), new Set(['Malphite|Urgot']));
  assert.ok(!malphite.some(x => x.w > 0 && x.id === 'suits'), JSON.stringify(malphite));
  assert.ok(against(core, 'Malphite', foes(['Urgot'])).some(x => x.w > 0 && x.id === 'suits'));
});

test('nói địch thiếu gì thì phải thiếu thật: tính cả cặp đã ghi tay, và phân biệt "không có" với "có ít"', () => {
  const lack = (a, l, id, skip) => against(core, a, l.map(name => ({name, near: 1})), new Set(skip)).find(x => x.id === id && !x.mine && !x.foes.length);
  assert.equal(lack('Lux', ['Fiora', 'Master Yi', 'Ziggs', 'Ezreal', 'Soraka'], 'silence')?.none ?? false, false, 'Soraka có câm lặng');
  assert.equal(lack('Lux', ['Fiora', 'Master Yi', 'Ziggs', 'Ezreal', 'Nami'], 'silence').none, true);
  assert.equal(lack('Lux', ['Fiora', 'Master Yi', 'Ziggs', 'Ezreal', 'Soraka'], 'silence', ['Soraka|Lux'])?.none ?? false, false, 'cặp đã ghi tay vẫn là địch trong trận');
  assert.equal(lack('Alistar', ['Poppy', 'Maokai', 'Brand', 'Nilah', 'Morgana'], 'repel', ['Poppy|Alistar', 'Morgana|Alistar']), undefined, 'ba tướng khống chế thì không phải là ít');
});

test('sát thương theo máu chỉ là lợi thế khi chiếm phần đáng kể, và tự câm lặng mình thì không phải câm lặng địch', () => {
  const has = (a, b, id) => meet(core, a, b).gain.some(x => x.id === id);
  assert.ok(has('Fiora', 'Dr. Mundo', 'tank') && !has('Aatrox', 'Dr. Mundo', 'tank'));
  assert.ok(has('Garen', 'Ahri', 'silence') && !has('Rumble', 'Ahri', 'silence'));
});

const facing = l => l.map(name => ({name, near: 1}));
test('loại sát thương: chỉ nêu là kém hiệu quả trước người có giáp hoặc kháng phép cao thật', () => {
  const soft = against(core, 'Ahri', facing(['Teemo', 'Nidalee', 'Ziggs', 'Ashe', 'Janna'])).filter(x => x.id === 'suits' && x.mine && x.w < 0);
  assert.ok(soft.every(x => x.faint), JSON.stringify(soft));
  const hard = against(core, 'Zed', facing(['Rammus'])).find(x => x.id === 'suits' && x.mine);
  assert.ok(hard.w < 0 && !hard.faint && hard.foes[0].name === 'Rammus');
});

test('giáp cao: chỉ tướng đỡ đòn mới được khen là chịu được, sát thủ có giáp gốc cao thì không', () => {
  const high = me => against(core, me, facing(['Talon', 'Zed', "Kha'Zix"])).find(x => x.id === 'suits' && !x.mine).high;
  assert.deepEqual([high('Malphite'), high('Akali'), high('Ahri')], ['firm', 'some', null]);
});

test('hạ tướng bền: nói rõ là nhờ sát thương chuẩn hay sát thương theo máu', () => {
  const how = me => against(core, me, facing(['Dr. Mundo'])).find(x => x.id === 'tank' && x.mine)?.how;
  assert.deepEqual([how('Ahri'), how('Vayne'), how('Brand')], ['true', 'share', 'share']);
});

test('địch ít chiêu cần vận hay ít người áp sát không phải điểm trừ của một chiêu khống chế mạnh', () => {
  const lacks = me => against(core, me, facing(['Teemo', 'Ziggs', 'Ashe', 'Janna'])).filter(x => x.mine && !x.foes.length && ['stop', 'repel', 'tank'].includes(x.id));
  assert.ok(lacks('Ahri').length && lacks('Ahri').every(x => x.faint), JSON.stringify(lacks('Ahri')));
  assert.ok(lacks('Vayne').some(x => x.id === 'tank' && !x.faint), JSON.stringify(lacks('Vayne')));
});

test('chiêu lao ngắn hơn một đòn đánh rưỡi không phải là áp sát; giảm tốc đánh ngắn và khó trúng thì tính nhẹ', () => {
  const push = who => { const x = meet(core, 'Janna', who).gain.find(g => g.id === 'repel'); return x?.w ?? 0; };
  assert.ok(push('Olaf') < push('Camille') * 0.6, `${push('Olaf')} ${push('Camille')}`);
  const deny = who => gain(who, 'Jinx', 'deny')?.w ?? 0;
  assert.ok(deny('Malphite') > deny('Fiora') * 2 && deny('Nasus') > deny('Fiora'), `${deny('Malphite')} ${deny('Nasus')} ${deny('Fiora')}`);
});

test('khiên chỉ chặn sát thương từ một hướng thì không phải chiêu chặn khống chế', () => {
  const shrugs = (a, b) => meet(core, a, b).gain.some(x => x.id === 'shrug');
  for (const n of ['Alistar', 'Amumu', 'Annie', 'Ashe', 'Ambessa', 'Leona']) assert.equal(shrugs('Pantheon', n), false, n);
  assert.ok(meet(core, 'Pantheon', 'Ashe').gain.some(x => x.id === 'deny'), 'khiên này vẫn chặn được đòn đánh');
  assert.ok(shrugs('Fiora', 'Annie') && shrugs('Sivir', 'Ashe'));
});

test('vùng kéo dần vào tâm không phải khống chế cứng: không ngắt được chiêu đang vận', () => {
  const stop = (a, b) => meet(core, a, b).gain.find(x => x.id === 'stop');
  for (const n of ['Katarina', "Vel'Koz", 'Ryze', 'Miss Fortune']) assert.notEqual(stop('Aurelion Sol', n)?.by[0], 'E', n);
  // Cú kéo một nhịp thì vẫn ngắt được.
  assert.equal(stop('Darius', 'Katarina').by[0], 'E');
});

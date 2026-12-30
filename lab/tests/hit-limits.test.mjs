import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {kitOf, unit, worth} from '../unit.js';
import {grind, strike} from '../score.js';

const {core} = loadData(), foe = {hp: 3000, armor: 0, mr: 0, sum: () => 0};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
const only = (name, spells, parts = []) => {
  const c = {...core, champions: {[name]: {...core.champions[name], P: '', Q: '', W: '', E: '', R: '', ...spells}}};
  const u = unit(c, name, parts);
  return {u, hit: y => strike(c, u, {...foe, ...y}), long: y => grind(c, u, {...foe, ...y})};
};

test('mốc dưới trên từng lượt trúng, trước kháng và không cộng chung với chiêu khác', () => {
  const hit = Q => only('Annie', {Q, W: 'm300 cd10'}).hit;
  const lower = hit('m10max*2 minhit100 cd10');
  for (const hp of [0, 500, 999, 1000, 1001, 3000]) for (const mr of [0, 100]) {
    const base = Math.max(100, hp / 10);
    close(lower({hp, mr}).m, hit(`m${base}*2 cd10`)({hp, mr}).m);
  }
});

test('giới hạn trên chỉ dành cho quái và chỉ áp dụng lên thành phần được ghi', () => {
  const spell = Q => only('Annie', {Q, W: 'm200 cd10'});
  const cap = spell('m10max monstercap200 cd10'), plain = spell('m10max cd10');
  for (const hp of [500, 1999, 2000, 2001, 5000, 10000]) {
    close(cap.hit({hp}).m, plain.hit({hp}).m);
    close(cap.long({hp}), spell(`m${Math.min(200, hp / 10)} cd10`).long({hp}));
  }
  const extra = spell('m125 m50 monsters160 cd10');
  close(extra.long(), spell('m200 m80 cd10').long());
  close(extra.hit().m, spell('m125 m50 cd10').hit().m);
});

test('chiêu 2 Vayne giữ mốc dưới 50–95 và trần 200 trên quái sau mỗi ba đòn', () => {
  const W = core.champions.Vayne.W;
  const sample = only('Vayne', {W}), tiny = sample.hit({hp: 500}), huge = sample.hit({hp: 10000});
  close(tiny.t, tiny.p / sample.u.ad / 3 * 72.5);
  close(huge.t, huge.p / sample.u.ad / 3 * 775);
  close(sample.long({hp: 10000}), only('Vayne', {W: W.replace('5.5~10max', '200').replace('monstercap200', '')}).long());
});

test('chiêu 1 Fiddlesticks dùng máu hiện tại và 1,5 điểm mỗi 100 sức mạnh phép thuật', () => {
  const Q = core.champions.Fiddlesticks.Q;
  const spell = ap => only('Fiddlesticks', {Q}, ['=ap' + ap]);
  const base = m => only('Fiddlesticks', {Q: 'm' + m + ' aimed cd13.5~12'});
  for (const ap of [0, 100, 300]) {
    close(spell(ap).hit({hp: 100}).m, base(82.5).hit().m);
    close(spell(ap).hit({hp: 4000}).m, base(2400 * (.055 + ap * .00015)).hit().m);
    close(spell(ap).long({hp: 20000}), base(400).long());
  }
});

test('chiêu cuối Ambessa tách lượng máu đã mất khỏi tỷ lệ giảm sát thương trong lúc áp chế', () => {
  const f = kitOf(core, 'Ambessa').at(-1).f;
  const [{terms}] = f.damage;
  assert.deepEqual(terms[1].v, [10, 25]);
  assert.deepEqual(f.effects.drduring[0].terms[0].v, [10, 30]);
  assert.deepEqual(f.effects.drduring[0].for, [1, 1]);
  for (const [ad, ap] of [[0, 0], [100, 0], [0, 200], [50, 100]]) {
    const u = unit(core, 'Ambessa', [`=ad${ad} ap${ap}`]);
    close(worth(u, terms, foe), 300 + 1200 * (.175 + .0005 * (ad + ap)));
  }
});

test('chiêu 1 Warwick chỉ chặn phần trăm máu quái, giữ nguyên hệ số công và phép', () => {
  const {Q} = core.champions.Warwick;
  for (const parts of [[], ['=ad120 ap200']]) {
    const full = only('Warwick', {Q}, parts);
    const expected = m => only('Warwick', {Q: 'm' + m + '+120ad+85ap cd6'}, parts);
    close(full.long({hp: 500}), expected(37.5).long());
    close(full.long({hp: 10000}), expected(100).long());
    close(full.hit({hp: 10000}).m, expected(750).hit().m);
  }
});

test('chiêu 1 Fiddlesticks chỉ nhân đôi khi mục tiêu vừa hoảng sợ, không nhân sát thương khác', () => {
  const Q = core.champions.Fiddlesticks.Q;
  const sample = only('Fiddlesticks', {Q, W: 'm200'}), base = only('Fiddlesticks', {W: 'm200'}).hit();
  const normal = sample.hit(), again = sample.hit({recentlyFeared: true});
  close(again.m - base.m, (normal.m - base.m) * 2);
  close(again.p, normal.p);
  close(sample.hit().m, normal.m);
});

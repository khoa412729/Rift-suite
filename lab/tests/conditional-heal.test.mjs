// Các tỉ lệ viết từ ghi chép 7.3h và thông báo Riot đã dẫn ở core/README.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit, kitOf, mid} from '../unit.js';
import {strike} from '../score.js';

const {core} = loadData(), dummy = {hp: 3000, armor: 100, mr: 100, sum: () => 0};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
function sample(name, spells, gear = '', foe = dummy) {
  const c = {...core, champions: {[name]: {...core.champions[name], P: '', Q: '', W: '', E: '', R: '', ...spells}}};
  const u = unit(c, name, gear ? ['=' + gear] : []);
  return {u, hit: strike(c, u, foe)};
}

test('Nilah chỉ hồi từ phần đòn đánh chí mạng, sau khi tính giáp và giảm chí mạng', () => {
  const {P} = core.champions.Nilah;
  for (const crit of [0, 25, 50, 100]) {
    const gear = 'crit' + crit, base = sample('Nilah', {}, '').hit;
    const {hit} = sample('Nilah', {P, Q: 'p100'}, gear);
    close(hit.heal, base.hits * 2 * crit / 100 * .2);
    const protectedHit = sample('Nilah', {P}, gear, {...dummy, sum: w => w === 'drcrit' ? 25 : 0}).hit;
    close(protectedHit.heal, hit.heal * .75);
  }
});

test('Nilah đổi chí mạng sang xuyên giáp và tăng sát thương chiêu 1 theo đúng biến', () => {
  const {Q} = core.champions.Nilah;
  for (const crit of [0, 25, 50, 100]) {
    const {u, hit} = sample('Nilah', {Q}, 'crit' + crit);
    close(u.penLeft('pen'), 1 - .28 * crit / 100);
    const plain = sample('Nilah', {Q: 'p10~25+90~120ad r640 cd4'}).hit;
    close((hit.p - hit.hits) * (1 + u.penLeft('pen')), (plain.p - plain.hits) * 2 * (1 + crit / 100));
  }
});

test('hai phần chiêu cuối Nilah hồi theo chính sát thương gây ra, không lan sang đòn đánh và chiêu khác', () => {
  const {R} = core.champions.Nilah;
  const f = kitOf(core, 'Nilah').at(-1).f;
  assert.deepEqual(f.damage.map(d => d.terms[0].v), [[60, 160], [125, 325]]);
  for (const crit of [0, 25, 50, 100]) {
    const gear = 'crit' + crit;
    const base = sample('Nilah', {Q: 'p50'}, gear).hit, {hit} = sample('Nilah', {R, Q: 'p50'}, gear);
    close(hit.heal, (hit.p - base.p) * (.2 + .3 * crit / 100));
  }
});

test('chiêu cuối Samira chỉ hưởng 66,7% hút máu hiện có, chiêu 1 không hưởng', () => {
  const {Q, R} = core.champions.Samira;
  const one = sample('Samira', {Q}, 'lifesteal20').hit;
  close(one.heal, one.hits * .2);
  const full = sample('Samira', {R}, 'lifesteal20').hit;
  close(full.heal, (full.hits + (full.p - full.hits) * .667) * .2);
  close(sample('Samira', {R}).hit.heal, 0);
  assert.equal(kitOf(core, 'Samira').at(-1).f.over, 2.23);
});

test('Lee Sin chỉ được thêm sát thương và hút máu trong hai đòn sau mỗi lần kích hoạt', () => {
  const {W} = core.champions['Lee Sin'];
  const equal = as => sample('Lee Sin', {W, Q: 'p500 cd10'}, 'as' + as);
  const first = equal(0), fast = equal(150);
  assert.ok(fast.hit.hits > first.hit.hits);
  close(first.hit.m, fast.hit.m);
  close(first.hit.heal, fast.hit.heal);
  // 26/39/52/65, 20/30/40/50%, phép và vật lý cùng bị giảm một nửa.
  const attacks = first.hit.m / (45.5 / 2);
  close(attacks, 2 * (1 + 8 / 14.25 * .7));
  close(first.hit.heal, attacks * (first.u.ad + 45.5) / 2 * .35);
  close(sample('Lee Sin', {W, Q: 'noaa over10'}).hit.heal, 0);
});

test('Hecarim hồi từng nhịp và từ sát thương lên tướng ở trong vùng, giáp và kháng phép có thời hạn', () => {
  const {W} = core.champions.Hecarim;
  const f = kitOf(core, 'Hecarim').find(k => k.key === 'W').f;
  assert.deepEqual(f.effects.resist[0].terms[0].v, [6, 24]);
  const check = gear => sample('Hecarim', {W}, gear).hit;
  const base = check(''), heavy = check('hp1000');
  const times = base.m / (mid([12, 30]) / 2);
  close(heavy.heal - base.heal, times * 10);
  const up = 4 / 14.5;
  close(base.heal, times * 12.5 + (base.m + base.p * up) * .2);
  const offense = check('ad100');
  close(offense.heal, times * 12.5 + (offense.m + offense.p * up) * .22);
});

test('Viego hồi ở nhát chém thêm lên dấu, không hồi theo nhát đâm hay mọi đòn đánh', () => {
  const {Q} = core.champions.Viego, w = 'm100 cd8';
  const base = sample('Viego', {Q}), fast = sample('Viego', {Q}, 'as150');
  assert.ok(base.hit.heal > 0 && fast.hit.p > base.hit.p);
  close(fast.hit.heal, base.hit.heal);
  close(sample('Viego', {Q, W: 'noaa over10'}).hit.heal, 0);
  const marked = sample('Viego', {Q, W: w});
  assert.ok(marked.hit.heal > base.hit.heal);
  close(marked.hit.heal - base.hit.heal, (marked.hit.p - base.hit.p) * 1.35);
  close(sample('Viego', {Q}, '', {...dummy, hp: 500}).hit.heal, base.hit.heal);
});

test('chiêu 1 Samira dùng 150–165% khi chí mạng, độc lập với hút máu', () => {
  const {Q} = core.champions.Samira;
  const spell = gear => { const {hit} = sample('Samira', {Q}, gear); return hit.p - hit.hits; };
  close(spell('crit100'), spell('') * 1.5);
  close(spell('crit100 critdmg30'), spell('') * 1.65);
});

test('chiêu 2 Camille chỉ hồi máu từ mục tiêu trúng nửa ngoài', () => {
  const {W} = core.champions.Camille;
  const inner = sample('Camille', {W}, '', {...dummy, outer: false}).hit;
  const outer = sample('Camille', {W}, '', {...dummy, outer: true}).hit;
  close(inner.heal, 0);
  close(inner.p, outer.p);
  close(outer.heal, (outer.p - outer.hits) * .8);
});

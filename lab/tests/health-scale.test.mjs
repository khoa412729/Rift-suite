import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {read} from '../read.js';
import {unit, worth} from '../unit.js';
import {grind, strike} from '../score.js';
import {measure} from '../measure.js';

const {core} = loadData(), foe = {hp: 3000, armor: 0, mr: 0, sum: () => 0};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
const caster = (...parts) => unit(core, 'Annie', parts);
const calc = (u, token, target = foe) => worth(u, read(token).damage[0].terms, target);

test('mỗi 100 điểm chỉ số tăng hệ số theo máu, mỗi biến thay độc lập', () => {
  const u = caster('=ap100 ad200 armor35 mr20');
  const spells = [['apcur', .6 * foe.hp, 100], ['admax', foe.hp, u.ad], ['badmiss', .4 * foe.hp, 200],
    ['apown', u.hp, 100], ['barmax', foe.hp, 35], ['bmrmax', foe.hp, 20]];
  for (const [unit, hp, stat] of spells) {
    const t = 'm5' + unit;
    close(calc(u, t), hp * 0.05 * stat / 100);
    close(calc(u, t, {hp: foe.hp * 2}), calc(u, t) * (unit === 'apown' ? 1 : 2));
  }
  close(calc(u, 'p200+10miss+5badmiss+5apmiss'), 200 + (.1 + .1 + .05) * .4 * foe.hp);
  close(calc(u, 'p50+8max+2barmax+2bmrmax'), 50 + (.08 + .007 + .004) * foe.hp);
  close(calc(caster(), 'm1apmax'), 0);
  close(calc(caster('=ap200'), 'm4cur+1.5apcur'), .07 * .6 * foe.hp);
  assert.deepEqual(read('m4apmaxmax m4maxap').unknown, ['m4apmaxmax', 'm4maxap']);
});

test('hai cách viết hệ số bằng nhau trên cùng mục tiêu cho cùng sát thương và lợi thế theo máu', () => {
  const sample = (Q, hp) => {
    const c = {...core, champions: {Annie: {...core.champions.Annie, P: '', Q, W: '', E: '', R: ''}}, builds: {Annie: {mid: {items: ['=ap200']}}}};
    const u = unit(c, 'Annie', ['=ap200']);
    return [strike(c, u, {...foe, hp}).m, grind(c, u, foe), measure(c, 'Annie').deal.share];
  };
  for (const hp of [1000, 3000, 6000]) {
    const plain = sample('m10max', hp), scaled = sample('m5apmax', hp);
    assert.ok(plain.every(x => x > 0));
    for (let i = 0; i < plain.length; i++) close(scaled[i], plain[i]);
  }
});

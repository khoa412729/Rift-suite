import test from 'node:test';
import assert from 'node:assert/strict';
import {read, baseOf, manaOf} from '../read.js';

test('sát thương: loại, mức tăng theo bậc chiêu, phần cộng thêm, số lần trúng', () => {
  const [d] = read('p20~140+60ad*1.5').damage;
  assert.deepEqual(d, {when: [], type: 'p', terms: [{level: false, v: [20, 140], far: null, unit: ''}, {level: false, v: [60, 60], far: null, unit: 'ad'}], times: 1.5, guess: false});
});

test('điều kiện kích hoạt đứng trước, có thể lồng nhau', () => {
  assert.deepEqual(read('a:t30~45+25bad').damage[0].when, ['a']);
  assert.deepEqual(read('u:a:t17ad').damage[0].when, ['u', 'a']);
  assert.deepEqual(read('low:shield75bhp').effects.shield[0].when, ['low']);
});

test('L là tăng theo cấp tướng; dấu / tách phần của tướng đánh gần và đánh xa', () => {
  const [d] = read('3:pL150~210/120~168').damage;
  assert.deepEqual(d.when, ['3']);
  assert.deepEqual(d.terms, [{level: true, v: [150, 210], far: [120, 168], unit: ''}]);
  assert.deepEqual(read('a:p9/6cur').damage[0].terms[0], {level: false, v: [9, 9], far: [6, 6], unit: 'cur'});
});

test('hiệu ứng: trị số, phần trăm, thời gian kéo dài, phỏng đoán', () => {
  const f = read('slow40~60x1.5 pen35 armor30% knockup0.5? guard');
  assert.deepEqual(f.effects.slow[0].terms[0].v, [40, 60]);
  assert.deepEqual(f.effects.slow[0].for, [1.5, 1.5]);
  assert.equal(f.effects.armor[0].percent, true);
  assert.equal(f.effects.knockup[0].guess, true);
  assert.ok(f.has.has('guard') && f.has.has('slow'));
});

test('hồi chiêu, số lần tích, tầm, thời gian gây sát thương', () => {
  const f = read('m24~36+25bad*18 over4.5 noaa r325 ch2 cd14~8');
  assert.deepEqual([f.cd, f.charges, f.range, f.over], [[14, 8], 2, 325, 4.5]);
  assert.deepEqual([read('m1 @3 nocd').range, read('m1 @3 nocd').guessRange, read('m1 @3 nocd').cd], [900, true, null]);
});

test('từ sai chính tả bị báo ra, không lặng lẽ bỏ qua', () => {
  assert.deepEqual(read('stun1 xyz!').unknown, ['xyz!']);
});

test('chỉ số gốc: cấp 1 tới 15, tầm đánh đổi theo cấp, chỗ phỏng đoán', () => {
  const b = baseOf('630~2450 54~105 40~103 38~66 0.801~0.972 355 175 0.651');
  assert.deepEqual([b.hp, b.ad, b.armor, b.mr, b.as, b.ms, b.range, b.ratio, b.guess], [[630, 2450], [54, 105], [40, 103], [38, 66], [0.801, 0.972], 355, [175, 175], 0.651, false]);
  assert.deepEqual(baseOf('1~2 1~2 1~2 1~2 1~2 340 175~525? 0.6').range, [175, 525]);
  assert.equal(baseOf('1~2 1~2 1~2 1~2 1~2 340 550? 0.6').guess, true);
});

test('năng lượng: lượng và mức hồi từ cấp 1 tới 15, mức tiêu hao của từng chiêu', () => {
  assert.deepEqual(manaOf('345~1031 12~22'), {pool: [345, 1031], regen: [12, 22], guess: false});
  assert.deepEqual(manaOf('390~1080? 12~24?'), {pool: [390, 1080], regen: [12, 24], guess: true});
  assert.equal(manaOf(undefined), null, 'tướng không dùng năng lượng');
  assert.deepEqual(read('m1 mp55~70').effects.mp[0].terms[0].v, [55, 70]);
  assert.deepEqual(read('s:mp10~13').effects.mp[0].when, ['s']);
});

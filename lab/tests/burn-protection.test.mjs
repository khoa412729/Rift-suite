// Kỳ vọng chốt từ Riot 7.2, 4.4, I3/61 và phần Notes của Kiếm Ác Xà trên Wiki WR.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {strike, grind, sustained, teamOf, effort} from '../score.js';
import {componentEvent} from '../components.js';
import {burnWindow, magicEvent} from '../magic-items.js';
import {itemDebuff, itemProtection, shieldImpact} from '../item-debuffs.js';
import {equipmentSource} from '../sources.js';

const {core, builds, meta} = loadData(), ashes = 'Fated Ashes', mask = "Liandry's Torment", torch = 'Blackfire Torch';
const fang = "Serpent's Fang", trident = "Oceanid's Trident";
const hit = {source: 'ability', target: 'champion', damage: 30, type: 'm', group: false};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' ≠ ' + b);
const changed = patch => ({...core, yard: core, shop: {...core.shop, effects: {...core.shop.effects, [ashes]: {...core.shop.effects[ashes], ...patch}}}});

test('Tro Tàn tách tổng Riot 7.2 khỏi từng số trên ảnh, chỉ kích khi đã gây sát thương kỹ năng', () => {
  for (const key of ['magicAt72', 'monsterMagicAt72']) assert.equal(equipmentSource(core, ashes, key).status, 'official');
  const cast = (target, args, c = core) => componentEvent(c, ashes, {kind: 'damagingAbility', target, damage: 10, ...args});
  for (const target of ['champion', 'minion']) assert.deepEqual(cast(target), {magic: 15, over: 3});
  for (const target of ['epic', 'largeMonster', 'monster']) {
    assert.deepEqual(cast(target), {magic: 60, over: 3, assumedAdditional: true});
    assert.deepEqual(cast(target, {}, changed({monsterReplacesBase: true})), {magic: 45, over: 3});
    assert.deepEqual(cast(target, {}, changed({monsterReplacesBase: false})), {magic: 60, over: 3});
    assert.equal(cast(target, {}, changed({monsterMagicAt72: -1})), null);
  }
  for (const damage of [0, null, -1, NaN, Infinity]) assert.equal(cast('monster', {damage}), null);
  for (const kind of ['attackHit', 'empoweredAttack']) assert.equal(cast('champion', {kind}), null);
  assert.equal(cast('turret'), null);
  assert.equal(cast('champion', {spellShieldBlocked: true}), null);
  assert.equal(equipmentSource(changed({magicAt72: 90}), ashes, 'magicAt72').status, 'unknown');
});

test('một chiêu nhiều phần chỉ kích Tro Tàn một lần, đòn cường hóa không kích. Trên quái chỉ dùng tổng một lần', () => {
  const dummy = {hp: 1000, armor: 0, mr: 0, sum: () => 0};
  const delta = (R, book = core, monster = false) => {
    const c = {...book, champions: {...book.champions, Lux: {base: core.champions.Lux.base, P: '', Q: '', W: '', E: '', R}}};
    const apply = p => monster ? grind(c, unit(c, 'Lux', [p]), dummy) : strike(c, unit(c, 'Lux', [p]), dummy).m;
    return apply(ashes) - apply('=ap30');
  };
  close(delta('m50 m50'), 15 * 0.95);
  close(delta('m100', changed({magicAt72: 33})), 33 * 0.95);
  close(delta('n:m20'), 0);
  close(delta(''), 0);
  close(delta('m50 m50 cd30', core, true), 60 * sustained(1.5, 3, 30) / 30);
  close(delta('m100 cd30', changed({monsterReplacesBase: true}), true), 45 * sustained(1.5, 3, 30) / 30);
});

test('cùng mục tiêu, hai lần đốt chồng nhau chỉ kéo dài thời gian. Phân biệt nguồn đòn và kỹ năng', () => {
  const on = (item, target, source = 'ability', hits = [0, 1], seconds = 6) =>
    burnWindow(core, unit(core, 'Lux', [item]), item, {target, hp: 2000}, hits.map(time => ({time, source, damage: 100})), seconds);
  for (const target of ['champion', 'minion', 'monster', 'largeMonster', 'epic']) {
    const monster = !['champion', 'minion'].includes(target);
    close(on(mask, target).magic, 160);
    close(on(mask, target, 'empowered').magic, 160);
    close(on(torch, target).magic, (monster ? 41.6 : 21.6) * 4);
    close(on(ashes, target).magic, (monster ? 20 : 5) * 4);
    close(on(torch, target, 'empowered').magic, 0);
    close(on(ashes, target, 'attack').magic, 0);
  }
  close(on(mask, 'epic', 'ability', [0, 0], 3).magic, 120);
  close(on(mask, 'epic', 'ability', [0, 3], 6).magic, 240);
  close(on(mask, 'epic', 'ability', [2], 3).magic, 40);
  assert.equal(on(mask, 'epic', 'ability', [-1]), null);
  assert.equal(on(mask, 'epic', 'ability', [0], -1), null);
  for (const n of [mask, torch]) {
    const u = unit(core, 'Lux', [n]);
    assert.equal(magicEvent(core, u, n, {...hit, hp: 2000, spellShieldBlocked: true}), null);
  }
});

test('Kiếm Ác Xà làm mới khi đánh lại, cắt khiên cũ một lần. Khiên phép chặn được đòn thì không áp dụng', () => {
  const u = unit(core, 'Garen', [fang]);
  const cut = patch => itemProtection(core, u, {...hit, ...patch}, {existing: 100, fresh: 100, heal: 0});
  for (const key of ['refreshes', 'beforeDamage', 'blockedBySpellShield']) assert.equal(equipmentSource(core, fang, key).status, 'sourced');
  close(cut({previousHitAgo: 2.99}).existing, 100);
  close(cut({previousHitAgo: 2.99, elapsed: 2.99}).fresh, 55);
  close(cut({previousHitAgo: 3}).existing, 55);
  close(cut({previousHitAgo: 3, elapsed: 3}).fresh, 100);
  assert.equal(cut({previousHitAgo: -1}), null);
  assert.equal(cut({previousHitAgo: 2, alreadyAffected: false}), null);
  assert.equal(itemDebuff(core, u, fang, {...hit, spellShieldBlocked: true}), null);
  assert.deepEqual(cut({spellShieldBlocked: true}), {existing: 100, fresh: 100, heal: 0});
  close(cut({spellShieldBlocked: true, previousHitAgo: 2, elapsed: 0.99}).fresh, 55);
  close(cut({spellShieldBlocked: true, previousHitAgo: 2, elapsed: 1}).fresh, 100);
  assert.equal(cut({spellShieldBlocked: true, previousHitAgo: -1}), null);
});

test('không xóa khiên đã biết khỏi mục tiêu nếu thiếu thông tin về kích hoạt phá khiên', () => {
  const c = {...core, builds, meta}, team = teamOf(c, 'Lux', {baron: 'Darius'});
  const pace = (hit, id = 'Darius') => {
    const equipmentShield = {id, existing: 300, fresh: 0, hit};
    const u = unit(c, 'Lux', [trident], null, {equipmentShield});
    return effort(c, {...u, met: new Map()}, team, false).pace;
  };
  const noCut = pace({...hit, alreadyAffected: true});
  close(pace({...hit, alreadyAffected: false, group: undefined}), noCut);
  close(pace({...hit, spellShieldBlocked: true}), noCut);
  assert.ok(pace({...hit, alreadyAffected: false}) > noCut);
  assert.ok(pace(hit, 'Braum') > noCut);
});

test('Kiếm Ác Xà cắt trước khi trừ sát thương đã qua kháng. Đinh Ba chưa đủ căn cứ để chọn thứ tự', () => {
  const event = {existing: 100, ...hit, alreadyAffected: false};
  const resolve = (item, patch = {}, data = core) => shieldImpact(data, unit(data, 'Garen', [item]), item, {...event, ...patch});
  const first = resolve(fang);
  close(first.removed, 45);
  close(first.absorbed, 30);
  close(first.remaining, 25);
  close(first.through, 0);
  const overflow = resolve(fang, {damage: 80});
  close(overflow.absorbed, 55);
  close(overflow.through, 25);
  close(overflow.remaining, 0);
  assert.deepEqual(resolve(fang, {spellShieldBlocked: true}), {removed: 0, absorbed: 0, remaining: 100, through: 0});
  assert.equal(resolve(trident), null);
  const book = structuredClone(core);
  book.shop.effects[fang].beforeDamage = false;
  assert.equal(resolve(fang, {}, book), null);
  const updated = resolve(fang, {alreadyAffected: true});
  close(updated.removed, 0);
  close(updated.remaining, 70);
});

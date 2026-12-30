// Ghi chép ảnh 2/5, 6, 13–14, 18–21, 25, 29, 33, 59. Riot 3.4a, 4.4, 7.2, 7.2e, 7.3.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {loadData} from '../../app/build.mjs';
import {componentEvent} from '../components.js';
import {equipmentSource} from '../sources.js';
import {read} from '../read.js';

const {core} = loadData();
const bami = "Bami's Cinder", shard = 'Kircheis Shard', ashes = 'Fated Ashes', hex = 'Hextech Alternator';
const seek = "Seeker's Armguard", chapter = 'Lost Chapter', catalyst = 'Catalyst of Aeons', mask = 'Haunting Guise';
const event = (name, kind, args = {}) => componentEvent(core, name, {kind, ...args});
const attacked = {target: 'champion', ranged: false};
const changed = (name, args, change) => {
  const book = {...core, shop: structuredClone(core.shop), yard: core};
  change(book.shop.parts, book.shop.effects[name]);
  assert.equal(equipmentSource(book, name).status, 'unknown');
  return componentEvent(book, name, args);
};

test('Bami xét mỗi giây ở gần, chỉ nhân 1,15 cho lính hoặc quái, chưa suy dãy cấp giữa', () => {
  const burn = (target, level, inCombat = true) => event(bami, 'nearby', {target, level, inCombat});
  assert.equal(burn('champion', 1).magicPerSecond, 10);
  assert.equal(burn('champion', 15).magicPerSecond, 20);
  for (const target of ['minion', 'monster']) assert.equal(burn(target, 15).magicPerSecond, 23);
  for (const args of [['structure', 15], ['champion', 8], ['monster', 1, false]]) assert.equal(burn(...args), null);
  const hit = {kind: 'nearby', target: 'monster', level: 1, inCombat: true};
  assert.equal(equipmentSource(core, bami, 'outOfCombat').status, 'unknown');
  assert.equal(changed(bami, hit, (_, r) => r.inCombat = null), null);
  assert.equal(changed(bami, hit, (_, r) => r.minionMonsterMultiplier = 2).magicPerSecond, 20);
  assert.equal(changed(bami, {...hit, target: 'champion'}, (_, r) => r.minionMonsterMultiplier = 2).magicPerSecond, 10);
});

test('không tự cộng Tro Tàn theo lần bấm chiêu khi ảnh và thông báo chênh nhau', () => {
  const r = core.shop.effects[ashes];
  assert.deepEqual([r.magicShown, r.magicAt72, r.monsterMagicShown, r.monsterMagicAt72], [5, 15, 15, 45]);
  assert.equal(read(core.shop.parts[ashes]).damage.length, 0);
  assert.equal(event(ashes, 'cast', attacked), null);
  for (const target of ['champion', 'monster']) assert.deepEqual(event(ashes, 'damagingAbility', {target}), {magic: null, over: 3});
  assert.equal(equipmentSource(core, ashes, 'magic').status, 'conflict');
  assert.equal(equipmentSource(core, ashes, 'monsterMagic').status, 'conflict');
  assert.equal(equipmentSource(core, ashes, 'tickSeconds').status, 'unknown');
});

test('Kircheis chỉ gây sát thương lên tướng, giảm thời gian đang hồi theo từng đòn', () => {
  const hit = {target: 'champion', remaining: 0};
  assert.deepEqual(event(shard, 'damage', hit), {magic: 40, cooldown: 25});
  for (const a of [{remaining: 1}, {target: 'monster'}, {remaining: -1}, {remaining: '0'}]) assert.equal(event(shard, 'damage', {...hit, ...a}), null);
  for (const [remaining, expected] of [[25, 24], [1, 0], [0.7, 0]]) assert.deepEqual(event(shard, 'attack', {remaining}), {remaining: expected});
  assert.deepEqual(changed(shard, {kind: 'attack', remaining: 4}, (_, r) => r.cooldownReductionPerAttack = 2), {remaining: 2});
});

test('Máy Chuyển Pha Hextech cần chiêu gây sát thương hoặc đòn cường hóa lên tướng', () => {
  for (const kind of ['damagingAbility', 'empoweredAttack']) {
    const hit = {target: 'champion', ready: true, level: 1};
    assert.deepEqual(event(hex, kind, hit), {magic: 25, cooldown: 20});
    assert.deepEqual(event(hex, kind, {...hit, level: 15}), {magic: 60, cooldown: 20});
    for (const patch of [{ready: false}, {target: 'monster'}, {level: 7}, {level: 16}, {kind: 'attackHit'}]) assert.equal(event(hex, kind, {...hit, ...patch}), null);
    assert.equal(changed(hex, {kind, ...hit}, parts => parts[hex] = parts[hex].replace('25~60', '30~70')).magic, 30);
  }
});

test('Búa Gỗ cần đánh trúng, không cộng dồn, tách cận chiến và đánh xa. Cung Gỗ gây vật lý', () => {
  assert.deepEqual(event('Phage', 'attackHit', attacked), {ms: 20, duration: 2, stacks: false});
  assert.deepEqual(event('Phage', 'attackHit', {...attacked, ranged: true}), {ms: 10, duration: 2, stacks: false});
  assert.equal(event('Phage', 'attack', attacked), null);
  assert.equal(event('Phage', 'attackHit', {target: 'champion'}), null);
  assert.deepEqual(event('Recurve Bow', 'attackHit', attacked), {physical: 15});
  assert.equal(event('Recurve Bow', 'attack', attacked), null);
});

test('mỗi lần lên cấp, mất máu vì tướng địch và tiêu năng lượng có điều kiện riêng', () => {
  assert.deepEqual(event(chapter, 'levelUp', {maxMana: 1500}), {mana: 300, over: 3});
  assert.equal(event(chapter, 'levelUp', {maxMana: -5}), null);
  assert.equal(event(chapter, 'spend', {maxMana: 100}), null);
  assert.deepEqual(event(catalyst, 'damageTaken', {source: 'champion', taken: 300}), {mana: 45});
  assert.equal(event(catalyst, 'damageTaken', {source: 'monster', taken: 300}), null);
  for (const [spent, heal] of [[5, 1], [75, 15], [100, 15]]) assert.deepEqual(event(catalyst, 'spend', {spent}), {heal});
  assert.deepEqual(changed(catalyst, {kind: 'spend', spent: 200}, (_, r) => r.healthCap = 12), {heal: 12});
});

test('Mặt Nạ Ma Ám chỉ tăng theo giây giao tranh tướng, không vượt trần', () => {
  for (const [seconds, amp] of [[0.99, 0], [1, 0.02], [2, 0.04], [3, 0.06], [8, 0.06]])
    assert.deepEqual(event(mask, 'combat', {target: 'champion', seconds}), {amp});
  assert.equal(event(mask, 'combat', {target: 'monster', seconds: 4}), null);
  assert.equal(event(mask, 'combat', {target: 'champion', seconds: -1}), null);
  assert.deepEqual(changed(mask, {kind: 'combat', target: 'champion', seconds: 2}, (_, r) => r.interval = 2), {amp: 0.02});
});

test('Giáp Tay Seeker có giới hạn hành động 2,5 giây và hồi riêng 150 giây từ 7.2e', () => {
  const state = {ready: true, elapsed: 2.49};
  const result = event(seek, 'active', state);
  assert.deepEqual(result, {duration: 2.5, cooldown: 150, whileActive: ['untargetable', 'invulnerable', 'noMovement', 'noAttacks', 'noCasts', 'noItems']});
  for (const patch of [{ready: false}, {elapsed: -1}, {elapsed: 2.5}]) assert.equal(event(seek, 'active', {...state, ...patch}), null);
  assert.equal(event("Zhonya's Hourglass", 'active', state), null);
});

test('chỉ nhận nguồn theo trường và không áp giá trị mặc định cho thành phần chưa có sự kiện', () => {
  assert.equal(Object.keys(core.shop.parts).length, 48);
  for (const name of Object.keys(core.shop.parts)) assert.equal(event(name, 'unknown'), null);
  for (const [name, field] of [[shard, 'cooldownReductionPerAttack'], [mask, 'damageAmpStep'], [hex, 'on'], [bami, 'minionMonsterMultiplier'],
    [chapter, 'levelUpMana'], [seek, 'cd'], ['Recurve Bow', 'onHitPhysical']]) assert.equal(equipmentSource(core, name, field).status, 'official', name);
  assert.equal(equipmentSource(core, 'Phage', 'stacks').status, 'sourced');
  assert.equal(equipmentSource(core, catalyst, 'healthCap').status, 'sourced');
  assert.equal(equipmentSource(core, seek, 'recipe').status, 'conflict');
  assert.equal(event('toString', 'attackHit', attacked), null);
});

test('không suy cơ chế khi dòng cập nhật mất đơn vị, hệ số hoặc điều kiện', () => {
  const hit = {kind: 'attackHit', target: 'champion', ranged: true};
  assert.equal(changed('Phage', hit, p => p.Phage = p.Phage.replace('20/10x2', '20x2')), null);
  assert.equal(changed(mask, {kind: 'combat', target: 'champion', seconds: 12}, (_, r) => r.damageAmpStep = 2), null);
  assert.equal(changed(chapter, {kind: 'levelUp', maxMana: 1500}, (_, r) => r.levelUpMana = 20), null);
  assert.equal(changed(catalyst, {kind: 'spend', spent: 100}, (_, r) => r.healthCap = null), null);
  assert.equal(changed(bami, {kind: 'nearby', target: 'monster', level: 15, inCombat: true}, (_, r) => r.minionMonsterMultiplier = -5), null);
  assert.equal(changed(hex, {kind: 'damagingAbility', target: 'champion', ready: true, level: 1}, p => p[hex] = p[hex].replace('L25', '25')), null);
});

test('đối chiếu hệ số và thời lượng của mười thành phần với đúng ảnh đã ghim nếu có bản lưu', t => {
  const book = core.itemSources, file = book.image[2].split('#')[0], {parts, effects} = core.shop;
  const git = args => spawnSync('git', args, {cwd: new URL('../../', import.meta.url), encoding: 'utf8', maxBuffer: 3e6});
  if (git(['cat-file', '-e', book.archive + '^{commit}']).status !== 0) return t.skip('Không có bản lưu cục bộ');
  const rows = JSON.parse(git(['show', book.archive + ':' + file]).stdout).observations;
  const photo = n => {
    const [fileId, i] = book.items[n].image[0].split('/');
    assert.equal(fileId, '2');
    return rows[i].effect;
  };
  const f = n => read(parts[n]), range = n => f(n).damage[0].terms[0].v;
  const ms = f('Phage').effects.ms[0], hit = photo('Phage');
  assert.deepEqual([ms.terms[0].v[0], ms.terms[0].far[0], ms.for[0], effects.Phage.stacks],
    [hit.attack_hit_move_speed_flat, hit.attack_hit_move_speed_flat * hit.ranged_multiplier, hit.duration_seconds, hit.stacks]);
  assert.equal(range('Recurve Bow')[0], photo('Recurve Bow').bonus_physical_damage);
  for (const n of [hex, shard, seek]) assert.equal(f(n).cd[0], photo(n).cooldown_seconds);
  assert.equal(f(seek).effects.stasis[0].terms[0].v[0], photo(seek).duration_seconds);
  assert.deepEqual(range(hex), photo(hex).bonus_magic_damage_range);
  assert.equal(range(shard)[0], photo(shard).bonus_magic_damage);
  assert.equal(effects[shard].cooldownReductionPerAttack, photo(shard).cooldown_reduction_per_attack_seconds);
  assert.deepEqual(range(bami), photo(bami).nearby_enemy_magic_damage_per_second_range);
  assert.equal(effects[bami].minionMonsterMultiplier, photo(bami).minion_monster_damage_multiplier);
  assert.deepEqual([effects[mask].interval, effects[mask].damageAmpStep, f(mask).effects.amp[0].terms[0].v[0] / 100],
    [photo(mask).step_seconds, photo(mask).damage_amp_step_fraction, photo(mask).damage_amp_cap_fraction]);
  assert.deepEqual([effects[chapter].levelUpMana, effects[chapter].duration], [photo(chapter).mana_restore_max_mana_ratio, photo(chapter).duration_seconds]);
  assert.deepEqual([effects[catalyst].championDamageToMana, effects[catalyst].spentManaToHealth, effects[catalyst].healthCap],
    [photo(catalyst).mana_restore_damage_from_enemy_champion_ratio, photo(catalyst).health_restore_mana_spent_ratio, photo(catalyst).health_restore_cap_per_event]);
  assert.deepEqual([effects[ashes].magicShown, effects[ashes].monsterMagicShown, f(ashes).over],
    [photo(ashes).bonus_magic_damage_displayed, photo(ashes).bonus_magic_damage_to_monsters_displayed, photo(ashes).duration_seconds]);
});

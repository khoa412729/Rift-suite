// Ảnh Items2 60/66, Items3 48/59/91–94. Riot Tốc Chiến 7.2, 7.3, 7.3g.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {read} from '../read.js';
import {unit} from '../unit.js';
import {gift, hosts} from '../aid.js';
import {aidEvent} from '../aid-items.js';
import {equipmentSource} from '../sources.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const censer = 'Ardent Censer', staff = 'Staff of Flowing Water', echoes = 'Echoes of Helia', relay = 'Harmonic Echo';
const mandate = 'Imperial Mandate', nova = 'Cryptbloom', shurelya = "Shurelya's Battlesong", redemption = 'Redemption';
const f = n => read(core.items[n]);
const testEvent = (n, event) => aidEvent(core, f(n), event);
const aid = {kind: 'heal', target: 'ally'};
const equip = (n, parts = []) => unit(core, n, parts);
const benefit = (n, parts, event) => gift(core, equip(n, parts), false, event);
const active = {kind: 'active', ready: true, target: 'ally', inArea: true};

test('mua trang bị chưa tự nhận chỉ số cần đồng minh, hiệu ứng đúng cho cả hai người trong sáu giây', () => {
  const u = equip('Lulu', [censer, staff]);
  assert.equal(u.sum('as'), 0);
  assert.equal(u.sum('ap'), 100);
  assert.equal(u.sum('haste'), 10);
  assert.equal(u.fx[0].damage.length, 0);
  for (const [n, stats] of [[censer, {as: 25, onHitMagic: 25}], [staff, {ap: 40, haste: 15}]]) {
    for (const kind of ['heal', 'shield']) {
      const expected = {owner: stats, ally: stats, duration: 6};
      assert.deepEqual(testEvent(n, {...aid, kind}), expected);
      assert.deepEqual(testEvent(n, {...aid, kind, elapsed: 5.99}), expected);
      for (const patch of [{elapsed: 6}, {elapsed: -1}, {target: 'self'}, {target: 'minion'}, {kind: 'damage'}]) assert.equal(testEvent(n, {...aid, kind, ...patch}), null);
    }
  }
});

test('ước lượng trao chỉ số cần có chiêu phù hợp, sự kiện tự hồi không kích hoạt, không nhân đôi khi đổi người nhận', () => {
  for (const n of [staff, censer]) assert.equal(benefit('Leona', [n]), '');
  const items = [censer, staff];
  const cast = read(benefit('Lulu', items, aid)), self = read(benefit('Lulu', items, {...aid, target: 'self'}));
  assert.equal(cast.damage.length, 1);
  assert.equal(cast.effects.ap.length, 1);
  assert.equal(cast.effects.haste.length, 1);
  assert.equal(self.damage.length, 0);
  assert.equal(self.effects.ap, undefined);
  assert.equal(self.effects.haste, undefined);
  const only = gift(core, unit(core, 'Lulu', items, ['spells']));
  assert.equal(read(only).effects.ap, undefined);
});

test('Helia chỉ tích sát thương trước giảm trừ lên tướng, tiêu toàn bộ số tích khi hồi hay chắn cho người khác', () => {
  assert.equal(f(echoes).cd, null);
  assert.equal(f(echoes).effects.mend, undefined);
  const add = {kind: 'damage', target: 'enemy', stored: 10, rawDamage: 200};
  assert.deepEqual(testEvent(echoes, add), {stored: 70});
  assert.equal(testEvent(echoes, {...add, target: 'monster'}), null);
  assert.equal(testEvent(echoes, {...add, rawDamage: -10}), null);
  for (const [ownerLevel, stored] of [[1, 80], [15, 250]]) assert.deepEqual(testEvent(echoes, {...add, ownerLevel, rawDamage: 1000}), {stored});
  assert.equal(testEvent(echoes, {...add, ownerLevel: 7, rawDamage: 1000}), null);
  assert.deepEqual(testEvent(echoes, {...aid, kind: 'shield', stored: 68}), {stored: 0, ally: {heal: 68}});
  assert.equal(testEvent(echoes, {...aid, target: 'self', stored: 68}), null);
  assert.equal(testEvent(echoes, {...aid, stored: 250, ownerLevel: 1}), null);
  assert.equal(testEvent(echoes, aid), null);
  assert.equal(benefit('Leona', [echoes]), '');
  assert.notEqual(benefit('Lulu', [echoes], {...aid, stored: 100}), benefit('Lulu', [echoes], {...aid, stored: 0}));
});

test('Vọng Âm Hòa Điệu chuyển đúng tỷ lệ, loại chủ và mục tiêu gốc, chưa biết thứ tự thì không chọn hộ', () => {
  const target = {id: 'Tristana', distance: 800, hpFraction: 0.5};
  const send = others => ({...aid, amount: 200, others});
  assert.deepEqual(testEvent(relay, send([target])), {recipient: 'Tristana', ally: {heal: 60}});
  assert.deepEqual(testEvent(relay, {...send([]), kind: 'shield'}), {recipient: 'initial', ally: {shield: 70}});
  assert.deepEqual(testEvent(relay, send([{...target, distance: 801}, {...target, self: true}, {...target, initial: true}])), {recipient: 'initial', ally: {heal: 60}});
  const competing = {...target, id: 'Lee Sin', distance: 700, hpFraction: 0.7};
  assert.equal(testEvent(relay, send([competing, target])), null);
  assert.equal(testEvent(relay, send([target, competing])), null);
  assert.equal(testEvent(relay, {...aid, amount: 200}), null);
  assert.equal(testEvent(relay, {...send([]), target: 'self'}), null);
});

test('Trát Lệnh thêm hồi chiêu riêng cho chiêu khống chế, dấu chỉ trên tướng địch trong bốn giây', () => {
  assert.equal(equip('Leona', [mandate]).sum('haste'), 20);
  assert.deepEqual(testEvent(mandate, {kind: 'ability', control: true}), {haste: 20});
  assert.equal(testEvent(mandate, {kind: 'ability', control: false}), null);
  const mark = {kind: 'control', target: 'enemy', elapsed: 3.99};
  assert.deepEqual(testEvent(mandate, mark), {takenPct: 7, duration: 4});
  assert.equal(testEvent(mandate, {...mark, elapsed: 4}), null);
  assert.equal(testEvent(mandate, {...mark, target: 'monster'}), null);
  assert.doesNotMatch(benefit('Master Yi', [mandate]), /amp/);
});

test('Hoa Tử Linh cần mục tiêu vừa trúng sát thương chết và đồng minh nằm trong vùng hồi', () => {
  const death = {kind: 'enemyDeath', sinceDamage: 2.99, ownerAP: 200, inArea: true, ready: true};
  assert.deepEqual(testEvent(nova, death), {ally: {heal: 140}, cooldown: 60});
  for (const patch of [{sinceDamage: 3.01}, {ready: false}, {inArea: false}, {kind: 'damage'}, {sinceDamage: -1}]) assert.equal(testEvent(nova, {...death, ...patch}), null);
  assert.equal(benefit('Leona', [nova]), '');
  assert.match(benefit('Leona', [nova], death), /heal/);
});

test('hai kích hoạt xét đúng thời điểm, khu vực, trạng thái chết và cấp người nhận', () => {
  const speed = equip('Lulu', [shurelya]);
  assert.equal(speed.sum('ms'), 0);
  assert.equal(speed.sum('msp'), 4);
  assert.deepEqual(testEvent(shurelya, active), {ally: {msp: 30}, duration: 4, cooldown: 60});
  for (const event of [{elapsed: 4}, {inArea: false}, {ready: false}, {dead: true}]) assert.equal(testEvent(shurelya, {...active, ...event}), null);
  const impact = {...active, elapsed: 2.5, dead: true, ownerLevel: 15, targetLevel: 1};
  assert.deepEqual(testEvent(redemption, impact), {ally: {heal: 150}, cooldown: 60});
  assert.deepEqual(testEvent(redemption, {...impact, targetLevel: 15}), {ally: {heal: 350}, cooldown: 60});
  assert.deepEqual(testEvent(redemption, {...impact, target: 'enemy', maxHealth: 2400}), {trueDamage: 240, cooldown: 60});
  for (const event of [{elapsed: 2.49}, {targetLevel: 8}, {inArea: false}, {ready: false}, {target: 'monster'}]) assert.equal(testEvent(redemption, {...impact, ...event}), null);
});

test('đổi riêng từng chỉ số và thời lượng chỉ làm đổi đúng hiệu ứng', () => {
  const use = changes => aidEvent(core, read(core.items[staff].replace(...changes)), aid);
  for (const [changes, expected] of [[['ap50', 'ap100'], 40], [['o:ap40', 'o:ap41'], 41]]) assert.equal(use(changes).owner.ap, expected);
  assert.equal(use(['bless6', 'bless4']).duration, 4);
  assert.equal(testEvent(staff, aid).duration, 6);
});

test('không gán nhịp hồi Vương Miện Khúc Ca khi chưa có dữ liệu giao tranh của đồng minh', () => {
  const tick = core.shop.grown['Whispering Circlet'].facts;
  assert.ok(read(tick).effects.mend.some(e => e.when.includes('s')));
  assert.equal(benefit('Leona', ['=' + tick]), '');
  assert.equal(benefit('Leona', ['=' + tick], aid), '');
});

test('trạng thái sai kiểu hoặc sai ngưỡng chưa đủ để áp dụng hiệu ứng', () => {
  for (const patch of [{inArea: 1}, {ready: 'false'}]) assert.equal(testEvent(shurelya, {...active, ...patch}), null);
  assert.equal(testEvent(mandate, {kind: 'ability', control: 'false'}), null);
  assert.equal(testEvent(echoes, {kind: 'damage', target: 'enemy', rawDamage: 10, stored: 0, ownerLevel: 16}), null);
  assert.equal(testEvent(nova, {kind: 'enemyDeath', target: 'minion', sinceDamage: 2, ownerAP: 200, inArea: true, ready: true}), null);
  assert.equal(testEvent("Mikael's Blessing", active), null);
});

test('đọc trạng thái theo lần trao và giữ riêng mục tiêu ban đầu với người nhận Vọng Âm', () => {
  const cast = event => gift(core, unit(core, 'Leona', [relay], null, {aid: event}));
  const single = {...aid, amount: 500, others: []}, spread = {...single, others: [{id: 'Ashe', distance: 450, hpFraction: 0.5}]};
  assert.match(cast(single), /heal/);
  assert.equal(cast({...single, target: 'self'}), '');
  assert.equal(cast(spread), '');
  assert.equal(cast({...spread, recipient: 'Ashe'}), cast(single));
  assert.equal(cast({...spread, recipient: 'Lux'}), '');
  const withEvent = (n, aid) => gift(core, unit(core, 'Lulu', [n], null, {aid}));
  assert.equal(withEvent(censer, aid), benefit('Lulu', [censer], aid));
  assert.doesNotMatch(withEvent(censer, {...aid, elapsed: 6}), /a:m/);
});

test('chỉ gắn nguồn đúng trường công bố, không coi tầm do ảnh cung cấp là Riot xác nhận', () => {
  for (const [n, key] of [[staff, 'bless'], [censer, 'grantAs'], [nova, 'nova'], [echoes, 'siphon'], [mandate, 'controlhaste'],
    [relay, 'relay'], [redemption, 'targetlevel'], [shurelya, 'bonusMsp']]) assert.equal(equipmentSource(core, n, key).status, 'official', n);
  assert.equal(equipmentSource(core, relay, 'range').status, 'sourced');
  assert.equal(equipmentSource(core, relay, 'tieBreak').status, 'unknown');
});

test('sự kiện chuyển cho người khác chưa chứng minh họ cũng nhận tất cả hiệu ứng của mục tiêu gốc', () => {
  const inventory = [staff, censer, echoes, relay];
  const e = {...aid, amount: 200, stored: 80, others: [{id: 'Ashe', hpFraction: 0.5, distance: 250}], recipient: 'Ashe'};
  const sent = benefit('Leona', inventory, e);
  assert.match(sent, /heal/);
  assert.doesNotMatch(sent, /as|haste|ap|a:m/);
  assert.equal(sent, benefit('Leona', inventory, {...e, stored: 0}));
  const original = benefit('Leona', inventory, {...e, recipient: 'initial'});
  assert.match(original, /a:m/);
  assert.match(original, /haste/);
});

test('vẫn có thể đọc dòng trang bị khi lớp cập nhật cục bộ thiếu một nửa công thức', () => {
  for (const [text, event] of [['ally siphon30', aid], ['ally controlhaste20 mark7', {kind: 'control', target: 'enemy'}],
    ['ally nearallies cd60', active], ['ally relay mend30%', {...aid, amount: 100, others: []}],
    ['ally targetlevel windup2.5', {...active, targetLevel: 1, elapsed: 3}]]) {
    assert.equal(aidEvent(core, read(text), event), null);
  }
});

test('thay điều kiện kích hoạt ngay trên cùng bộ không dùng lại người nhận đã tính trước', () => {
  const ally = {dragon: 'Ashe'}, enemy = {dragon: 'Draven', support: 'Nami'};
  const run = event => hosts(core, unit(core, 'Leona', [censer], null, {aid: event}), ally, enemy);
  const buffed = run(aid), expired = run({...aid, elapsed: 6});
  assert.ok(buffed[0].lift > expired[0].lift);
  assert.deepEqual(run(aid), buffed);
});

test('trạng thái hồi hoặc chắn cho người khác cấp cả người mang trong 6 giây, không cấp lại từ người nhận lan', async () => {
  const {strike} = await import('../score.js');
  const x = (event, drop = null, d = core) => unit(d, 'Lulu', [staff, censer], drop, {aid: event});
  const stats = u => ['ap', 'haste', 'as'].map(k => u.sum(k));
  const before = [100, 10, 0], after = [140, 25, 25];
  for (const kind of ['heal', 'shield']) {
    const cast = {...aid, kind};
    assert.deepEqual(stats(x(cast)), after);
    assert.deepEqual(stats(x({...cast, elapsed: 5.999})), after);
    assert.deepEqual(stats(x({...cast, elapsed: 6})), before);
    assert.deepEqual(stats(x({...cast, target: 'self'})), before);
    assert.deepEqual(stats(x({...cast, recipient: 'secondary'})), before);
    assert.deepEqual(stats(x(cast, ['hits'])), [140, 25, 0]);
  }
  const dummy = {hp: 3000, armor: 0, mr: 0, sum: () => 0}, d = structuredClone(core);
  d.items[censer] = d.items[censer].replace('aidmagic25', 'aidmagic0');
  assert.ok(strike(core, x(aid), dummy).m > strike(d, x(aid, null, d), dummy).m);
  assert.equal(strike(core, x(), dummy).m, strike(d, x(undefined, null, d), dummy).m);
  assert.deepEqual(stats(x()), before);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {amounts} from '../role.js';
import {effort, teamOf} from '../score.js';
import {joins} from '../team.js';
import {kitOf, unit, worth} from '../unit.js';
import {change, locate} from '../revise.js';
import {manaOf} from '../read.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
const hit = (u, key) => worth(u, kitOf(core, u.name).find(k => k.key === key).f.damage[0].terms, u);

test('năng lượng đến từ đúng tướng và trang bị, không cho tướng không dùng năng lượng', () => {
  for (const [name, c] of Object.entries(core.champions)) {
    const pool = manaOf(c.mana)?.pool;
    const bare = unit(core, name, []), more = unit(core, name, ['=mana100']);
    if (!pool) { assert.equal(bare.mana, 0, name); assert.equal(more.mana, 0, name); continue; }
    assert.ok(bare.mana > pool[0] && bare.mana < pool[1], name);
    close(more.mana, bare.mana + 100);
  }
});

test('đổi duy nhất năng lượng gốc thì các món đổi năng lượng thành chỉ số tính theo mức mới', () => {
  const name = 'Ahri', c = core.champions[name], mana = c.mana.replace(/^\d+~\d+/, s => s.split('~').map(x => Number(x) + 100).join('~'));
  const other = {...core, champions: {...core.champions, [name]: {...c, mana}}};
  for (const [item, k, gain] of [['Manamune', 'ad', 2], ["Archangel's Staff", 'ap', 1], ["Winter's Approach", 'hp', 15], ['Fimbulwinter', 'hp', 15]]) {
    const a = unit(core, name, [item]), b = unit(other, name, [item]);
    close(b[k] - a[k], gain);
    if (k === 'hp') close(a.bhp, 500 + 0.15 * a.mana);
  }
});

test('tăng riêng năng lượng cộng thêm làm từng chiêu của Ryze mạnh lên đúng hệ số', () => {
  const bare = unit(core, 'Ryze', []), gain = unit(core, 'Ryze', ['=mana100']);
  for (const [k, ratio] of [['Q', 2], ['W', 3], ['E', 2]]) {
    close(hit(gain, k) - hit(bare, k), ratio);
  }
  // Tăng riêng năng lượng gốc thì không được tính phần đó thành năng lượng cộng thêm.
  close(hit(bare, 'W'), 110);
  const power = unit(core, 'Ryze', ['=ap100']);
  close(power.mana, bare.mana * 1.1);
  close(hit(power, 'W'), 110 + 55 + (power.mana - bare.mana) * 0.03);
});

test('Kassadin tính trên tổng năng lượng, kể cả khi chưa mua đồ', () => {
  const bare = unit(core, 'Kassadin', []), gain = unit(core, 'Kassadin', ['=mana100']);
  close(hit(bare, 'R'), 100 + 0.015 * bare.mana);
  close(hit(gain, 'R') - hit(bare, 'R'), 1.5);
});

test('đọc cập nhật phân biệt năng lượng tối đa với phần cộng thêm', () => {
  const patch = line => locate({W: 'm50+3bmana', R: 'm80+3mana'}, [{title: '', lines: [change(line)]}]).facts;
  assert.deepEqual(patch('Damage: 3% Bonus Mana → 4% Bonus Mana'), [{key: 'W', was: 'm50+3bmana', now: 'm50+4bmana'}]);
  assert.deepEqual(patch('Damage: 3% Max Mana → 4% Max Mana'), [{key: 'R', was: 'm80+3mana', now: 'm80+4mana'}]);
});

const tough = (name, lane, key, text) => {
  const c = {...core, champions: {...core.champions, [name]: {...core.champions[name], [key]: text}}};
  return amounts(c, name, lane).tough;
};
test('độ bền thực sự tính phần tăng giáp và kháng phép theo sức mạnh hoặc kháng cộng thêm', () => {
  for (const [name, lane, key] of [['Jax', 'baron', 'R'], ['Jayce', 'baron', 'R'], ['Gwen', 'jungle', 'W'], ['Leona', 'support', 'W'], ['Rammus', 'jungle', 'W'], ['Braum', 'support', 'W']]) {
    const full = core.champions[name][key], flat = full.replace(/\b((?:armor|mr|resist)\d+(?:~\d+)?)\+\d+(?:~\d+)?(?:bad|ap|bar|bmr|ar|mr)(?= |$)/g, '$1');
    assert.ok(tough(name, lane, key, full) > tough(name, lane, key, flat), name);
  }
});
test('giáp và kháng phép theo phần trăm áp dụng riêng cho mỗi chỉ số', () => {
  // Cả hai vế đều thay chiêu 2. Lấy chỉ số trước khi có kháng thường trực của chiêu gốc.
  const n = 'Garen', lane = 'baron', empty = {...core, champions: {...core.champions, Garen: {...core.champions.Garen, W: ''}}};
  const u = unit(empty, n, core.builds[n][lane].items);
  const ten = n => (n / 10).toFixed(12);
  close(tough(n, lane, 'W', 'resist10%'), tough(n, lane, 'W', `armor${ten(u.armor)} mr${ten(u.mr)}`));
});

test('giáp phải đánh trúng mới có không giúp mở giao tranh trước khi chạm địch', () => {
  for (const [name, lane, key] of [['Jax', 'baron', 'R'], ['Wukong', 'jungle', 'P']]) {
    const c = core.champions[name], without = {...c, [key]: c[key].replace(/\b(?:armor|mr)\S+ ?/g, '')};
    const a = amounts(core, name, lane), b = amounts({...core, champions: {...core.champions, [name]: without}}, name, lane);
    assert.ok(a.tough > b.tough, name);
    close(a.open, b.open);
  }
});

test('nội tại của Ornn nhân phần cộng thêm của cả ba chỉ số, giữ nguyên chỉ số gốc', () => {
  const bare = unit(core, 'Ornn', []), u = unit(core, 'Ornn', ['=hp200 armor100 mr50']);
  close(bare.bhp, 0); close(bare.bar, 0); close(bare.bmr, 0);
  close(u.bhp, 200 * (1 + (7 + 22) / 200));
  close(u.bhp / 200, u.bar / 100);
  close(u.bar / 100, u.bmr / 50);
});

test('kháng thường trực tính cả khi chưa bật chiêu và không tính thêm lần nữa trong giao tranh', () => {
  const name = 'Garen', c = core.champions[name], without = {...c, W: c.W.replace(/(?:perm:)?resist10%/, '')};
  const modified = {...core, champions: {...core.champions, [name]: without}}, parts = ['=armor25 mr45'];
  const a = unit(core, name, parts), b = unit(modified, name, parts);
  close(a.armor, b.armor * 1.1); close(a.mr, b.mr * 1.1);
  close(tough(name, 'baron', 'W', 'perm:resist10% for1'), tough(name, 'baron', 'W', 'perm:resist10% for10'));
});

test('bù tuyến trước dựa trên khả năng hứng đòn khi tiếp cận', () => {
  const mates = ['Teemo', 'Lux', 'Jhin', 'Nami'].map((name, i) => ({name, lane: ['baron', 'mid', 'dragon', 'support'][i]}));
  const front = name => joins(core, {name, lane: 'jungle'}, mates, []).some(r => r.id === 'front' || r.id === 'frontopen');
  assert.equal(front('Jax'), false);
  assert.equal(front('Rammus'), true);
});

test('máu đã mất để tăng lá chắn bản thân tính theo máu của người dùng chiêu', () => {
  // Cùng giả định mục tiêu còn 60% máu. Đổi cách viết không được làm đổi lượng lá chắn.
  for (const n of ['Garen', 'Ornn']) close(tough(n, 'baron', 'W', 'shield10miss'), tough(n, 'baron', 'W', 'shield4own'));
});

test('100 sức mạnh phép thuật thêm đúng số điểm vào từng lá chắn ở giữa trận', () => {
  for (const [name, key, gain] of [["Kai'Sa", 'R', 100], ['Lee Sin', 'W', 100], ['Lulu', 'E', 60], ['Zilean', 'W', 45]]) {
    const terms = kitOf(core, name).find(k => k.key === key).f.effects.shield[0].terms;
    const shield = parts => { const u = unit(core, name, parts); return worth(u, terms, u); };
    close(shield(['=ap100']) - shield([]), gain);
  }
});

test('hất tung trùng thời gian với choáng chỉ tính một lần, giữ phần hất tung khi giảm hoặc giải choáng', () => {
  const name = 'Nautilus', original = core.champions[name];
  const free = (R, effect = '') => {
    const c = {...core, champions: {...core.champions, [name]: {...original, P: '', Q: '', W: '', E: '', R}}};
    const team = teamOf(c, 'Jinx', {support: name});
    assert.equal(team.locks.length, 1);
    const u = {...unit(c, 'Jinx', effect ? ['=' + effect] : []), met: new Map()};
    return effort(c, u, team, false).real;
  };
  const full = original.R, air = full.replace(/stun[\d.~]+/, ''), stun = full.replace(/knockup[\d.~]+/, '');
  close(free(full), free(stun));
  assert.ok(free(full, 'ten20') > free(full));
  close(free(full, 'ten50'), free(air));
  close(free(full, 'ten50 cleanse'), free(air));
  assert.ok(free(stun, 'ten50 cleanse') > free(air));
});

test('gỡ hoặc chặn khống chế theo phần thời gian thực sự tiết kiệm được', () => {
  const me = 'Jinx', team = teamOf(core, me, {support: 'Nautilus'});
  const mixed = {who: 'Nautilus', kind: 'stun', w: 2, airborne: 1.25};
  const pure = {who: 'Leona', kind: 'stun', w: 2};
  const free = (locks, effect) => {
    const u = {...unit(core, me, ['=' + effect]), met: new Map()};
    return effort(core, u, {...team, locks, frames: {}}, false).real;
  };
  // Hai choáng dài như nhau, một chiêu kèm hất tung. Đổi thứ tự ghi nhận không đổi chiêu nên gỡ.
  const before = [mixed, pure], after = [pure, mixed];
  close(free(before, 'ten30 cleanse'), free(after, 'ten30 cleanse'));
  close(free(before, 'ten50 guard'), free(after, 'ten50 guard'));
  // Khi hất tung phủ hết phần choáng, tăng 0,001 giây không được làm mất giá trị gỡ chiêu khác.
  const covered = [{...mixed, airborne: 1.4}, pure], slight = [{...mixed, airborne: 1.399}, pure];
  assert.ok(Math.abs(free(slight, 'ten30 cleanse') - free(covered, 'ten30 cleanse')) < 0.001);
  assert.ok(free(covered, 'ten30 cleanse') > free(covered, 'ten30'));
});

test('giữ một bản chỉ số cho mỗi địch và đường, tách biệt bản đã cập nhật', () => {
  const enemies = {support: 'Nautilus'}, foe = (c, me, seen) => teamOf(c, me, enemies, seen).foes[0];
  const a = foe(core, 'Jinx'), b = foe(core, 'Ahri');
  assert.ok(a.locks.length);
  assert.ok(a.u === b.u, 'đổi tướng của mình không tạo thêm bản sao của địch');
  const before = core.champions.Nautilus;
  const next = {...core, yard: core, champions: {...core.champions, Nautilus: {...before, R: ''}}};
  const real = foe(next, 'Jinx', enemies), sample = foe(next, 'Ahri');
  assert.ok(sample.u === a.u && real.u !== a.u);
  assert.ok(a.locks.some(l => l.key === 'R'));
  assert.ok(!real.locks.some(l => l.key === 'R'));
});

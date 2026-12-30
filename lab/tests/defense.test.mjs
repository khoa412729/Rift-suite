import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {effort, strike, teamOf, wounds} from '../score.js';
import {gift} from '../aid.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
const attack = (items, defense = {}, cap = 3) => {
  const champ = {...core.champions.Jinx, P: '', Q: '', W: '', E: '', R: ''};
  const only = {champions: {Jinx: champ}, items: core.items, map: {rules: {fight: {as: cap, crit: 2}}}};
  return strike(only, unit(only, 'Jinx', items), {hp: 2000, armor: 0, mr: 0, sum: w => defense[w] ?? 0});
};

test('giới hạn tốc độ đánh đến từ luật và làm chậm lấy đúng trị số của trang bị', () => {
  const big = ['=as1000'], normal = attack(big).hits;
  close(attack(big, {}, 2).hits / normal, 2 / 3);
  for (const weaken of [15, 25]) close(attack(big, {weaken}).hits / normal, 1 - weaken / 100);
});

test('Khiên Băng Randuin chỉ giảm phần sát thương vật lý chí mạng, không giảm phép kèm theo', () => {
  const normal = attack(['=ad75']).p, gear = ['Infinity Edge', '=a:m20'], full = attack(gear), held = attack(gear, {drcrit: 30});
  close(held.p / normal, 0.75 + 0.25 * 2.3 * 0.7);
  close(held.m, full.m);
  close(attack(['=crit100'], {drcrit: 30}).p / attack(['=crit100']).p, 0.7);
});

function defense(name, parts, c = core, drop = null) {
  const u = {...unit(c, name, parts, drop), met: new Map()};
  effort(c, u, teamOf(c, name, {mid: 'Annie'}), false);
  return u.safety;
}

test('giảm hồi máu trên thành phần và món hoàn chỉnh giữ nguyên mức khi giúp đồng đội, không cộng trùng', () => {
  for (const [items, amount] of [[["Executioner's Calling", 'Oblivion Orb', 'Bramble Vest'], 0.4], [['Mortal Reminder', 'Morellonomicon', 'Chempunk Chainsword', 'Thornmail'], 0.5]]) {
    for (const item of items) {
      close(defense('Jinx', [item]).cut, amount);
      const given = gift(core, unit(core, 'Leona', [item]));
      close(defense('Jinx', ['=' + given]).cut, amount);
    }
  }
  close(defense('Jinx', ['Ignite', 'Oblivion Orb', 'Morellonomicon']).cut, 0.5);
  close(defense('Jinx', ['Morellonomicon'], core, ['grievous']).cut, 0);
});

test('Kiếm Ác Xà phân biệt tầm đánh, cộng theo sức mạnh công kích và có mức trần', () => {
  for (const [name, base, cap] of [['Garen', 0.4, 0.6], ['Jinx', 0.25, 0.45]]) {
    const item = "Serpent's Fang";
    close(defense(name, [item, '=ad50']).leak, base + 0.1);
    close(defense(name, [item, '=ad400']).leak, cap);
    close(defense(name, [item], core, ['antishield']).leak, 0);
  }
});

test('Đinh Ba Hải Tinh cần sát thương chiêu, giảm ít hơn với chiêu trúng nhiều người', () => {
  const item = "Oceanid's Trident";
  for (const [Q, first, cap] of [['', 0, 0], ['m100', 0.45, 0.6], ['m100 group', 0.3, 0.45]]) {
    const c = {...core, champions: {...core.champions, Ahri: {...core.champions.Ahri, P: '', Q, W: '', E: '', R: ''}}};
    close(defense('Ahri', [item, '=ap20'], c).leak, first);
    close(defense('Ahri', [item, '=ap500'], c).leak, cap);
    close(defense('Ahri', [item], c, ['antishield']).leak, 0);
  }
});

test('Dr. Mundo không tự hồi từ sát thương do chiêu 2 gây ra', () => {
  const name = 'Dr. Mundo', c = core.champions[name], withW = {...core, champions: {...core.champions, [name]: {...c, P: '', Q: '', E: '', R: ''}}};
  const target = {hp: 3000, armor: 0, mr: 0, sum: () => 0}, u = unit(withW, name, []);
  const hit = strike(withW, u, target);
  assert.ok(hit.m > 0);
  close(hit.heal, 0);
  assert.ok(u.force.recover > 0 && u.force.recover < 0.45);
});

test('hồi theo sát thương đã chịu giúp sống lâu khi thực sự bị đánh và bị khắc bởi giảm hồi máu', () => {
  const name = 'Dr. Mundo', original = core.champions[name], only = {...original, P: '', Q: '', E: '', R: ''};
  const game = active => ({...core, champions: {...core.champions, [name]: {...only, W: active ? only.W : only.W.replace(/recover\S+/, '')}}});
  const live = active => {
    const c = game(active), u = {...unit(c, name, []), met: new Map()};
    return effort(c, u, teamOf(c, name, {mid: 'Annie'}), true).real;
  };
  assert.ok(live(true) > live(false));
  const pace = (active, parts) => {
    const c = game(active), u = {...unit(c, 'Annie', parts), met: new Map()};
    return effort(c, u, teamOf(c, 'Annie', {baron: name}), false).pace;
  };
  assert.ok(pace(true, []) < pace(false, []));
  assert.ok(pace(true, ['=grievous50']) > pace(true, []));
});

test('chiêu cuối Dr. Mundo tăng máu và hồi máu riêng, hồi dần trong mười giây', () => {
  const name = 'Dr. Mundo', c = core.champions[name], withR = {...core, champions: {...core.champions, [name]: {...c, P: '', Q: '', W: '', E: ''}}};
  const u = unit(withR, name, []), target = {hp: 3000, armor: 0, mr: 0, sum: () => 0};
  close(strike(withR, u, target).heal, u.hp * 0.35 * 8 / 10);
});

test('điều kiện gây vết thương sâu đi cùng từng loại trang bị và thành phần', () => {
  const groups = {physhit: ['Mortal Reminder', 'Chempunk Chainsword', "Executioner's Calling"], magichit: ['Morellonomicon', 'Oblivion Orb'], tradehit: ['Thornmail', 'Bramble Vest']};
  for (const [key, names] of Object.entries(groups)) for (const n of names) {
    const [f] = unit(core, 'Jinx', [n]).fx;
    assert.deepEqual(Object.keys(groups).filter(k => f.has.has(k)), [key], n);
    assert.deepEqual(f.effects.grievous[0].for, [3, 3]);
  }
});

test('sức mạnh của giảm hồi máu và thời gian có hiệu lực là hai điều khác nhau', () => {
  // Chỉ thay số lần có sát thương phép. Một chiêu cuối, nhiều đòn đánh hoặc không có đòn phù hợp.
  const champ = {...core.champions.Jinx, P: '', Q: '', W: '', E: '', R: ''};
  const by = (parts, changes) => {
    const c = {...core, champions: {...core.champions, Jinx: {...champ, ...changes}}}, u = unit(c, 'Jinx', parts);
    const ally = unit(c, 'Leona', ['=' + gift(c, u)]);
    return {raw: wounds(u), cut: wounds(u, c), shared: wounds(ally, c)};
  };
  for (const [item, amount] of [['Oblivion Orb', 40], ['Morellonomicon', 50]]) {
    const off = by([item], {}), one = by([item], {R: 'm100 aimed'}), many = by([item], {P: 'a:m10'});
    assert.equal(off.raw, amount);
    assert.equal(off.cut, 0);
    assert.equal(off.shared, 0);
    assert.ok(one.cut > 0 && one.cut <= amount * 3 / 8);
    assert.ok(many.cut > one.cut && many.cut <= amount);
    assert.ok(one.shared > 0 && one.shared < one.cut);
    assert.ok(many.shared > one.shared && many.shared < many.cut);
  }
  const spell = by(['Ignite'], {});
  assert.equal(spell.cut, spell.shared);
});

test('Giáp Máu chỉ tăng phần hồi máu và lá chắn người mặc nhận được', () => {
  const name = "Warmog's Armor", lane = core.builds.Darius.baron, enemies = {baron: 'Darius', support: 'Sona'};
  const equipped = {...core, builds: {...core.builds, Darius: {baron: {...lane, items: [name, ...lane.items.slice(1)]}}}};
  const take = c => teamOf(c, 'Lux', enemies), withItem = take(equipped), without = take({...equipped, items: {...equipped.items, [name]: equipped.items[name].replace('healin30', '')}});
  for (const kind of ['healed', 'shielded']) {
    close(withItem[kind][0] / without[kind][0], 1.3);
    close(withItem[kind][1], without[kind][1]);
  }
  const plain = defense('Darius', [name]), helped = defense('Darius', [name, '=shield100 heal100 block100']);
  close(helped.solid - plain.solid, 360);
});

test('hút máu theo máu đã mất chỉ tính sát thương vật lý, cả đòn đánh lẫn kỹ năng', () => {
  const dummy = {hp: 2000, armor: 80, mr: 40, sum: () => 0}, who = core.champions.Olaf;
  const attack = P => {
    const c = {...core, champions: {...core.champions, Olaf: {...who, P}}};
    return strike(c, unit(c, 'Olaf', ['=a:m50']), dummy);
  };
  const full = attack(who.P), noVamp = attack(who.P.replace(/vampmiss\S+/, '')), normal = attack('');
  assert.ok(full.p > normal.p && full.m > normal.m && full.t > 0);
  close(full.p, noVamp.p);
  close(full.m, noVamp.m);
  close(full.heal - noVamp.heal, full.p * (15 + 30) / 2 / 100 * 40 / 70);
});

test('Vọng Âm tách phần trăm hồi máu và lá chắn, không tặng người mặc lá chắn cố định', () => {
  const name = 'Harmonic Echo', c = {...core, champions: {...core.champions, Sona: {...core.champions.Sona, P: '', Q: '', W: '', E: '', R: 'mend1000 shield1000 ally group'}}};
  const without = w => ({...c, items: {...c.items, [name]: c.items[name].replace(w, '')}});
  const onlyHeal = without('shield35%'), onlyShield = without('mend30%');
  close(defense('Janna', [name], c).solid, defense('Janna', [name], onlyHeal).solid);
  const help = (rules, parts = [name]) => {
    const friend = unit(rules, 'Darius', ['=' + gift(rules, unit(rules, 'Sona', parts))]);
    return {shield: friend.sum('shield'), heal: friend.sum('heal')};
  };
  const boosted = help(c), base = help(c, []), rune = help(c, ['Axiom Arcanist']);
  close(boosted.heal, help(onlyHeal).heal);
  close(boosted.shield, help(onlyShield).shield);
  close(base.heal, help(onlyShield).heal);
  close(base.shield, help(onlyHeal).shield);
  // Phần chuyển cho đồng đội làm tròn đến 5, giả định nửa phần phụ tới người đó.
  assert.ok(Math.abs(boosted.heal - base.heal * 1.15) <= 5);
  assert.ok(Math.abs(boosted.shield - base.shield * 1.175) <= 5);
  for (const kind of ['shield', 'heal']) assert.ok(Math.abs(rune[kind] - base[kind] * 1.1) <= 5);
});

test('lá chắn bản thân giúp sống lâu, lá chắn phép không chặn sát thương vật lý', () => {
  const live = (passive, parts = [], magical = false) => {
    const mine = {...core.champions.Yasuo, P: passive};
    const enemy = {...core.champions.Annie, P: '', Q: magical ? 'm1000' : 'p1000', W: '', E: '', R: ''};
    const c = {...core, builds: {}, champions: {...core.champions, Annie: enemy, Yasuo: mine}};
    const u = {...unit(c, 'Yasuo', parts), met: new Map()};
    return effort(c, u, teamOf(c, 'Yasuo', {mid: 'Annie'}), false).real;
  };
  const plain = live(''), full = live(core.champions.Yasuo.P);
  assert.ok(full > plain);
  assert.ok(live(core.champions.Yasuo.P, ['Revitalize']) > full);
  close(live('mshield500'), plain);
  assert.ok(live('mshield500', [], true) > live('', [], true));
  close(live('shield500 ally'), plain);
});

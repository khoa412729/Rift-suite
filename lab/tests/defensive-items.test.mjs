import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {read} from '../read.js';
import {unit, factsOf, worth} from '../unit.js';
import {effort, teamOf, strike, grind} from '../score.js';
import {gift} from '../aid.js';
import {control, counterLock, durationLeft, cleanseOf, deferredHit, retaliation, restRegen, armorShield} from '../defense.js';
import {LOCK} from '../fight.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
const item = name => read(factsOf(core, name));
const build = (parts, state, name = 'Jinx') => unit(core, name, parts, null, state);
const sash = 'Quicksilver Sash', saber = 'Mercurial Scimitar', bell = "Mikael's Blessing", mercury = "Mercury's Treads";
const bow = 'Immortal Shieldbow', sterak = "Sterak's Gage", mantle = 'Mantle of the Twelfth Hour', twin = "Amaranth's Twinguard";

// Kỳ vọng theo Riot 3.2, 6.0d, 7.2, 7.2c và ảnh I2/31,57,65. Không lấy kết quả Lab làm mốc.
test('mỗi loại khống chế phân biệt rút ngắn với gỡ sau khi đã trúng', () => {
  for (const kind of Object.keys(LOCK)) for (const method of ['ten', 'cleanse', 'quicksilver', 'allycleanse']) {
    assert.notEqual(control(core, method, kind), undefined);
  }
  for (const m of ['ten', 'cleanse', 'allycleanse', 'quicksilver']) {
    assert.equal(control(core, m, 'stun'), true);
    assert.equal(control(core, m, 'stasis'), false);
    assert.equal(control(core, m, 'banish'), null);
    assert.equal(control(core, m, 'chưa biết'), null);
    assert.equal(control(core, m, 'suppress'), m === 'quicksilver');
    for (const kind of ['push', 'pull', 'knockup']) assert.notEqual(control(core, m, kind), true);
  }
  assert.equal(control(core, 'ten', 'drowsy'), false);
  assert.equal(control(core, 'cleanse', 'nearsight'), false);
  assert.equal(control(core, 'quicksilver', 'nearsight'), true);
  assert.equal(counterLock(core, item(saber).has, {kind: 'suppress', w: 2}), true);
  assert.equal(counterLock(core, item(mercury).has, {kind: 'suppress', w: 2}), false);
  assert.equal(counterLock(core, item('Cleanse').has, {kind: 'stun', w: 2, airborne: 2}), false);
  assert.equal(counterLock(core, item(sash).has, {kind: 'stun', w: 2, airborne: 1}), true);
});

test('Đao và Khăn có miễn rồi mới tăng kháng hiệu ứng, mỗi nguồn nhân phần còn lại', () => {
  for (const piece of [sash, saber]) {
    const raw = item(piece);
    assert.deepEqual(raw.cd, [60, 60]);
    assert.deepEqual(raw.effects.immune[0].terms[0].v, [0.25, 0.25]);
    const parts = [mercury, piece, sterak];
    for (const elapsed of [undefined, 0, 0.249, 1.75, 2]) close(durationLeft(build(parts, {quickElapsed: elapsed})), 0.7 * 0.8);
    for (const elapsed of [0.25, 1.749]) {
      const u = build(parts, {quickElapsed: elapsed});
      close(durationLeft(u), 0.7 * 0.8 * 0.7);
      close(u.sum('slowresist'), 30);
      close(durationLeft(build(parts.toReversed(), {quickElapsed: elapsed})), durationLeft(u));
    }
  }
  close(durationLeft(build(['=ten30', mercury])), 0.49);
  close(durationLeft(build([sterak])), 0.8);
});

test('đánh giá một chiêu áp chế khác hất tung, chuông giải cho người nhận', () => {
  const team = teamOf(core, 'Jinx', {support: 'Nautilus'});
  const free = (kind, part, drop) => {
    const u = unit(core, 'Jinx', [part], drop);
    u.met = new Map();
    return effort(core, u, {...team, locks: [{kind, who: 'Nautilus', w: 2}], frames: {}}, false).real;
  };
  const saved = (kind, part) => free(kind, part) - free(kind, part, ['cleanse']);
  assert.ok(saved('suppress', saber) > 0);
  close(saved('suppress', 'Cleanse'), 0);
  close(saved('knockup', saber), 0);
  close(saved('stun', bell), 0);
  const helped = '=' + gift(core, build([bell], null, 'Sona'));
  assert.ok(saved('stun', helped) > 0);
  close(saved('suppress', helped), 0);
  assert.deepEqual(item(bell).cd, [75, 75]);
  assert.deepEqual(item(bell).effects.immune[0].terms[0].v, [0.2, 0.2]);
});

// I3/16,39,74,90, Riot 7.3 và 7.3g.
test('ngưỡng tự vệ là bị sát thương đẩy xuống dưới, không phải cứ đang thấp máu', () => {
  const take = (piece, before, after, ready = true, name = 'Jinx') => {
    const u = build([piece], {lifeHit: {before, after, ready}}, name);
    u.met = new Map();
    effort(core, u, teamOf(core, name, {support: 'Nautilus'}), false);
    return u;
  };
  const shield = (piece, ...args) => {
    const u = take(piece, ...args);
    return u.safety.solid - u.hp;
  };
  close(shield(bow, 0.35, 0.34), (320 + 550) / 2);
  close(shield(bow, 0.35, 0.34, true, 'Master Yi'), (380 + 700) / 2);
  close(shield(sterak, 0.35, 0.34), 400 * 0.75);
  for (const piece of [sterak, bow]) {
    close(shield(piece, 0.34, 0.3), 0);
    close(shield(piece, 0.9, 0.35), 0);
    close(shield(piece, 0.9, 0.32, false), 0);
  }
  assert.deepEqual(item(bow).effects.shield[0].for, [3, 3]);
  assert.deepEqual(item(sterak).effects.shield[0].for, [5, 5]);
  const idle = take(mantle, 0.9, 0.3), active = take(mantle, 0.3, 0.29);
  close(active.hp - idle.hp, 250);
  close(durationLeft(idle), 1);
  close(durationLeft(active), 0.8);
  const heal = item(mantle).effects.heal[0];
  assert.deepEqual(heal.for, [5, 5]);
  close(worth(idle, heal.terms, idle), 300 + 0.15 * 600);
});

test('Chiến Giáp chỉ nhân giáp và kháng phép cộng thêm sau đủ năm giây giao tranh liên tiếp', () => {
  const base = build([]), initial = build([twin]), before = build([twin], {combatSeconds: 4.999});
  const stacked = build([twin], {combatSeconds: 5});
  for (const k of ['armor', 'mr']) {
    close(initial[k] - base[k], 50);
    close(before[k], initial[k]);
    close(stacked[k] - base[k], 65);
  }
  close(durationLeft(initial), 1);
  close(durationLeft(stacked), 0.8);
  const other = build([twin, 'Chain Vest'], {combatSeconds: 6});
  close(other.bar, (50 + build(['Chain Vest']).bar) * 1.3);
});

test('đang miễn khống chế thì giải trùng thời gian không có thêm tác dụng', () => {
  const saved = (seconds, elapsed) => {
    const name = 'Olaf', c = {...core, champions: {...core.champions, [name]: {...core.champions[name], R: 'immune for' + seconds + ' cd60'}}};
    const base = teamOf(c, name, {support: 'Leona'});
    const free = drop => {
      const u = unit(c, name, [saber], drop, elapsed == null ? null : {immuneRemaining: elapsed});
      u.met = new Map();
      return effort(c, u, {...base, locks: [{who: 'Leona', kind: 'stun', w: 2}], frames: {}}, true).real;
    };
    return free(null) - free(['cleanse']);
  };
  assert.ok(saved(4) > 0 && saved(4) < saved(0));
  close(saved(4, 8), 0);
  close(saved(4, 0), saved(0));
});

// I2/42–54,68. Giá nâng cấp đã được kiểm tra trong core.test.
test('Giày Phàm Ăn và bản nâng cấp chỉ cho một chỉ số thích ứng, hút máu tăng theo hạ gục tướng', () => {
  for (const boots of ['Gluttonous Greaves', 'Immortal Treads']) {
    const ad = build(['Long Sword', boots]), ap = build(['Amplifying Tome', boots]);
    close(ad.bad - build(['Long Sword']).bad, 12);
    close(ad.ap, 0);
    close(ap.ap - build(['Amplifying Tome']).ap, 20);
    close(ap.bad, 0);
    for (const [takedowns, expected] of [[undefined, 5], [0, 5], [1, 5.5], [9, 9.5], [10, 10], [20, 10]]) {
      close(build([boots], {takedowns}).sum('vamp'), expected);
    }
  }
  for (const [health, amp, heal] of [[undefined, 0, 0], [0.5, 0, 0], [0.51, 5, 0], [0.49, 0, 12]]) {
    const u = build(['Immortal Treads'], {health});
    close(u.sum('amp'), amp);
    close(u.sum('healboost'), heal);
  }
});

test('giày hồi năng lượng, giảm hồi phép và tốc độ di chuyển giữ đúng đơn vị', () => {
  for (const [name, regen, cd] of [['Ionian Boots of Lucidity', 50, 15], ['Crimson Lucidity', 75, 20]]) {
    const u = build([name]);
    close(u.sum('spellcdr'), cd);
    close(u.sum('manaregen'), regen);
  }
  for (const [name, regen] of [['Boots of Mana', 75], ["Spellslinger's Shoes", 100]]) {
    const u = build([name]), dry = build([name], null, 'Garen');
    close(u.sum('manaregen'), regen);
    close(u.sum('hpregen'), 0);
    close(dry.sum('manaregen'), 0);
    close(dry.sum('hpregen'), 50);
    close(u.sum('miniontrue'), 18);
  }
  close(build(['Armorcrusher Boots']).penLeft('pen'), 0.94);
  close(build(["Spellslinger's Shoes"]).penLeft('mpen'), 0.92);
  for (const [name, trigger, ms, time] of [['Gunmetal Greaves', 'hit', 7, 2], ['Crimson Lucidity', 'cast', 8, 4]]) {
    const speed = (on, elapsed = 0) => build([name], {bootEvent: {on, elapsed, source: 'summoner', target: 'enemyChampion'}}).sum('msp');
    close(speed(null), 0);
    close(speed(trigger), ms);
    close(speed(trigger, time), 0);
  }
});

test('giày phòng ngự cần đúng loại sát thương từ tướng, lá chắn hết sau năm giây', () => {
  for (const [name, kind, word] of [['Chainlaced Crushers', 'm', 'mshield'], ['Armored Advance', 'p', 'pshield']]) {
    const barrier = (type, elapsed = 0, champion = true, ready = true) => {
      const u = build([name], {championHit: {type, elapsed, champion, ready}});
      const f = u.fx[0], e = f.effects[word][0];
      assert.deepEqual(e.for, [5, 5]);
      assert.deepEqual(f.cd, [12, 12]);
      return u.enabled(f, e, word) ? worth(u, e.terms, u) : 0;
    };
    close(barrier(kind), 80 + 0.05 * build([name]).hp);
    close(barrier('t'), 0);
    close(barrier(kind === 'p' ? 'm' : 'p'), 0);
    close(barrier(kind, 5), 0);
    close(barrier(kind, 1, false), 0);
    close(barrier(kind, 1, true, false), 0);
  }
});

test('Mikael tự dùng đón trước không thể đồng thời giải cho đồng minh hoặc dùng sau khi bị choáng', () => {
  const self = (elapsed, controlled = false) => build([bell], {purify: {self: true, elapsed, controlled}});
  assert.equal(cleanseOf(self(0.1)), 'allycleanse');
  assert.equal(cleanseOf(self(0.2)), null);
  assert.equal(cleanseOf(self(0, true)), null);
  assert.ok(!read(gift(core, self(0.1))).has.has('cleanse'));
  assert.ok(read(gift(core, build([bell]))).has.has('cleanse'));
});

test('Vũ Điệu chia nợ sau kháng theo loại sát thương, chỉ tham gia hạ tướng đúng hạn mới xóa nợ và hồi', () => {
  const hit = {p: 800, m: 200, t: 300};
  for (const [name, debt] of [['Jinx', 120], ['Master Yi', 300]]) {
    const u = build(["Death's Dance"], null, name);
    const h = deferredHit(u, hit);
    close(h.now + h.debt, 1300);
    close(h.debt, debt);
    close(h.duration, 3);
    close(h.heal, 0);
    close(deferredHit(u, {p: 0, m: 0, t: 500}).debt, 0);
    const clear = deferredHit(u, hit, 2.99);
    close(clear.debt, 0);
    close(clear.heal, 0.9 * u.bad);
    close(clear.over, 2);
    close(deferredHit(u, hit, 3.01).debt, debt);
  }
});

test('lá chắn riêng, khoảng nghỉ và điều kiện không nhân đôi với máu cơ bản', () => {
  const guard = 'Kaenic Rookern', warmog = "Warmog's Armor";
  const active = (parts, state) => {
    const u = build(parts, state);
    u.met = new Map();
    effort(core, u, teamOf(core, 'Jinx', {mid: 'Syndra'}), false);
    return u.safety;
  };
  close(active([guard], {magicQuiet: 11.99}).magic, 0);
  close(active([guard], {magicQuiet: 12}).magic, 100 + build([guard]).hp * 0.14);
  close(active(['Locket of the Iron Solari'], {otherAegisAgo: 19.9}).aegis, 155);
  close(active(['Locket of the Iron Solari'], {otherAegisAgo: 20}).aegis, 310);
  close(restRegen(build([warmog]), 8), 0);
  const ready = build([warmog, '=hp550']);
  close(restRegen(ready, 4.999), 0);
  close(restRegen(ready, 5), ready.hp * 0.035);
  const fimbul = build(['Fimbulwinter']), tank = build(['Fimbulwinter'], null, 'Alistar');
  for (const [u, k] of [[fimbul, 0.5], [tank, 1]]) {
    const base = (120 + u.mana * 0.045) * k;
    const shield = (count, impaired = true) => armorShield(core, u, {count, event: impaired ? 'impairMovement' : 'damage', target: 'champion', ready: true});
    close(shield(1, false), 0);
    close(shield(1), base);
    close(shield(2), 1.8 * base);
  }
});

test('phản sát thương chỉ khi bị đánh thường, Tim Băng không tác động ngoài hào quang', () => {
  const bramble = build(['Bramble Vest']), thorn = build(['Thornmail', '=hp100']);
  close(retaliation(bramble, false), 0);
  close(retaliation(bramble, true), 4 + 30 * 0.06);
  close(retaliation(thorn, true), 20 + 75 * 0.06 + 300 * 0.01);
  close(build(['Frozen Heart'], {distance: 651}).sum('weaken'), 0);
  close(build(['Frozen Heart'], {distance: 650}).sum('weaken'), 25);
  close(build(["Warden's Mail"], {attackedAgo: 1.5}).sum('weaken'), 0);
  close(build(["Warden's Mail"], {attackedAgo: 1.49}).sum('weaken'), 15);
});

test('Riot 7.3i giảm chuyển sát thương còn 10% và hồi mỗi giây còn 2% cận chiến, 1% đánh xa', () => {
  const vow = "Knight's Vow", torch = 'Radiant Virtue';
  assert.ok(!item(vow).effects.guard);
  const given = nearby => read(gift(core, build([vow], {vowNearby: nearby})));
  assert.ok(!given(false).effects.redirect);
  assert.deepEqual(given(true).effects.redirect[0].terms[0].v, [10, 10]);
  for (const [name, rate] of [['Jinx', 0.01], ['Alistar', 0.02]]) {
    const u = build([torch], {ultimateElapsed: 0}, name);
    close(u.hp, 1.1 * build([torch], null, name).hp);
    const f = u.fx[0], e = f.effects.heal[0];
    assert.equal(f.range, 1200);
    assert.deepEqual(e.for, [6, 6]);
    close(worth(u, e.terms, u), u.hp * rate * 6);
    assert.ok(gift(core, u).includes('heal'));
  }
});

test('Áo Choàng Diệt Vong hồi theo sát thương phép đã gây mỗi bốn giây, không đốt quái', () => {
  const a = build(['Unending Despair']), b = build(['=hp300 armor40 mr40 haste10']);
  for (const mr of [0, 100]) {
    const y = build([]); y.mr = mr;
    const x = strike(core, a, y), base = strike(core, b, y);
    assert.ok(x.m > base.m);
    close(x.heal - base.heal, (x.m - base.m) * 2.5);
    close(grind(core, a, {armor: 0, mr}), grind(core, b, {armor: 0, mr}));
  }
});

test('cộng dồn sau chí mạng dừng tại bốn, đà di chuyển tiêu hết vào đòn kế, tướng đánh xa không làm chậm', () => {
  for (const [critStacks, value] of [[0, 0], [1, 5], [4, 20], [6, 20]]) {
    const u = build(["Randuin's Omen"], {critStacks});
    close(u.sum('msp'), value);
    close(u.sum('slowresist'), value);
  }
  const dead = "Dead Man's Plate", info = item(dead);
  assert.equal(info.cd, null);
  for (const [momentum, n] of [[0, 0], [50, 50], [100, 100], [105, 100]]) {
    const u = build([dead], {momentum}, 'Master Yi'), y = build([]);
    close(u.sum('ms'), n * 0.4);
    close(u.sum('slow'), n === 100 ? 75 : 0);
    close(build([dead], {momentum}).sum('slow'), 0);
    const base = build([dead], {momentum: 0}, 'Master Yi');
    close(strike(core, u, y).m - strike(core, base, y).m, n * 100 / (100 + y.mr));
  }
});

test('khống chế gần kích Tấm Chắn, làm chậm ngoài tầm vẫn kích Bẫy, thời gian phụ thuộc tầm đánh', () => {
  const active = (event, name = 'Jinx') => build(['Dawnshroud', 'Yordle Trap'], {controlEvent: event}, name);
  const opening = active({kind: 'slow', distance: 401, elapsed: 0});
  close(opening.sum('as'), 20);
  close(opening.sum('ms'), 20);
  close(opening.sum('armor', true), 0);
  for (const [name, seconds, speed] of [['Master Yi', 8, 30], ['Jinx', 4, 20]]) {
    const during = active({kind: 'immobilize', distance: 400, elapsed: 2}, name);
    close(during.sum('as'), speed);
    close(during.sum('armor', true), 20);
    close(during.sum('mr', true), 20);
    close(active({kind: 'immobilize', distance: 400, elapsed: seconds}, name).sum('as'), 0);
    close(active({kind: 'received', distance: 400, elapsed: 0}, name).sum('as'), 0);
    close(active({kind: 'received', distance: 400, elapsed: 0}, name).sum('armor', true), 20);
  }
});

test('thiếu bảng luật cũ thì không khẳng định giải hoặc rút ngắn được khống chế', () => {
  const partial = {...core, map: undefined};
  assert.equal(control(partial, 'quicksilver', 'stun'), null);
  assert.equal(counterLock(partial, item(mercury).has, {kind: 'stun', w: 1}), false);
  assert.equal(counterLock(partial, item(saber).has, {kind: 'suppress', w: 1}), false);
});

test('phép so trang bị cùng xét sau kích hoạt cho cả người đánh và người bị đánh', () => {
  const name = 'Nautilus', parts = ['Dawnshroud', 'Yordle Trap'];
  const b = core.builds[name].support;
  const c = {...core, builds: {...core.builds, [name]: {...core.builds[name], support: {...b, items: parts, runes: []}}}};
  const opponent = teamOf(c, 'Ekko', {support: name}).foes[0].u;
  const equipped = unit(c, name, [b.boots, ...parts], null, {afterTrigger: true});
  close(opponent.as, equipped.as);
  close(opponent.armor, equipped.armor);
});

test('Tấm Chắn chỉ gây sát thương nếu kích đúng điều kiện, xét cả khi bị giữ chân', () => {
  const target = build([]), damage = (kind, distance, ready = true) => strike(core, build(['Dawnshroud'], {controlEvent: {kind, distance, ready}}), target).m;
  const outside = damage('immobilize', 401), inside = damage('immobilize', 400);
  close(inside - outside, (40 + 0.025 * 250) * 100 / (100 + target.mr));
  close(damage('received', 400), inside);
  close(damage('slow', 400), outside);
  close(damage('immobilize', 400, false), outside);
});

test('không dùng lại Đao đang hồi, khiên đã hết hạn và Chuông tự dùng chỉ hồi cho người dùng', () => {
  assert.equal(cleanseOf(build([saber], {quickElapsed: 59.999})), null);
  assert.equal(cleanseOf(build([saber], {quickElapsed: 60})), 'quicksilver');
  const shield = elapsed => armorShield(core, build(['Fimbulwinter']), {event: 'impairMovement', target: 'champion', ready: true, count: 2, elapsed});
  assert.ok(shield(2.999) > 0);
  close(shield(3), 0);
  const mend = controlled => {
    const u = build([bell], {purify: {self: true, controlled, elapsed: 0}});
    u.met = new Map();
    effort(core, u, teamOf(core, 'Jinx', {mid: 'Syndra'}), false);
    return u.safety.solid;
  };
  close(mend(false) - mend(true), 200 * 1.09);
});

test('Đao đã dùng chỉ miễn trong thời gian còn lại, hết miễn mới có kháng hiệu ứng', () => {
  const protection = quickElapsed => {
    const u = build([saber], {quickElapsed});
    u.met = new Map();
    effort(core, u, teamOf(core, 'Jinx', {support: 'Nautilus'}), false);
    return u.safety;
  };
  close(protection(0).immune, 0.25 / 8);
  close(protection(0.2).immune, 0.05 / 8);
  close(protection(0.25).immune, 0);
  close(protection(0.25).stay, 0.7);
});

test('tốc chạy Giày Đỏ phân biệt phép bổ trợ, kỹ năng trượt, trúng lính và trúng tướng', () => {
  const speed = event => build(['Crimson Lucidity'], {bootEvent: event}).sum('msp');
  for (const e of [{on: 'cast', source: 'ability'}, {on: 'damage', source: 'ability', target: 'monster'}, {on: 'damage', source: 'ability', target: 'minion'}, {on: 'heal', target: 'self'}, {on: 'shield', target: 'allyChampion', sincePrevious: 3.999}]) close(speed(e), 0);
  for (const e of [{on: 'cast', source: 'summoner'}, {on: 'damage', source: 'ability', target: 'enemyChampion'}, {on: 'heal', target: 'allyChampion'}, {on: 'shield', target: 'allyChampion', sincePrevious: 4}]) close(speed(e), 8);
});

test('hồi phép tính bằng phần trăm giảm trực tiếp, tách điểm hồi kỹ năng và phép có tích trữ', async () => {
  const {summonerCooldown} = await import('../defense.js');
  for (const [name, sec] of [['Ionian Boots of Lucidity', 127.5], ['Crimson Lucidity', 120]]) {
    close(summonerCooldown(core, build([name]), 'Flash'), sec);
    close(summonerCooldown(core, build([name, '=haste100']), 'Flash'), sec);
  }
  for (const n of ['Smite', 'Unknown', 'Flash ', 'toString']) assert.equal(summonerCooldown(core, build(['Crimson Lucidity']), n), null);
});

test('phép so đồ chỉ nhận hiệu lực Chiến Giáp trong phần lượt còn sau khi đủ tầng', () => {
  const compare = (d, seconds) => {
    const u = unit(d, 'Amumu', [twin, 'Thornmail'], null, {afterTrigger: true, combatSeconds: seconds});
    u.met = new Map();
    return {u, real: effort(d, u, teamOf(d, 'Amumu', {support: 'Leona', mid: 'Ahri'}), true).real};
  };
  const wait = compare(core, 4.999), ready = compare(core, 5), avg = compare(core);
  for (const k of ['armor', 'mr']) close(avg.u[k], wait.u[k] + (ready.u[k] - wait.u[k]) * 3 / 8);
  close(durationLeft(avg.u), 1 - 0.2 * 3 / 8);
  close(durationLeft(wait.u), 1);
  close(durationLeft(ready.u), 0.8);
  assert.ok(wait.real < avg.real && avg.real < ready.real);
  const late = {...core, items: {...core.items, [twin]: core.items[twin].replace('combatstack5x1', 'combatstack5x2')}};
  close(compare(late).real, wait.real);
  const off = {...core, items: {...core.items, [twin]: core.items[twin].split(' combatstack')[0]}};
  close(compare(off).real, wait.real);
});

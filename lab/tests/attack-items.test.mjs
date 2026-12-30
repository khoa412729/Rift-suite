// Mỗi kỳ vọng kiểm riêng từng mốc ở Items3, sau đó đổi một dữ kiện trên bản sao Core.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {grind, strike} from '../score.js';
import {hitEffect, chargeAttack} from '../attacks.js';

const {core} = loadData(), rage = "Guinsoo's Rageblade", bork = 'Blade of the Ruined King', dual = 'Terminus', dancer = 'Phantom Dancer', yun = 'Yun Tal Wildarrows';
const wear = (n, state, name = 'Garen', data = core) => unit(data, name, [n], null, state);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' ≠ ' + b);
const event = (who, at, name, details, data = core) => hitEffect(data, wear(name, at, who, data), name, details);

test('Terminus xen kẽ từng đòn, không gộp sáu lần kích làm ba hoặc cho sẵn chỉ số', () => {
  // Nội tại W của Garen nhân thêm 10% giáp và kháng phép sau trang bị.
  const base = wear(dual);
  for (let i = 0; i <= 10; i++) {
    const x = wear(dual, {alternating: {hits: i, elapsed: 1, first: 'light'}});
    close(x.armor - base.armor, 1.1 * 6.5 * Math.min(3, Math.ceil(i / 2)));
    close(x.mr - base.mr, x.armor - base.armor);
    close(x.penLeft('pen'), 1 - 0.1 * Math.min(3, Math.floor(i / 2)));
    close(x.penLeft('mpen'), x.penLeft('pen'));
  }
  const at = (elapsed, first = 'light') => wear(dual, {alternating: {hits: 1, elapsed, first}});
  close(at(4.99).armor - base.armor, 1.1 * 6.5);
  close(at(5).armor, base.armor);
  close(at(0, 'dark').penLeft('pen'), 0.9);
  close(at(0, 'dark').armor, base.armor);
  close(at(0, null).penLeft('pen'), 1);
  const mix = unit(core, 'Garen', ['=mpen40', dual], null, {alternating: {hits: 6, elapsed: 0, first: 'light'}});
  close(mix.penLeft('mpen'), 0.6 * 0.7);
  const fresh = unit(core, 'Garen', []);
  close(base.armor, fresh.armor);
  close(base.penLeft('mpen'), 1);
});

test('Cuồng Đao chỉ thêm một lần áp dụng khi đủ bốn cộng dồn và vừa tới đòn thứ ba', () => {
  const empty = wear(rage);
  for (let stacks = 0; stacks <= 4; stacks++) {
    const x = wear(rage, {rage: stacks});
    close(x.as - empty.as, stacks * 0.08 * empty.ratio);
    for (let after = 1; after <= 7; after++) {
      const hit = hitEffect(core, x, rage, {after});
      assert.equal(hit.extraOnHit, stacks === 4 && after % 3 === 0 ? 1 : 0);
      assert.equal(hit.magic, 30);
    }
  }
  assert.equal(hitEffect(core, wear(rage, {rage: 4}), rage, {}).extraOnHit, null);
});

test('Gươm Ma chỉ nhận tốc chạy theo phần trăm trong sáu giây. Yun Tal tách chí mạng vĩnh viễn và hiệu ứng ngắn', () => {
  const empty = wear(dancer);
  for (const [count, elapsed, stacks] of [[0, 0, 0], [2, 0, 2], [5, 5.99, 5], [6, 5, 5], [5, 6, 0]]) {
    const x = wear(dancer, {dance: {count, elapsed}});
    close(x.as - empty.as, stacks * 0.06 * x.ratio);
    assert.equal(x.sum('msp'), 7 + stacks);
    assert.equal(x.sum('ms'), 0);
  }
  for (const [name, per] of [['Garen', 0.004], ['Ashe', 0.002]]) {
    for (const permanentHits of [0, 10, 62, 125, 150]) {
      const x = wear(yun, {permanentHits, flurryElapsed: 5}, name);
      close(x.crit, Math.min(permanentHits * per, 0.25));
      close(x.as - wear(yun, {permanentHits, flurryElapsed: 6}, name).as, x.ratio * 0.35);
      for (const critical of [false, true]) {
        assert.equal(chargeAttack(core, yun, {cooldown: 16, critical}).cooldown, critical ? 14 : 15);
        assert.equal(chargeAttack(core, yun, {cooldown: 0.1, critical}).cooldown, 0);
      }
    }
  }
});

test('Gươm Vô Danh đọc máu hiện tại, sàn mỗi lần, trần riêng lên quái và đếm đủ ba lần trên cùng tướng', () => {
  for (const [n, raw] of [['Garen', 180], ['Ashe', 140]]) {
    const hit = (target, currentHp, hits = 3, ready = true) => event(n, null, bork, {target, currentHp, hits, ready});
    assert.equal(hit('champion', 2000).physical, raw);
    assert.equal(hit('minion', 2000).physical, raw);
    assert.equal(hit('monster', 2000).physical, 100);
    assert.equal(hit('epic', 2000).physical, 100);
    assert.equal(hit('monster', 5).physical, 15);
    assert.equal(hit('champion', 30).physical, 15);
    assert.deepEqual(hit('champion', 30).slow, {fraction: 0.3, seconds: 1.5, cooldown: 30});
    for (const args of [['champion', 2000, 2], ['champion', 2000, 3, false], ['monster', 2000]]) assert.equal(hit(...args).slow, null);
    assert.equal(hit('champion', -1), null);
    assert.equal(hit('champion'), null);
  }
  const next = structuredClone(core);
  next.items[bork] = next.items[bork].replace('9/7cur', '7/7cur');
  assert.equal(event('Garen', null, bork, {target:'champion', currentHp: 2000}, next).physical, 140);
});

test('đổi riêng lượng máu trên cùng đối thủ làm thay đổi sát thương Gươm Vô Danh ngay trong strike. Không vượt trần quái ở grind', () => {
  const x = wear(bork), target = {hp: 5000, armor: 0, mr: 0, sum: () => 0};
  const hit = currentHp => strike(core, x, {...target, currentHp}).p;
  close(hit(10), hit(100));
  assert.ok(hit(1000) > hit(100) && hit(2000) > hit(1000));
  close(hit(2000) - hit(1000), hit(3000) - hit(2000));
  const monster = hp => grind(core, x, {...target, hp});
  close(monster(5000), monster(12000));
  assert.ok(monster(5000) > monster(300));
});

test('Móc Diệt Thủy Quái tăng dần theo máu đã mất của từng mục tiêu, ô đã mất tối đa tăng 75%', () => {
  for (const [name, base] of [['Garen', 180], ['Ashe', 144]]) {
    for (const currentHp of [0, 1, 250, 600, 1000]) {
      const hit = after => event(name, null, 'Kraken Slayer', {currentHp, hp: 1000, after});
      close(hit(3).physical, base * (1 + 0.75 * (1 - currentHp / 1000)));
      assert.equal(hit(2).physical, 0);
    }
  }
});

test('so sát thương của ba món trong giao tranh có tích tốc đánh, độ bền trước khi vào thì chưa', async () => {
  const {damageOf, bulk, unitOf} = await import('../fight.js');
  const {builds} = loadData();
  const full = {...core, builds}, reduced = {...full, items: {...full.items, [rage]: full.items[rage].replace('o:as8', 'o:as0')}};
  for (const n of ["Kai'Sa", "Kog'Maw"]) {
    const at = [n, 'dragon'];
    close(unitOf(full, ...at).as, unitOf(reduced, ...at).as);
    close(bulk(full, ...at), bulk(reduced, ...at));
    assert.ok(damageOf(full, ...at) > damageOf(reduced, ...at));
  }
});

test('đánh liên tục vào quái cộng chí mạng từ đòn sau, không cấp tốc đánh cần trúng tướng', async () => {
  const {attackWindow} = await import('../critical-items.js');
  const run = (hits,n) => {
    const u = wear(yun,{permanentHits:hits},'Jinx');
    const w = attackWindow(u,1,n,30,u.crit,2,false);
    close(w.swings,n);
    return w.basic/u.ad - 1;
  };
  close(run(0,1),0);
  close(run(0,3),0.002);
  close(run(0,2.5),(0.002+0.004*0.5)/2.5);
  close(run(124,3),(0.248+0.25*2)/3);
  close(run(150,25),0.25);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {counterLock, fixedControl, durationLeft} from '../defense.js';
import {locksOf, trouble} from '../fight.js';
const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};

test('phép so đồ không bỏ sót khống chế có trên đòn đánh, không đếm lại hiệu ứng của chiêu cuối', () => {
  for (const [name, kind] of [['Nautilus', 'root'], ['Sona', 'stun']]) {
    const matches = locksOf(core, name).filter(l => l.key === 'P' || l.via === 'P');
    assert.equal(matches.length, 1);
    assert.equal(matches[0].kind, kind);
    assert.ok(matches[0].w > 0);
    assert.equal(trouble(core, 'Master Yi', name).some(l => l.key === 'P'), false);
  }
  const without = {...core, champions: {...core.champions, Nautilus: {...core.champions.Nautilus, P: 'n:pL13~100 hit'}}};
  assert.equal(locksOf(without, 'Nautilus').some(l => l.key === 'P'), false);
});

test('sàn kháng hiệu ứng áp vào giây trước khi nhân xác suất và mức cản trở', () => {
  const ten = new Set(['ten']), cleanse = new Set(['cleanse', 'quicksilver']);
  assert.equal(core.map.rules.control.ten.minSeconds, 0.5);
  const sona = locksOf(core, 'Sona').find(l => l.key === 'P');
  assert.equal(sona.seconds, 0.5);
  assert.equal(fixedControl(core, sona), sona.w);
  assert.equal(counterLock(core, ten, sona), false);
  assert.equal(counterLock(core, cleanse, sona), true);
  const root = locksOf(core, 'Nautilus').find(l => l.key === 'P');
  assert.equal(root.seconds, 1);
  assert.equal(fixedControl(core, root), root.w / 2);
  assert.equal(counterLock(core, ten, root), true);
  const rank = locksOf(core, 'Nautilus').find(l => l.key === 'R');
  assert.equal(fixedControl(core, rank), rank.airborne);
  for (const kind of ['suppress', 'knockup', 'stasis', 'pull', 'unknown']) {
    assert.equal(fixedControl(core, {...root, kind}), root.w);
  }
});

test('kháng không kéo dài hiệu ứng ngắn, đổi sàn theo Core và không gán giây cho trọng số', () => {
  const root = {kind: 'root', w: 0.1, seconds: 0.35};
  assert.equal(fixedControl(core, root), root.w);
  assert.equal(fixedControl(core, {...root, seconds: undefined}), 0);
  const changed = structuredClone(core.map);
  changed.rules.control.ten.minSeconds = 0.175;
  assert.equal(fixedControl({...core, map: changed}, root), root.w / 2);
});

test('kháng của Giày Thủy Ngân và Đao Tím mỗi nguồn tính một lần, đảo vị trí vẫn như nhau', () => {
  const boots = "Mercury's Treads", end = "Wit's End";
  const left = (gear, drop = null) => durationLeft(unit(core, 'Jinx', gear, drop));
  const close = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-9);
  close(left([boots]), 0.7);
  close(left([end]), 0.8);
  close(left([boots, end]), 0.56);
  close(left([end, boots]), 0.56);
  close(left([boots, end], ['ten']), 0.7);
  close(left([end, boots], ['ten']), 0.8);
});

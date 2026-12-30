import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {equipmentSource} from '../../lab/sources.js';

const {core} = loadData(), all = [...Object.keys(core.items), ...Object.keys(core.shop.parts), ...Object.values(core.shop.grown).map(g => g.to)];

test('mỗi món, thành phần và dạng nâng cấp có địa chỉ riêng trong nguồn, không coi ảnh là thử nghiệm', () => {
  assert.equal(all.length, 177);
  const index = core.itemSources, pointers = new Set(), changes = new Set();
  assert.equal(index.asOf, core.version);
  assert.deepEqual(Object.keys(index.items).sort(), all.sort());
  assert.equal(index.capturePatch, null);
  assert.equal(index.inGameVerified, false);
  for (const n of all) {
    const ref = equipmentSource(core, n);
    assert.equal(ref.status, 'sourced', n);
    assert.ok(ref.image.length);
    for (const id of ref.image) {
      assert.match(id, /^[123]\/(?:0|[1-9]\d*)$/);
      assert.ok(!pointers.has(id));
      pointers.add(id);
    }
    for (const c of ref.changes ?? []) {
      assert.ok(!changes.has(c));
      changes.add(c);
    }
  }
  assert.equal(pointers.size, 186);
  assert.equal(changes.size, 69);
});

test('nguồn áp dụng theo trường và đúng phiên bản, kể cả lớp dữ liệu cục bộ', () => {
  const name = 'Force of Nature';
  assert.equal(equipmentSource(core, name, 'trigger').status, 'official');
  assert.equal(equipmentSource(core, name, 'gold').status, 'sourced');
  assert.equal(equipmentSource(core, 'Immortal Shieldbow', 'recipe').status, 'official');
  assert.equal(equipmentSource(core, 'toString').status, 'unknown');
  assert.equal(equipmentSource({...core, version: '7.3j'}, name).status, 'unknown');
  const changed = {...core, yard: core, items: {...core.items, [name]: core.items[name].replace('mr60', 'mr50')}};
  assert.equal(equipmentSource(changed, name).status, 'unknown');
  assert.equal(equipmentSource(changed, 'Guardian Angel').status, 'sourced');
});

test('chỉ gắn nguồn cho trường đã đối chiếu, giữ riêng mâu thuẫn và số dẫn xuất', () => {
  const status = (item, field, book = core) => equipmentSource(book, item, field).status;
  for (const [name, key] of [['Whispering Circlet', 'chargesPer10s'], ['Crimson Lucidity', 'castorhelp'], ['Blade of the Ruined King', 'rangedCurrentHealthPct'], ['Yun Tal Wildarrows', 'recipe']]) assert.equal(status(name, key), 'official', name);
  assert.equal(status('Force of Nature', 'ap'), 'unknown');
  assert.equal(status("Luden's Echo", 'toString'), 'unknown');
  assert.equal(status("Luden's Echo", 'secondaryTargets'), 'official');
  assert.equal(status('Stormsurge', 'gold'), 'official');
  assert.equal(status('Stormsurge', 'recipe'), 'sourced');
  assert.equal(status('Amplifying Tome', 'recipe'), 'notApplicable');
  assert.equal(status('Muramana', 'gold'), 'derived');
  assert.equal(status('Manamune', 'gold'), 'sourced');
  const next = structuredClone(core);
  next.yard = core;
  next.shop.support.start['Spectral Sickle'].ad++;
  next.shop.paths.Stormsurge.reverse();
  next.shop.parts['Bramble Vest'] += ' hp1';
  assert.equal(status('Spectral Sickle', 'adaptiveAd', next), 'unknown');
  assert.equal(status('Stormsurge', 'recipe', next), 'unknown');
  assert.equal(status('Bramble Vest', 'armor', next), 'unknown');
  assert.equal(status("Luden's Echo", 'mana', next), 'sourced');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {rankValue, rankFact} from '../../lab/ranks.js';

const {core} = loadData();
test('giữ riêng phạm vi mục tiêu, đơn vị, chi phí và nhịp của hiệu ứng', () => {
  assert.equal(rankValue(core, 'Master Yi', 'Q', 'minionMonsterBonus', 3), 165);
  assert.equal(rankValue(core, 'Nunu & Willump', 'Q', 'minionMonsterTrue', 4), 800);
  assert.equal(rankValue(core, 'Yasuo', 'E', 'castCdSec', 1), 0.4);
  assert.equal(rankValue(core, 'Wukong', 'Q', 'empowerCdSec', 3), 7.5);
  assert.equal(rankValue(core, 'Janna', 'R', 'healPerSec', 2), 75);
  assert.equal(rankValue(core, 'Darius', 'R', 'manaCost', 3), 0);
  assert.equal(rankValue(core, 'Akali', 'Q', 'energyCost', 4), 60);
  assert.equal(rankValue(core, 'Akali', 'Q', 'manaCost', 4), null);
  assert.equal(rankValue(core, 'Dr. Mundo', 'E', 'hpCost', 1), 10);
  assert.equal(rankValue(core, 'Zilean', 'R', 'reviveHp', 3), 1100);
  assert.equal(rankValue(core, 'Sion', 'R', 'maxDamage', 3), 1200);
  assert.equal(rankValue(core, 'Yuumi', 'Q', 'baseDamage', 5), 220);
  assert.equal(rankValue(core, 'Sion', 'W', 'targetMaxHpPct', 4), 13);
  assert.equal(rankValue(core, 'Sion', 'W', 'shieldOwnHpPct', 4), 16);
});
test('chỉ đọc bậc có dữ kiện, không lấy lại bảng trước sửa hay tự nội suy', () => {
  for (const x of [-1, 0, 0.5, '1', 4, NaN, Infinity]) assert.equal(rankValue(core, 'Caitlyn', 'R', 'castRange', x), null);
  assert.equal(rankValue(core, 'Caitlyn', 'R', 'castRange', 2), 2250);
  for (const name of ['constructor', 'toString', 'không rõ']) assert.equal(rankFact(core, name, 'R', 'castRange'), null);
  const newer = structuredClone(core);
  newer.yard = core;
  newer.champions.Caitlyn.R = newer.champions.Caitlyn.R.replace('r2750', 'r2850');
  assert.equal(rankValue(newer, 'Caitlyn', 'R', 'castRange', 2), null);
  assert.equal(rankValue(newer, 'Caitlyn', 'W', 'trapLimit', 2), 3);
});
test('7.3i thay đúng dòng của 7.3h, giữ bằng chứng cũ riêng', () => {
  assert.equal(rankValue(core, 'Ezreal', 'W', 'apPct', 1), 90);
  assert.equal(rankValue(core, 'Diana', 'W', 'shieldPerProc', 2), 80);
  assert.equal(rankValue(core, 'Seraphine', 'Q', 'baseDamage', 4), 135);
  assert.equal(rankValue(core, 'Seraphine', 'Q', 'castCdSec', 1), 9);
  assert.equal(rankFact(core, 'Seraphine', 'Q', 'baseDamage').patch, '7.3i');
  assert.equal(rankFact(core, 'Master Yi', 'Q', 'minionMonsterBonus').patch, '7.3h');
});

test('ràng buộc số bậc, nguồn, đơn vị và giá trị của mọi dãy', () => {
  const ids = new Set(), r = core.ranks;
  assert.equal(r.asOf, core.version);
  for (const [name, moves] of Object.entries(r.champions)) for (const [key, fields] of Object.entries(moves)) {
    const at = name + ' ' + key;
    const slot = key.at(-1);
    assert.ok(core.champions[name]?.[slot] && /^(?:[QWER]|(?:Cannon|Hammer|Human)_[QWE])$/.test(key), at);
    if (key.includes('_')) assert.equal(name, key.startsWith('Human_') ? 'Nidalee' : 'Jayce', at);
    for (const [field, [id, ...values]] of Object.entries(fields)) {
      assert.ok(Number.isInteger(id) && id > 0 && !ids.has(id), at);
      ids.add(id);
      assert.match(field, /^[a-z][a-zA-Z0-9]+$/);
      assert.equal(values.length, slot === 'R' ? 3 : name === 'Jayce' || name === 'Yuumi' && slot === 'Q' ? 5 : 4, at);
      assert.ok(values.every(x => Number.isFinite(x) && x >= 0), at);
      if (/^(?:castCdSec|rechargeSec|castRange|rootSec|stunSec)$/.test(field)) assert.ok(values.every(v => v > 0), at);
      if (/^(?:reductionPct|armorPenPct|slowPct|attackSpeedReductionPct|armorReductionPct|mrReductionPct)$/.test(field)) assert.ok(values.every(v => v <= 100), at);
      if (/^(?:arrows|missiles|maxShots|trapLimit|maxWaves)$/.test(field)) assert.ok(values.every(Number.isInteger), at);
      values.forEach((v, i) => assert.equal(rankValue(core, name, key, field, i + 1), r.unresolved.includes(id) ? null : v, at));
    }
  }
  for (const id of [...Object.values(r.riot).flat(), ...r.unresolved]) assert.ok(ids.has(id));
  assert.equal(ids.size, 1643);
  assert.equal(rankFact({...core, version: '7.3g'}, 'Janna', 'R', 'healPerSec'), null);
});

test('đủ thành phần ở từng bậc không có nghĩa là luôn trúng tất cả', () => {
  for (let rank = 1; rank <= 4; rank++) {
    const mel = field => rankValue(core, 'Mel', 'Q', field, rank);
    assert.equal(mel('damagePerMissile') * mel('missiles'), mel('totalDamage'));
    const shield = field => rankValue(core, 'Lux', 'W', field, rank);
    assert.equal(shield('outgoingShield') + shield('returningShield'), [65,120,175,230][rank - 1]);
  }
});

test('đúng dạng, đúng bậc và đúng đối tượng giữ hồi chiêu', () => {
  assert.equal(rankValue(core, 'Jayce', 'Cannon_Q', 'baseDamage', 5), 325);
  assert.equal(rankValue(core, 'Jayce', 'Hammer_Q', 'baseDamage', 5), 270);
  assert.equal(rankValue(core, 'Jayce', 'Q', 'baseDamage', 5), null);
  assert.equal(rankValue(core, 'Jayce', 'Hammer_E', 'monsterDamageCap', 2), 275);
  assert.equal(rankValue(core, 'Nidalee', 'Human_E', 'baseHeal', 3), 100);
  assert.equal(rankValue(core, 'Nidalee', 'Human_E', 'maxHeal', 3), 200);
  assert.equal(rankValue(core, 'Nidalee', 'Cougar_E', 'maxHeal', 3), null);
  assert.equal(rankValue(core, 'Talon', 'E', 'castCdSec', 1), null);
  assert.equal(rankValue(core, 'Talon', 'E', 'terrainCdSec', 1), 135);
  assert.equal(rankValue(core, 'Talon', 'E', 'terrainCdSec', 4), 60);
});

test('không lấy nguồn đang bất đồng cho nhánh khác hoặc coi như giá trị 0', () => {
  for (const [name, key, field, id] of [['Hwei','E','pullDamage',484], ['Rell','W','mountedMoveFlat',1150]]) {
    assert.equal(rankFact(core, name, key, field).status, 'conflict');
    assert.equal(rankFact(core, name, key, field).id, id);
    assert.equal(rankValue(core, name, key, field, 1), null);
  }
  assert.equal(rankValue(core, 'Hwei', 'E', 'fearDamage', 1), 70);
  assert.equal(rankValue(core, 'Hwei', 'E', 'rootDamage', 1), 70);
});

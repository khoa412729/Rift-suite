import test from 'node:test';
import assert from 'node:assert/strict';
import {ROSTER, ROSTER_CASES, ROSTER_LIVE} from '../roster.mjs';
import {grade, gradeLive} from '../run.mjs';
import {loadData} from '../../../app/build.mjs';

const ALL = [...ROSTER_CASES, ...ROSTER_LIVE];

test('bộ đề từng tướng hợp lệ: mã không trùng, tướng có thật và đi được đường đó, không tướng nào ở hai bên', () => {
  const {champions, builds} = loadData();
  assert.equal(new Set(ALL.map(c => c.id)).size, ALL.length);
  for (const [name, lanes] of Object.entries(ROSTER)) for (const lane of lanes) assert.ok(builds[name][lane], `${name} ${lane}`);
  for (const c of ALL) for (const d of [c.d, c.other, ...(c.each ?? []).filter(d => d.me)].filter(Boolean)) {
    const names = [d.me, ...Object.values(d.allies), ...Object.values(d.enemies)].filter(Boolean);
    assert.ok(names.every(n => champions[n]), `${c.id} ${names.filter(n => !champions[n])}`);
    assert.equal(new Set(names).size, names.length, `${c.id} có tướng bị lặp`);
  }
});

for (const name of Object.keys(ROSTER)) test(`${name}: đi đường, trang bị, giao tranh và lời dặn trong trận đều theo trận đang chơi`, () => {
  const mine = l => l.filter(c => c.id.startsWith(`${name} `)), wrong = l => l.filter(c => !c.ok).map(c => c.id);
  assert.ok(mine(ROSTER_CASES).length > 15 && mine(ROSTER_LIVE).length > 5);
  assert.deepEqual([...wrong(grade(mine(ROSTER_CASES))), ...wrong(gradeLive(mine(ROSTER_LIVE)))], []);
});

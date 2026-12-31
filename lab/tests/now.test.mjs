import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {pressPlan} from '../now.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const US = {baron: 'Ornn', jungle: 'Vi', dragon: 'Jinx', support: 'Lulu'}, SOFT = {baron: 'Garen', jungle: 'Lee Sin', mid: 'Annie', dragon: 'Ashe', support: 'Soraka'}, WALL = {baron: 'Dr. Mundo', jungle: 'Sion', mid: 'Galio', dragon: "Cho'Gath", support: 'Braum'};
const draft = (me, enemies, more = {}) => ({me, lane: 'mid', allies: US, enemies, ...more});

test('đang mạnh với tướng gây sát thương đều từ xa: bắt ai, bằng chiêu nào, giữ chiêu nào để thoát', () => {
  const p = pressPlan(core, draft('Akshan', SOFT));
  assert.deepEqual([p.shoot, p.thin, p.tool, p.away, p.fed], [true, true, 'Q', 'E', false]);
  assert.ok(['Annie', 'Ashe', 'Soraka'].includes(p.target), p.target);
  assert.equal(pressPlan(core, draft('Akshan', WALL)).thin, false);
  assert.equal(pressPlan(core, draft('Akshan', SOFT, {strong: [p.target]})).fed, true);
  assert.ok(pressPlan(core, draft('Ahri', SOFT)).cast, 'dồn chiêu từ xa vẫn theo cách cũ');
});

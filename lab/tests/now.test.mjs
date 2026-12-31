import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {leavePlan, pressPlan} from '../now.js';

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

test('kém đúng một người: hạ kẻ vừa hạ gục đồng đội thì đủ người trở lại', () => {
  const zed = {...SOFT, mid: 'Zed'}, {dragon, ...rest} = US, {support, ...two} = rest, short = (allies, more) => leavePlan(core, {...draft('Akshan', zed), allies, leave: true, ...more});
  assert.deepEqual(short(rest, {lost: {dragon: 'Jinx'}, strong: ['Zed']}).avenge, {who: 'Zed', mate: 'Jinx'});
  assert.equal(short(two, {lost: {dragon: 'Jinx', support: 'Lulu'}, strong: ['Zed']}).avenge, null, 'kém hai người thì chỉ rút');
  assert.equal(leavePlan(core, {...draft('Ahri', zed), allies: rest, lost: {dragon: 'Jinx'}}).avenge, null);
});

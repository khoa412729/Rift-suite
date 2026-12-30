import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, seen} from './load.mjs';
import {answers, handle} from '../src/lab.js';
import {coreOf} from '../src/tell.js';
import {meet} from '../../lab/meet.js';

const core = coreOf(data), cutsUlt = x => x.id === 'stop' && x.vs.includes('R');

test('Gió Mùa tiếp tục sau khi Janna di chuyển, cả hai nơi xét tương tác đều không khuyên ngắt chiêu này', () => {
  for (const enemy of Object.keys(data.champions)) {
    if (enemy === 'Janna') continue;
    assert.equal(meet(core, enemy, 'Janna').gain.some(cutsUlt), false, enemy);
    assert.equal(answers(data, enemy, 'Janna').some(cutsUlt), false, enemy);
  }
  for (const foe of ['Katarina', 'Samira']) {
    assert.ok(meet(core, 'Janna', foe).gain.some(cutsUlt), foe);
    assert.match(handle(data, 'Janna', [], foe).tip, /ngắt R/, foe);
  }
});

test('lời sẵn sàng giữ chiêu ngắt Samira, không giữ để ngắt Janna hay dặn Janna chờ đối thủ hết khống chế', () => {
  const ready = d => seen(draft({lane: 'support', ...d})).all.join(' ');
  const versus = enemies => ready({me: 'Alistar', enemies});
  const wind = versus({support: 'Janna'});
  assert.match(wind, /Janna/);
  assert.doesNotMatch(wind, /ngắt (?:được )?chiêu cuối của Janna/);
  assert.match(versus({dragon: 'Samira'}), /ngắt chiêu cuối của Samira/);
  const mine = ready({me: 'Janna', allies: {baron: 'Garen', jungle: 'Master Yi', mid: 'Ahri', dragon: 'Jinx'},
    enemies: {baron: 'Malphite', jungle: 'Vi', mid: 'Annie', dragon: 'Ashe', support: 'Alistar'}});
  assert.doesNotMatch(mine, /ngắt (?:được )?chiêu cuối của bạn|Chờ địch dùng hết khống chế rồi mới kích hoạt chiêu cuối/);
});

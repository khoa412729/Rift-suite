// Không chấm tên tướng tối ưu. Điều kiện ở đây là người được giao việc phải có mặt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, stateOf} from './load.mjs';
import {runMatch} from '../src/match.js';
import {numbersPlan} from '../../lab/now.js';
import {coreOf} from '../src/tell.js';
import {runLive} from '../src/live.js';
import {LIVE} from '../src/state.js';

const allies = {baron: 'Ornn', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'};
const enemies = {baron: 'Malphite', jungle: 'Lee Sin', mid: 'Zed', dragon: 'Caitlyn', support: 'Leona'};
const game = (changes = {}) => runMatch(data, stateOf(draft({lane: 'jungle', me: 'Master Yi', allies, enemies, ...changes})));
const play = (m, live) => runLive(data, m, {...LIVE, ...live});
const orders = x => [...x.advice.filter(l => l.about).map(l => l.text), x.clash.title, ...x.clash.lines, ...x.clash.targets.map(t => t.name)].join(' ');

test('địch mạnh vắng mặt thì không giữ chiêu cho họ, vẫn tính món mua cho lúc họ trở lại', () => {
  const m = game(), before = structuredClone(m), bought = m.loadout.items.slice(0, 2).map(i => i.name);
  for (const foe of Object.values(enemies)) {
    const ready = play(m, {foe, bought});
    for (const away of [[foe], [foe, 'Ornn', 'Jinx'], Object.values(enemies)]) {
      const x = play(m, {foe, bought, away});
      assert.ok(!orders(x).includes(foe), orders(x));
      assert.deepEqual(x.kit, ready.kit);
    }
  }
  assert.deepEqual(m, before);
});

test('người cuối cùng của mỗi đội không thể vào sau đồng đội, không suy ra thắng đấu tay đôi từ người vắng', () => {
  const m = game(), away = [...Object.values(allies), 'Malphite', 'Lee Sin', 'Caitlyn', 'Leona'];
  for (const self of ['ahead', 'even', 'behind']) {
    const x = play(m, {self, away});
    assert.doesNotMatch(orders(x), /đồng đội|rừng địch bỏ trống/i);
    assert.doesNotMatch(x.clash.verdict, /có thể chủ động/);
  }
});

test('đánh dấu người rừng vắng không có nghĩa cả khu rừng bỏ trống', () => {
  const x = play(game(), {away: ['Lee Sin']});
  assert.doesNotMatch(orders(x), /rừng địch bỏ trống/i);
  assert.match(x.clash.verdict, /Trừng Phạt/);
});

test('khi địch không còn ai, không chờ họ tới tranh và không dặn đồng đội mở giao tranh', () => {
  const x = play(game(), {ally: 'Jinx', foe: 'Zed', away: Object.values(enemies)});
  assert.equal(x.clash.targets.length, 0);
  assert.doesNotMatch(orders(x), /giao tranh|tới tranh|áp sát|Zed/);
});

test('chưa nhập tướng đi rừng địch thì không kết luận đã hết Trừng Phạt hay tự tin gọi Baron', () => {
  const {jungle, ...partial} = enemies;
  const x = play(game({enemies: partial}), {away: ['Malphite', 'Caitlyn', 'Leona']});
  assert.doesNotMatch([x.clash.verdict, ...x.clash.lines].join(' '), /không có Trừng Phạt|lấy Baron|trừng phạt ngay/i);
});

test('mọi tập người vắng của một trận đủ đội hình đều tôn trọng quân số và Trừng Phạt', () => {
  const them = Object.values(enemies);
  const d = draft({lane: 'mid', me: 'Ahri', allies: {baron: 'Ornn', jungle: 'Vi', dragon: 'Jinx', support: 'Lulu'}, enemies});
  const names = [...Object.values(d.allies), ...them];
  for (let mask = 0; mask < 2 ** names.length; mask++) {
    const away = names.filter((_, i) => mask & 1 << i), a = 5 - away.filter(n => !them.includes(n)).length, b = 5 - away.filter(n => them.includes(n)).length;
    const p = numbersPlan(coreOf(data), d, away);
    assert.equal(p.mode === 'leave', a < b, away.join());
    assert.equal(p.mode === 'take', b === 0 || b <= 2 && a >= b + 2, away.join());
    if (p.prize === 'Baron') {
      assert.ok(a >= 3 && b > 0 && a > b, away.join());
      assert.equal(p.smite, !away.includes('Lee Sin'));
      assert.ok(!p.smite || !away.includes('Vi'), away.join());
    }
  }
});

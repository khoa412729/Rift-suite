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

test('mất người đi rừng, lời về Rồng không được vừa gọi phá trụ vừa ưu tiên tranh trong hang', () => {
  const m = game({lane: 'dragon', me: 'Draven', allies: {baron: 'Tryndamere', jungle: "Kha'Zix", mid: 'Zed', support: 'Pyke'}, enemies: {baron: 'Ornn', jungle: 'Sion', mid: 'Galio', dragon: "Cho'Gath", support: 'Braum'}});
  for (const down of [['Ornn', 'Galio'], ['Ornn', 'Galio', 'Braum']]) {
    const x = play(m, {dragon: 'Infernal', away: ["Kha'Zix", ...down]});
    assert.match(x.clash.verdict, /phá trụ/);
    assert.ok(x.dragon.length, 'vẫn giải thích giá trị của Rồng');
    assert.doesNotMatch(x.dragon.join(' '), /ưu tiên tranh|lao vào|mới giao tranh/);
  }
});

test('người đi rừng địch vắng còn tướng khác thì không tự giả định được tiêu Trừng Phạt lúc vào hang', () => {
  const x = play(game(), {away: ['Malphite', 'Lee Sin', 'Leona']});
  assert.equal(x.clash.title, 'Lấy Baron');
  assert.doesNotMatch(orders(x), /Dùng Trừng Phạt ngay/);
  assert.match(orders(x), /Trừng Phạt.*kết liễu/);
});

test('chỉ biết hai người đi rừng thì chưa đủ căn cứ để gọi Baron hay đếm số người phải hạ', () => {
  const m = game({allies: {jungle: 'Vi'}, lane: 'mid', me: 'Bard', enemies: {jungle: 'Darius', mid: 'Veigar'}});
  const x = play(m, {away: ['Darius']});
  assert.match(x.clash.verdict, /chưa rõ|chưa đủ/i);
  assert.doesNotMatch(x.clash.verdict, /Baron cần|lấy Baron/i);
});

test('đang kém hai người thì không bảo vượt sông lấy trụ đối diện, kể cả Rồng có lợi cho đối thủ', () => {
  const m = game({lane: 'support', me: 'Braum', allies: {baron: 'Ornn', jungle: 'Sion', mid: 'Galio', dragon: "Cho'Gath"}, enemies: {baron: 'Tryndamere', jungle: "Kha'Zix", mid: 'Zed', dragon: 'Draven', support: 'Pyke'}});
  const x = play(m, {dragon: 'Infernal', away: ['Ornn', 'Sion']});
  assert.match(x.clash.verdict, /lùi/);
  assert.match(x.dragon.join(' '), /Draven/);
  assert.doesNotMatch(x.dragon.join(' '), /lấy trụ|tranh|lao vào|phục kích/);
});

test('bằng người nhưng đã quyết định chờ chủ lực thì không giao nhiệm vụ mở giao tranh', () => {
  const m = game({me: 'Maokai', lane: 'support', allies: {baron: 'Tryndamere', jungle: 'Dr. Mundo', mid: 'Sylas', dragon: 'Ashe'}, enemies: {baron: 'Fiora', jungle: 'Vi', mid: 'Karma', dragon: 'Lucian', support: 'Senna'}});
  assert.match(m.verdict.title, /Mở giao tranh/);
  const x = play(m, {away: ['Sylas', 'Lucian']});
  assert.match(x.clash.verdict, /không chủ động giao tranh/);
  assert.doesNotMatch(orders(x), /Mở giao tranh|lao vào Karma/);
  assert.deepEqual(x.clash.targets, []);
  assert.ok(x.clash.lines.some(l => /chiêu|rút|chặn/.test(l)));
});

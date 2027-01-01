import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {pair} from '../pair.js';
import {pairBench} from '../bench.mjs';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta}, NAMES = Object.keys(data.champions);
const has = (a, b, id, by, to) => { const x = pair(core, a, b).find(p => p.id === id && p.who[0] === a); assert.ok(x, `${a} và ${b}: ${JSON.stringify(pair(core, a, b))}`); if (by) assert.equal(x.by, by, `${a}: ${JSON.stringify(x)}`); if (to) assert.equal(x.to, to, `${b}: ${JSON.stringify(x)}`); };

test('hai tướng phối hợp nhờ chiêu nào', () => {
  has('Malphite', 'Yasuo', 'air', 'R', 'R');
  has('Gragas', 'Yasuo', 'air');
  has('Malphite', 'Orianna', 'ball', null, 'R');
  has('Amumu', 'Miss Fortune', 'follow', 'R', 'R');
  has('Morgana', 'Caitlyn', 'chain', 'Q', 'W');
  has('Leona', 'Jhin', 'chain', null, 'W');
  has('Lulu', "Kog'Maw", 'speed', 'W');
  has('Milio', 'Jinx', 'reach', 'W');
  has('Morgana', 'Master Yi', 'cover', 'E');
  has('Zilean', 'Jinx', 'save', 'R');
  has('Kalista', 'Leona', 'ferry', 'R');
  has('Braum', 'Ashe', 'proc', 'P');
  has('Janna', 'Vayne', 'peel');
  has('Jarvan IV', 'Galio', 'escort', null, 'R');
  has('Leona', 'Samira', 'hold');
});

test('không có chiêu ăn khớp thì không nói; chưa có dữ kiện thì im lặng', () => {
  assert.equal(pair(core, 'Soraka', 'Yasuo').some(x => x.id === 'air'), false);
  assert.equal(pair(core, 'Master Yi', 'Orianna').some(x => x.id === 'follow'), false);
  assert.equal(pair(core, 'Lulu', 'Orianna').some(x => x.id === 'speed'), false, 'Orianna không sống nhờ đòn đánh');
  assert.equal(pair(core, 'Morgana', 'Olaf').some(x => x.id === 'cover'), false, 'Olaf tự miễn khống chế');
  assert.deepEqual(pair(core, 'Tướng lạ', 'Leona'), []);
});

test('chỉ nêu chiêu có thật, thứ tự hai tướng không đổi kết quả', () => {
  for (const a of NAMES) for (const b of NAMES) {
    if (a >= b) continue;
    const l = pair(core, a, b);
    assert.deepEqual(l, pair(core, b, a), `${a} ${b}`);
    for (const x of l) { assert.ok(x.w > 0); for (const [n, k] of [[x.who[0], x.by], [x.who[1], x.to]]) assert.ok(k === null || core.champions[n][k], `${n} ${k}`); }
  }
});

test('phối hợp đã đối chiếu: Lab xếp hạng ít nhất bằng luật theo nhãn cũ', () => {
  const HAND = 0.712, {rank} = pairBench(data)((a, b) => { const l = pair(core, a, b); return l.length ? l[0].w + l.slice(1).reduce((s, x) => s + x.w * 0.3, 0) : 0; });
  assert.ok(rank >= HAND, rank.toFixed(3));
});

test('xạ thủ được giữ chân hộ thì dồn sát thương, chỉ tướng đánh gần mới cần áp sát', () => {
  const how = (a, b) => pair(core, a, b).find(x => x.id === 'hold')?.how;
  assert.equal(how('Maokai', 'Xayah'), 'burst');
  assert.equal(how('Maokai', 'Master Yi'), 'reach');
});

test('nối chiêu cuối chỉ khi cả nhóm địch bị giữ lại: đẩy lùi làm địch tản ra, chiêu dừng ở tướng đầu tiên thì không trúng cả nhóm', () => {
  const follow = (a, b) => pair(core, a, b).some(x => x.id === 'follow' && x.who[0] === a);
  for (const a of ['Vi', 'Viego']) assert.ok(!follow(a, 'Ziggs'), a);
  assert.equal(pair(core, 'Maokai', 'Ziggs').find(x => x.id === 'follow').by, 'R');
  for (const a of ['Amumu', 'Leona', 'Malphite']) assert.ok(follow(a, 'Ziggs'), a);
  // Chiêu cuối của Braum chỉ hất tung lâu người đầu tiên, nhưng vùng làm chậm mạnh giữ cả nhóm lại: vẫn nối được, kém chắc hơn.
  const braum = pair(core, 'Braum', 'Ziggs').find(x => x.id === 'follow'); assert.deepEqual([braum.by, braum.how], ['R', 'slow']);
});

test('phối hợp nhờ chiêu của người này làm chiêu của người kia mạnh hơn', () => {
  has('Nami', "Kog'Maw", 'empower', 'E'); has('Nami', 'Vayne', 'empower', 'E'); has('Nami', 'Twitch', 'empower', 'E');
  // Cặp Nami và Lucian đã có trong bảng phối hợp viết tay; Lab thấy phần lớn sát thương của Lucian đến từ chiêu nên không tính thêm.
  has('Ryze', 'Seraphine', 'deepen', 'W', 'E'); has('Morgana', 'Seraphine', 'deepen', 'Q', 'E'); has('Ashe', 'Seraphine', 'deepen', null, 'E');
  // Chiêu 2 của Ryze chỉ trói người đã dính chiêu 3: câu phối hợp phải mang theo chiêu mồi.
  assert.equal(pair(core, 'Ryze', 'Seraphine').find(x => x.id === 'deepen').prime, 'E'); assert.equal(pair(core, 'Morgana', 'Seraphine').find(x => x.id === 'deepen').prime, undefined);
  has('Amumu', 'Brand', 'expose', 'P'); has('Amumu', 'Lillia', 'expose', 'P'); has('Amumu', 'Syndra', 'expose', 'P');
  assert.ok(!pair(core, 'Akali', 'Seraphine').some(x => x.id === 'deepen'), 'chậm nửa giây thì chiêu nối tiếp chưa tới nơi');
  assert.ok(!pair(core, 'Lux', 'Seraphine').some(x => x.id === 'deepen' && x.how === 'root'), 'đã trói được thì không nhắc tới làm chậm');
  // Khống chế phải đủ điều kiện mới có vẫn tạo được cơ hội đặt bẫy, chỉ là kém chắc hơn. Soraka chỉ trói khi địch đứng yên trong vùng đủ lâu nên không tính.
  has('Kennen', 'Caitlyn', 'chain', 'P', 'W'); has('Ryze', 'Caitlyn', 'chain', 'W', 'W'); assert.ok(!pair(core, 'Soraka', 'Caitlyn').some(x => x.id === 'chain' && x.who[0] === 'Soraka'));
  const w = (a, b, id) => pair(core, a, b).find(x => x.id === id && x.who[0] === a)?.w ?? 0;
  assert.ok(w('Kennen', 'Caitlyn', 'chain') < w('Morgana', 'Caitlyn', 'chain'));
  assert.equal(w('Nami', 'Syndra', 'empower'), 0, 'pháp sư không sống nhờ đòn đánh');
  assert.equal(w('Amumu', 'Vayne', 'expose'), 0, 'không gây sát thương phép');
  assert.equal(w('Miss Fortune', 'Brand', 'expose'), 0, 'chỉ tăng sát thương của chính mình');
});

test('nội tại chia tốc đánh cho đồng đội ở gần cũng là một chỗ phối hợp, nhưng kém chiêu tăng tốc đánh chủ động', () => {
  has('Nunu & Willump', "Kog'Maw", 'speed', 'P');
  const w = a => pair(core, a, "Kog'Maw").find(x => x.id === 'speed' && x.who[0] === a).w;
  assert.ok(w('Nunu & Willump') < w('Lulu'));
});

test('hất tung vẫn mở được chiêu cuối cần mục tiêu đang bay khi choáng cùng chiêu kéo dài hơn', () => {
  has('Nautilus', 'Yasuo', 'air', 'R', 'R');
  has('Sylas', 'Yasuo', 'air', 'E', 'R');
  const change = R => ({...core, champions: {...core.champions, Nautilus: {...core.champions.Nautilus, R}}});
  const flight = R => pair(change(R), 'Nautilus', 'Yasuo').filter(x => x.id === 'air');
  for (const stun of [0.5, 1, 2]) {
    const rows = flight(`stun${stun} knockup1 overlap aimed cd60`);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].how, 'knockup');
  }
  assert.equal(flight('stun2 aimed cd60').length, 0);
  assert.equal(flight('stun2 knockup1 cond cd60').length, 0);
});

test('chiêu cuối bắt buộc mục tiêu đang bay không nối được chỉ từ choáng và không tính trùng khi đã có hất tung', () => {
  for (const ally of NAMES.filter(n => n !== 'Yasuo')) {
    const rows = pair(core, ally, 'Yasuo').filter(x => x.who[0] === ally);
    assert.ok(!rows.some(x => x.id === 'follow' && x.to === 'R'), ally);
    assert.ok(rows.filter(x => x.id === 'air').length <= 1, ally);
  }
  assert.equal(pair(core, 'Amumu', 'Yasuo').some(x => x.id === 'air'), false);
  has('Amumu', 'Ziggs', 'follow', 'R', 'R');
});
test('chiêu cuối là bẫy đặt sẵn thì không phải chiêu nối tiếp khống chế cả nhóm', () => {
  for (const [a, b] of [['Amumu', 'Teemo'], ['Annie', 'Teemo'], ['Amumu', 'Thresh']]) assert.equal(pair(core, a, b).some(x => x.id === 'follow' && x.who[1] === b), false, `${a} và ${b}`);
  has('Annie', 'Miss Fortune', 'follow', 'R', 'R');
});

test('chiêu chỉ dùng được với một đồng đội đã chọn từ đầu trận thì được đánh dấu, chiêu chở ai cũng được thì không', () => {
  const ferry = (a, b) => pair(core, a, b).find(x => ['ferry', 'fetch'].includes(x.id) && x.who[0] === a);
  assert.equal(ferry('Kalista', 'Leona').bound, true);
  assert.ok(!ferry('Thresh', 'Jinx').bound);
});

test('nối chiêu cuối: khống chế quá ngắn, hoặc làm địch không nhận sát thương, thì không nối theo được', () => {
  const follow = (a, b) => pair(core, a, b).find(x => x.id === 'follow' && x.who[0] === a);
  for (const [a, b] of [['Aatrox', 'Miss Fortune'], ['Aatrox', 'Viktor'], ['Bard', 'Aurora'], ['Bard', 'Miss Fortune'], ['Norra', 'Miss Fortune']]) assert.notEqual(follow(a, b)?.by, {Aatrox: 'Q', Bard: 'R', Norra: 'W'}[a], `${a} và ${b}`);
  // Nói được cách địch bị giữ lại: kéo vào một chỗ khác với làm choáng.
  assert.equal(follow('Aurelion Sol', 'Hwei').how, 'pull');
  assert.equal(follow('Amumu', 'Miss Fortune').how, 'stun');
  assert.equal(follow('Lillia', 'Aurora').how, 'sleep');
});

test('hai cách phối hợp chủ dự án xác nhận trong game: khống chế của đồng đội cộng dấu cho Kai\'Sa, Yasuo nối R sau R của Diana', () => {
  has('Diana', 'Yasuo', 'air', 'R', 'R');
  assert.equal(pair(core, 'Diana', 'Yasuo').find(x => x.id === 'air').how, 'airborne');
  for (const a of ['Jarvan IV', 'Leona', 'Nautilus', 'Ashe', 'Malphite', 'Rakan']) has(a, "Kai'Sa", 'mark', null, 'R');
  // Vùng kéo dần của Aurelion Sol không làm bất động nên không cộng dấu: phải dùng chiêu cuối làm choáng.
  has('Aurelion Sol', "Kai'Sa", 'mark', 'R', 'R');
  // Người không khống chế được, hoặc không phải người mở giao tranh, thì không tạo được thời cơ cho R.
  for (const a of ['Soraka', 'Master Yi', 'Sivir']) assert.ok(!pair(core, a, "Kai'Sa").some(x => x.id === 'mark'), a);
  // Đi từ dữ kiện của chiêu, không theo tên: chỉ chiêu cuối cần dấu mới được lợi; chiêu kéo khác chưa ai xác nhận nên Yasuo chưa nối được.
  for (const b of NAMES) if (b !== "Kai'Sa") assert.ok(!pair(core, 'Leona', b).some(x => x.id === 'mark'), b);
  for (const a of ['Orianna', 'Swain', 'Darius']) assert.ok(!pair(core, a, 'Yasuo').some(x => x.id === 'air'), a);
});

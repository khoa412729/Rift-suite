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
});

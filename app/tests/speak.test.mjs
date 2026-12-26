import test from 'node:test';
import assert from 'node:assert/strict';
import {data} from './load.mjs';
import {speak} from '../src/speak.js';

test('chiêu gọi theo bản tiếng Việt của Riot, viết hoa đúng chỗ', () => {
  for (const [raw, want] of [
    ['Giữ E để chặn R của Ashe.', 'Giữ chiêu 3 để chặn chiêu cuối của Ashe.'], ['R của bạn dễ bị ngắt. Q cũng vậy.', 'Chiêu cuối của bạn dễ bị ngắt. Chiêu 1 cũng vậy.'],
    ['Dùng chiêu Q trước, rồi W và E.', 'Dùng chiêu 1 trước, rồi chiêu 2 và chiêu 3.'], ['Phản công sau lượt Q thứ ba.', 'Phản công sau lượt chiêu 1 thứ ba.'], ['Né nhóm chiêu Q/E.', 'Né nhóm chiêu 1/chiêu 3.'],
    ["Chờ Kai'Sa dùng R.", "Chờ Kai'Sa dùng chiêu cuối."], ['Bản 7.3i, lượt R1 và B2.', 'Bản 7.3i, lượt R1 và B2.'], ['Cả đội ê chề, e ngại đủ điều.', 'Cả đội ê chề, e ngại đủ điều.'],
  ]) assert.equal(speak(raw), want);
  assert.deepEqual(speak({skill: 'QWE', levels: ['Q', 'E'], lines: ['Giữ W cho Zed.', null, 3]}), {skill: 'QWE', levels: ['Q', 'E'], lines: ['Giữ chiêu 2 cho Zed.', null, 3]});
});

test('không câu nào trong dữ liệu còn chữ Q, W, E, R sau khi đổi, và đổi lần nữa thì không khác', () => {
  let n = 0;
  const walk = x => {
    if (typeof x === 'string' && x.includes(' ')) {
      const s = speak(x);
      assert.doesNotMatch(s, /(?<![\p{L}\p{N}'’&.-])[PQWER](?![\p{L}\p{N}'’])/u, x);
      assert.doesNotMatch(s, /chiêu chiêu|chiêu nội tại/iu, x);
      assert.equal(speak(s), s);
      if (s !== x) n++;
    } else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk({champions: data.champions, counters: data.counters, synergies: data.synergies, duels: data.duels, builds: data.builds});
  assert.ok(n > 400, String(n));
});

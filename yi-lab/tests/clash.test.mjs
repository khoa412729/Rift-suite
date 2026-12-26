import test from 'node:test';
import assert from 'node:assert/strict';
import {CLASH_CASES, CLASH_SAMPLES} from '../clash.mjs';
import {grade, spread} from '../run.mjs';
import {loadData} from '../../app/build.mjs';

/** Những câu về giao tranh mà Strat hiện chưa trả lời được. Làm được câu nào thì xóa câu đó khỏi đây; không được thêm câu mới vào. */
const OPEN = [];

test('bộ đề giao tranh hợp lệ: mã không trùng, tướng có thật, không tướng nào ở hai bên', () => {
  const {champions} = loadData();
  assert.equal(new Set(CLASH_CASES.map(c => c.id)).size, CLASH_CASES.length);
  for (const c of CLASH_CASES) for (const d of [c.d, c.other].filter(Boolean)) {
    const names = [d.me, ...Object.values(d.allies), ...Object.values(d.enemies)].filter(Boolean);
    assert.ok(names.every(n => champions[n]), `${c.id} ${names.filter(n => !champions[n])}`);
    assert.equal(new Set(names).size, names.length, `${c.id} có tướng bị lặp`);
  }
});

test('mọi lối chơi: vào lúc nào, đánh ai, giữ chiêu nào đều theo trận đang chơi', () => {
  assert.deepEqual(grade(CLASH_CASES).filter(c => !c.ok).map(c => c.id), OPEN);
});

// Đo trên 40 trận mỗi tướng cho nhanh nên chừa thêm chút sai số; đo kỹ 120 trận thì không tướng nào quá 35%.
for (const [me, lane] of CLASH_SAMPLES) test(`${me}, ${lane}: câu giao tranh không lặp lại ở quá nhiều trận`, () => {
  const {top, kinds} = spread(me, lane, 40)['giao tranh'];
  assert.ok(top <= 42 && kinds > 6, `${me}: ${top}% số trận dùng cùng một câu, ${kinds} cách nói`);
});

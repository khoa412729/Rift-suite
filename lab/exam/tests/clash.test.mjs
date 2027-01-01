import test from 'node:test';
import assert from 'node:assert/strict';
import {CLASH_CASES, CLASH_SAMPLES} from '../clash.mjs';
import {grade, spread} from '../run.mjs';
import {loadData} from '../../../app/build.mjs';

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

// Đo nhanh trên 40 trận. Vượt mức thì đo kỹ lại trên 120 trận, vì 40 trận có thể lệch gần 10% do may rủi.
for (const [me, lane] of CLASH_SAMPLES) test(`${me}, ${lane}: câu giao tranh không lặp lại ở quá nhiều trận`, () => {
  const quick = spread(me, lane, 40)['giao tranh'], {top, kinds} = quick.top <= 42 ? quick : spread(me, lane, 120)['giao tranh'];
  assert.ok(top <= (quick.top <= 42 ? 42 : 35) && kinds > 6, `${me}: ${top}% số trận dùng cùng một câu, ${kinds} cách nói`);
});

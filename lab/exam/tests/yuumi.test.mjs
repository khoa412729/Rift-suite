import test from 'node:test';
import assert from 'node:assert/strict';
import {YUUMI_CASES} from '../yuumi.mjs';
import {grade} from '../run.mjs';
import {loadData} from '../../../app/build.mjs';

/** Những câu về Yuumi mà Strat hiện chưa trả lời được. Làm được câu nào thì xóa câu đó khỏi đây; không được thêm câu mới vào. */
const OPEN = [];

test('bộ đề Yuumi hợp lệ: mã không trùng, tướng có thật, không tướng nào ở hai bên', () => {
  const {champions} = loadData();
  assert.equal(new Set(YUUMI_CASES.map(c => c.id)).size, YUUMI_CASES.length);
  for (const c of YUUMI_CASES) for (const d of [c.d, c.other, c.pick].filter(Boolean)) {
    const names = [d.me, ...Object.values(d.allies), ...Object.values(d.enemies)].filter(Boolean);
    assert.ok(names.every(n => champions[n]), `${c.id} ${names.filter(n => !champions[n])}`);
    assert.equal(new Set(names).size, names.length, `${c.id} có tướng bị lặp`);
  }
});

test('Yuumi: bám ai, mua gì, rời ra lúc nào, giao tranh thế nào đều theo trận đang chơi', () => {
  assert.deepEqual(grade(YUUMI_CASES).filter(c => !c.ok).map(c => c.id), OPEN);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {CASES, TEAMS} from '../cases.mjs';
import {grade, spread} from '../run.mjs';
import {loadData} from '../../app/build.mjs';

/** Những câu Strat hiện chưa trả lời được. Làm được câu nào thì xóa câu đó khỏi đây; không được thêm câu mới vào. */
const OPEN = ['T4', 'N1', 'N4', 'C2'];

test('bộ đề hợp lệ: mã không trùng, tướng có thật, không tướng nào ở hai bên', () => {
  const {champions} = loadData();
  assert.equal(new Set(CASES.map(c => c.id)).size, CASES.length);
  for (const c of CASES) for (const d of [c.d, c.other, c.pick].filter(Boolean)) {
    const names = [d.me, ...Object.values(d.allies), ...Object.values(d.enemies)].filter(Boolean);
    assert.ok(names.every(n => champions[n]), `${c.id} ${names.filter(n => !champions[n])}`);
    assert.equal(new Set(names).size, names.length, `${c.id} có tướng bị lặp`);
  }
  for (const [k, t] of Object.entries(TEAMS)) assert.equal(new Set(Object.values(t)).size, 5, k);
});

test('Strat không trả lời kém đi: câu đã đạt phải giữ, câu vừa làm được phải xóa khỏi danh sách còn thiếu', () => {
  assert.deepEqual(grade().filter(c => !c.ok).map(c => c.id), OPEN);
});

test('đo độ thích ứng chạy lại được, ra cùng một số', () => {
  assert.deepEqual(spread('Master Yi', 'jungle', 30), spread('Master Yi', 'jungle', 30));
});

test('câu giao tranh của Yi đổi theo trận: không cách nói nào chiếm quá 35% số trận', () => {
  for (const lane of ['baron', 'jungle', 'mid', 'dragon', 'support']) { const s = spread('Master Yi', lane, 150)['giao tranh']; assert.ok(s.top <= 35, `${lane}: ${s.top}%`); }
});

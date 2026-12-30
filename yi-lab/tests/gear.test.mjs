import test from 'node:test';
import assert from 'node:assert/strict';
import {draftOf, ENTRIES, gradeGear, KINDS, WANT} from '../gear.mjs';

/** Số câu đúng thấp nhất của mỗi kiểu lên đồ. Làm tốt hơn thì nâng số này lên; không được hạ xuống. Luật cũ, trước khi Lab tính, đúng 1.088 câu.
 *  Ghi lại ngày 28/12/2026 khi đổi sang bảng tỉ lệ thắng ngày 27/12 và lấy trận bình thường từ 61 đội: `fig`, `critm`, `ench` thấp hơn mức cũ một tới ba câu. Lab cũ trên cùng bảng còn thấp hơn (1.327 câu so với 1.333), xem `docs/ROADMAP.md`. */
const FLOOR = {
  fig: 174, mburst: 126, apa: 94, crit: 113, tsup: 75, tank: 122, mdps: 134, ench: 43, msup: 64, tpeel: 10, sad: 30,
  apf: 90, due: 48, ada: 55, onh: 48, jug: 27, adsup: 14, senna: 7, critm: 47, critaa: 12, mvlad: 8,
};

test('bộ đề trang bị: 1.367 câu cho mọi tướng, không kiểu lên đồ nào kém đi', () => {
  const rows = gradeGear(), got = {};
  for (const r of rows) got[r.type] = (got[r.type] ?? 0) + r.ok;
  assert.equal(rows.length, 1367);
  assert.deepEqual(Object.keys(got).sort(), Object.values(KINDS).flat().sort());
  assert.deepEqual(got, FLOOR, 'số nào cao hơn thì ghi lại vào FLOOR');
});

test('đội hình cho mọi cặp tướng và đường luôn đủ mười người khác nhau', () => {
  for (const {me, lane} of ENTRIES) for (const team of Object.keys(WANT)) {
    const {allies, enemies} = draftOf(me, lane, team), roster = [me, ...Object.values(allies), ...Object.values(enemies)];
    assert.equal(new Set(roster.filter(Boolean)).size, 10, `${me} ${lane} ${team}: ${roster.join()}`);
  }
});

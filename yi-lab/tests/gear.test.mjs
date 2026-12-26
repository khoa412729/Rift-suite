import test from 'node:test';
import assert from 'node:assert/strict';
import {gradeGear, KINDS} from '../gear.mjs';

/** Số câu đúng thấp nhất của mỗi kiểu lên đồ. Làm tốt hơn thì nâng số này lên; không được hạ xuống. Luật cũ, trước khi Lab tính, đúng 1.088 câu. */
const FLOOR = {
  fig: 171, mburst: 123, apa: 90, crit: 113, tsup: 75, tank: 122, mdps: 133, ench: 44, msup: 63, tpeel: 10, sad: 30,
  apf: 80, due: 48, ada: 55, onh: 48, jug: 27, adsup: 14, senna: 7, critm: 45, critaa: 12, mvlad: 8,
};

test('bộ đề trang bị: 1.361 câu cho mọi tướng, không kiểu lên đồ nào kém đi', () => {
  const rows = gradeGear(), got = {};
  for (const r of rows) got[r.type] = (got[r.type] ?? 0) + r.ok;
  assert.equal(rows.length, 1361);
  assert.deepEqual(Object.keys(got).sort(), Object.values(KINDS).flat().sort());
  assert.deepEqual(got, FLOOR, 'số nào cao hơn thì ghi lại vào FLOOR');
});

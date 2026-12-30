import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('kiểm toán đếm riêng phần so được, chưa so được và số khác nguồn', () => {
  const file = fileURLToPath(new URL('../audit-core.mjs', import.meta.url));
  const report = JSON.parse(execFileSync(process.execPath, [file, '--details'], {encoding: 'utf8'}));
  assert.equal(report.active.total, 4 * report.champions);
  assert.equal(report.passive.total, report.champions);
  for (const r of [report.active, report.passive]) {
    assert.equal(r.range + r.approximateRange + r.noRange, r.total);
    assert.equal(r.estimated.length, r.approximateRange);
    assert.equal(r.missing.length, r.noRange);
  }
  assert.equal(report.mainRates + report.otherRates + report.noLaneRate.length, report.roles);
  if (typeof report.archive === 'string') {
    assert.match(report.archive, /bỏ qua đối chiếu/);
    return;
  }
  const {total, checked, skippedForms, skippedByGroup, grouped, different} = report.archive.rankCandidates;
  const sum = obj => Object.values(obj).reduce((a, b) => a + b, 0);
  assert.equal(total, 1643); // Năm tệp CSV tại 64d91ff.
  assert.equal(checked + sum(skippedForms) + sum(skippedByGroup), total);
  assert.equal(checked, Object.values(grouped).reduce((n, g) => n + g.rows, 0));
  assert.equal(different.length, Object.values(grouped).reduce((n, g) => n + g.rows - g.sameNumbers, 0));
  assert.equal(grouped.recharge.rows, 6);
  assert.equal(grouped.duration.rows, 30);
});

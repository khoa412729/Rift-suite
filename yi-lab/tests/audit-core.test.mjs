import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {hasDuplicateKeys} from '../audit-core.mjs';

const file = fileURLToPath(new URL('../audit-core.mjs', import.meta.url));
const report = JSON.parse(execFileSync(process.execPath, [file, '--details'], {encoding: 'utf8'}));
const {archive} = report;

test('báo khóa JSON bị ghi đè, kể cả ký tự mã hóa, không nhầm hai đối tượng khác nhau', () => {
  assert.equal(hasDuplicateKeys(String.raw`{"p":[{"x":1},{"x":2}],"q":"\"x\":","q2":null}`), false);
  assert.equal(hasDuplicateKeys(String.raw`{"p":{"x":1,"\u0078":2}}`), true);
  assert.equal(hasDuplicateKeys('{"a":{"x":1},"a":null}'), true);
});

test('kiểm toán đếm riêng phần so được, chưa so được và số khác nguồn', () => {
  assert.ok(report.jsonFiles > 0);
  assert.deepEqual(report.filesWithDuplicateKeys, []);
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
  const {total, checked, skippedForms, skippedByGroup, grouped, different, skipped} = report.archive.rankCandidates;
  const sum = obj => Object.values(obj).reduce((a, b) => a + b, 0);
  assert.equal(total, 1643); // Năm tệp CSV tại 64d91ff.
  assert.equal(checked + sum(skippedForms) + sum(skippedByGroup), total);
  assert.equal(checked, Object.values(grouped).reduce((n, g) => n + g.rows, 0));
  assert.equal(different.length, Object.values(grouped).reduce((n, g) => n + g.rows - g.sameNumbers, 0));
  assert.equal(grouped.recharge.rows, 6);
  assert.equal(grouped.duration.rows, 30);
  assert.equal(grouped.effect_duration.rows, 20);
  assert.equal(grouped.attack_damage.rows, 40);
  assert.equal(grouped.ability_power.rows, 6);
  assert.equal(grouped.damage_reduction.rows, 17);
  assert.equal(grouped.health.rows, 32);
  assert.equal(skipped.length + checked, total);
  assert.equal(new Set([...different, ...skipped].map(s => s.split(' ')[0])).size, different.length + skipped.length);
});

test('đối chiếu cả bậc giữa, nhận đủ 424 hàng và giữ số mới của Riot', () => {
  if (typeof archive === 'string') return;
  const {counts, errors, review} = archive.rankCandidates.fullRanks;
  assert.deepEqual(errors, []);
  assert.equal(review.length, 424);
  assert.equal(new Set(review.map(x => x.id)).size, 424);
  assert.equal(counts.updated, 4);
  assert.equal(counts.transcribed + counts.updated + counts.conflict + (counts.unmapped ?? 0), 1643);
  assert.equal(review.find(x => x.id === 962).field, 'empowerCdSec');
  assert.equal(review.find(x => x.id === 1709).field, 'castCdSec');
  assert.equal(review.find(x => x.id === 849).reason, 'target');
});

test('giữ mốc 254, 23 và 147 cố định, kể cả hàng đã chuyển dạng hoặc sửa đúng', () => {
  if (typeof archive === 'string') return;
  const {review, counts, originalScope} = archive.rankCandidates.fullRanks;
  assert.equal(originalScope.checked, 1473);
  assert.equal(originalScope.different, 254 - originalScope.noLongerDifferent.length + originalScope.newlyDifferent.length);
  assert.deepEqual(counts, {transcribed: 1637, updated: 4, conflict: 2});
  assert.equal(review.filter(r => r.original === 'different').length, 254);
  assert.equal(review.filter(r => r.original === 'form').length, 23);
  assert.equal(review.filter(r => r.original === 'unpaired').length, 147);
  assert.equal(review.find(r => r.id === 573).field, 'slowPct');
  assert.equal(review.find(r => r.id === 575).original, 'form');
  assert.equal(review.find(r => r.id === 1518).reason, 'corrected');
  assert.ok(review.every(r => r.values.length >= 3 && r.expected.length === r.values.length));
});

test('đối chiếu mức tăng từng chỉ số riêng với hai đầu đã làm tròn', () => {
  if (typeof archive === 'string') return;
  assert.deepEqual(archive.levels.differences, []);
  assert.equal(archive.levels.growth, 144 * 4 + 120 * 2);
  assert.equal(archive.levels.speed, 141);
  assert.equal(archive.levels.regen, 143);
  assert.deepEqual(archive.levels.regenConflict, ['Shyvana']);
  assert.deepEqual(archive.levels.derivedSpeed.sort(), ['Hwei', "Rek'Sai", 'Sylas']);
  assert.deepEqual(archive.levels.updated.sort(), ['Nocturne.ad', 'Tristana.ad', 'Ziggs.armor']);
});

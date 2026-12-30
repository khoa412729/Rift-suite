import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {auditItems} from '../audit-items.mjs';

const {core} = loadData(), audit = auditItems(core, true);
test('kiểm trực tiếp 186 ghi chép cho 177 món, không ưu tiên giá cũ trước 7.3i', {skip: !audit.available}, () => {
  assert.equal(audit.images, 186);
  assert.equal(audit.entries, 177);
  assert.equal(audit.changes, 69);
  assert.equal(audit.checked, 621);
  assert.deepEqual(audit.errors, []);
  const cost = audit.rows.find(r => r.name === 'Stormsurge' && r.field === 'gold');
  assert.deepEqual([cost.image, cost.expected, cost.actual, cost.status], [2800, 2900, 2900, 'updated']);
  assert.equal(audit.rows.filter(r => r.status === 'corroborated').length, 41);
});

test('gỡ một hệ số và hoán đổi nguồn phải được phát hiện', {skip: !audit.available}, () => {
  const itemSources = structuredClone(core.itemSources);
  [itemSources.items.Heartsteel.image, itemSources.items.Redemption.image] = [itemSources.items.Redemption.image, itemSources.items.Heartsteel.image];
  const broken = auditItems({...core, itemSources, items: {...core.items, 'Ardent Censer': core.items['Ardent Censer'].replace(/ manaregen\S+/, '')}});
  assert.ok(broken.errors.some(e => e.startsWith('Heartsteel sai địa chỉ')));
  assert.ok(broken.errors.includes('Ardent Censer manaregen'));
});

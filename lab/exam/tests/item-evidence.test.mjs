import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../../app/build.mjs';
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

test('kiểm riêng 27 thay đổi hiệu ứng, không coi việc tìm được tên món là đã khớp', {skip: !audit.available}, () => {
  assert.equal(audit.effectChecks, 27);
  assert.equal(audit.effects.length, 27);
  assert.ok(audit.effects.every(x => x.match));
  assert.equal(audit.effects.filter(x => x.unit === 'formula').length, 3);
  const d = structuredClone(core);
  const swap = (name, before, after) => { d.items[name] = d.items[name].replace(before, after); };
  swap('Immortal Shieldbow','380~700/320~550','320~550/380~700');
  swap("Luden's Echo",'9ap','9ad');
  swap('Yun Tal Wildarrows','o:as35','a:as35');
  swap('Radiant Virtue','12/6ownx6','12/6ownx3');
  d.shop.support.growth.interval = 30;
  const broken = auditItems(d, true);
  assert.equal(broken.effects.filter(x => !x.match).length, 7);
  assert.equal(broken.errors.filter(x => x.startsWith('Hiệu ứng')).length, 7);
});

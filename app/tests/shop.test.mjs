import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {applyShopGroups} from '../build.mjs';
import {canBuy, purchases} from '../src/shop.js';
import {shopGroups} from '../../lab/shop.js';
import {makeBuild} from '../src/build.js';
import {data, LANES, draft} from './load.mjs';

const {items} = data;
test('bản chiếu dùng khi đọc trực tiếp giữ các giới hạn của Core cho mọi trang bị', () => {
  const table = JSON.parse(fs.readFileSync(new URL('../data/items.json', import.meta.url), 'utf8'));
  const groups = shopGroups(data.core.shop);
  for (const [name, entry] of Object.entries(table)) {
    assert.deepEqual(entry, items[name], name);
    if (!entry.start) assert.equal(groups[name], entry.boots ? 'boots' : entry.group, name);
  }
});

test('chỉ thay nhóm của Core, giới hạn hiển thị phải thay theo kể cả khi còn nhãn cũ', () => {
  const copy = structuredClone(items), shop = structuredClone(data.core.shop);
  shop.groups.active = shop.groups.active.filter(n => n !== 'Redemption');
  copy.Redemption.boots = true;
  applyShopGroups(copy, shop);
  assert.ok(canBuy(copy, 'support', ["Mikael's Blessing", 'Boots of Mana'], 'Redemption'));
  applyShopGroups(copy, data.core.shop);
  assert.ok(!canBuy(copy, 'support', ["Mikael's Blessing", 'Boots of Mana'], 'Redemption'));
});

test('bộ hiển thị không cho mang hai kích hoạt hoặc hai nhánh Nước Mắt, vẫn ghép được Quyền Trượng với Chuộc Tội', () => {
  assert.ok(canBuy(items, 'support', ['Rod of Ages'], 'Redemption'));
  assert.ok(!canBuy(items, 'support', ["Mikael's Blessing"], 'Redemption'));
  assert.ok(!canBuy(items, 'support', ['Whispering Circlet'], 'Manamune'));
  assert.deepEqual(purchases(items, 'support', ['Black Mist Scythe', 'Whispering Circlet', 'Redemption', 'Locket of the Iron Solari', 'Manamune', 'Boots of Mana']), ['Black Mist Scythe', 'Whispering Circlet', 'Redemption', 'Boots of Mana']);
});

test('cả năm chế độ lên đồ giữ luật khi đổi đường hoặc mượn bộ của đường khác', () => {
  const group = shopGroups(data.core.shop);
  // 11 tướng từng có hai món kích hoạt trong cùng bộ ở fc950ff, thêm tướng đỡ đòn, đấu sĩ và xạ thủ.
  const roster = process.env.SHOP_ALL === '1' ? Object.keys(data.builds)
    : ['Bard', 'Janna', 'Karma', 'Lulu', 'Milio', 'Nami', 'Seraphine', 'Sona', 'Soraka', 'Yuumi', 'Zilean', 'Braum', 'Darius', 'Ezreal'];
  for (const me of roster) for (const lane of LANES) {
    const available = ['Ahri', 'Rammus', 'Zed', 'Vayne', 'Leona', 'Thresh'].filter(n => n !== me);
    const enemies = Object.fromEntries(LANES.map((l, i) => [l, available[i]]));
    const state = draft({lane, me, enemies});
    for (const mode of ['match', 'base', 'alt', 'ahead', 'behind']) {
      const names = makeBuild(data, state, mode).items.map(i => i.name);
      const at = [me, lane, mode, ...names].join(' ');
      assert.equal(names.length, 6, at);
      assert.deepEqual(purchases(items, lane, names), names, at);
      assert.equal(new Set(names.map(n => group[n] ?? n)).size, 6, at);
      assert.equal(names.filter(n => group[n] === 'quest').length, +(lane === 'support'), at);
      assert.equal(names.filter(n => group[n] === 'boots').length, 1, at);
      assert.ok(names.filter(n => group[n] === 'active').length <= 1, at);
    }
  }
});

// Mô tả và hàng chỉ số đối chiếu riêng. Xem nguồn của từng thay đổi trong core/README.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {read} from '../../lab/read.js';

const champions = JSON.parse(fs.readFileSync(new URL('../champions.json', import.meta.url)));
const ability = (name, key) => read(champions[name][key]);

test('chiêu có hai lượt giữ đúng thời gian tích lại ở bậc đầu và bậc cuối', () => {
  for (const [name, key, first, last] of [
    ['Amumu', 'Q', 13, 11.5], ['Caitlyn', 'W', 25, 10], ['Milio', 'E', 16, 13],
    ["Vel'Koz", 'W', 16, 13], ['Vi', 'E', 11, 8], ['Zilean', 'Q', 13.5, 10.5],
  ]) {
    const f = ability(name, key);
    assert.equal(f.charges, 2, name);
    assert.deepEqual(f.cd, [first, last], name);
  }
});

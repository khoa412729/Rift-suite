// Lab đọc hiệu ứng của ngọc: ngọc mạnh dần, ngọc chỉ bật sau khi hạ gục, ngọc tăng riêng một loại chiêu.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {unit} from '../unit.js';
import {strike} from '../score.js';

const json = f => JSON.parse(fs.readFileSync(new URL(`../../${f}`, import.meta.url)));
const core = {champions: json('core/champions.json'), items: json('core/items.json'), runes: json('core/runes.json'), spells: json('core/spells.json'), builds: json('app/data/builds.json'), meta: json('app/data/meta.json')};
const foe = {hp: 3000, armor: 90, mr: 70, sum: () => 0}, all = o => o.p + o.m + o.t;
/** Sát thương tăng thêm bao nhiêu phần khi có ngọc này. */
const more = (name, rune, items = []) => all(strike(core, unit(core, name, [...items, rune]), foe)) / all(strike(core, unit(core, name, items), foe)) - 1;

test('Sĩ Khí tăng chiêu 1, 2, 3 nên hợp với tướng dùng chiêu hơn tướng đánh thường', () => {
  assert.ok(more('Ryze', 'Battle Zeal') > 0.02);
  assert.ok(more('Ryze', 'Battle Zeal') > more('Tryndamere', 'Battle Zeal') * 2);
});

test('Bậc Thầy Nguyên Tố chỉ tăng chiêu cuối', () => {
  assert.ok(more('Annie', 'Axiom Arcanist') > 0.01);
  assert.equal(more('Jax', 'Axiom Arcanist') < more('Annie', 'Axiom Arcanist'), true);
});

test('Thu Thập Hắc Ám tính cả số linh hồn đã có ở giữa trận', () => {
  const plain = {...core, runes: {...core.runes, 'Dark Harvest': core.runes['Dark Harvest'].replace(' soul11', '')}};
  const at = c => all(strike(c, unit(c, 'Evelynn', ['Dark Harvest']), foe));
  assert.ok(at(core) > at(plain) + 20);
});

test('Cường Lực cần đánh thường ba lần liên tiếp: có thêm tốc độ đánh thì bật được nhiều lần hơn', () => {
  const burst = {...core, runes: {...core.runes, Empowerment: core.runes.Empowerment.replace(' amp8', '')}}, adds = items => all(strike(burst, unit(burst, 'Lux', [...items, 'Empowerment']), foe)) - all(strike(burst, unit(burst, 'Lux', items), foe));
  assert.ok(more('Lucian', 'Empowerment') > 0.08);
  assert.ok(adds(['Phantom Dancer']) > adds([]) * 1.1);
});

test('Nguyệt Quế Cao Ngạo chỉ tính một phần thời gian vì phải hạ gục mới bật', () => {
  const sure = {...core, runes: {...core.runes, Hubris: core.runes.Hubris.replace('k:', '')}};
  assert.ok(unit(core, 'Zed', ['Hubris']).ad > unit(core, 'Zed', []).ad);
  assert.ok(unit(core, 'Zed', ['Hubris']).ad < unit(sure, 'Zed', ['Hubris']).ad);
});

test('Vững Vàng tăng giáp và kháng phép theo phần trăm, càng nhiều giáp càng lợi', () => {
  const by = items => unit(core, 'Ornn', [...items, 'Unshakeable']).armor / unit(core, 'Ornn', items).armor;
  assert.ok(Math.abs(by(['Thornmail']) - 1.06) < 0.001);
});

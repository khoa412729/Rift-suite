import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {levelStats} from '../levels.js';
import {equippedRegen, unit} from '../unit.js';

const {core} = loadData();
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' ≠ ' + b);

test('hồi cơ bản tính theo phần trăm, có đủ đồ ghép và các dạng nâng cấp', () => {
  for (const [name, pct] of Object.entries({
    'Ardent Censer': 50, 'Boots of Mana': 75, 'Echoes of Helia': 50, 'Harmonic Echo': 50, 'Imperial Mandate': 50, 'Ionian Boots of Lucidity': 50,
    "Mikael's Blessing": 50, Redemption: 50, "Shurelya's Battlesong": 50, 'Staff of Flowing Water': 50, 'Whispering Circlet': 50,
    'Bandleglass Mirror': 50, 'Forbidden Idol': 25, "Spellslinger's Shoes": 100, 'Crimson Lucidity': 75, 'Diadem of Songs': 50,
  })) assert.equal(unit(core, 'Lulu', [name]).sum('manaregen'), pct, name);
  for (const [name, pct] of Object.entries({Heartsteel: 150, 'Kaenic Rookern': 100, "Knight's Vow": 100, "Warmog's Armor": 100})) {
    assert.equal(unit(core, 'Garen', [name]).sum('hpregen'), pct, name);
  }
});

test('hồi mỗi 5 giây theo cấp, không tạo năng lượng cho tướng không có thanh năng lượng', () => {
  for (const level of [1, 8, 15]) {
    const mana = levelStats(core, 'Lulu', level), bare = levelStats(core, 'Garen', level);
    const u = equippedRegen(core, 'Lulu', level, ['Bandleglass Mirror', 'Forbidden Idol', 'Heartsteel']);
    close(u.mp5, mana.mp5 * 1.75);
    close(u.hp5, mana.hp5 * 2.5);
    const g = equippedRegen(core, 'Garen', level, ['Boots of Mana']);
    assert.equal(g.mp5, null);
    close(g.hp5, bare.hp5 * 1.5);
    assert.equal(equippedRegen(core, 'Shyvana', level, ['Heartsteel']).hp5, null);
  }
  assert.equal(equippedRegen(core, 'Lulu', 16, []), null);
});

test('chỉ số thích ứng chỉ cấp một nhánh, không cộng cả công lẫn phép', () => {
  for (const [name, ad, ap] of [['Spectral Sickle', 10, 20], ['Black Mist Scythe', 14, 28], ['Gluttonous Greaves', 12, 20], ['Immortal Treads', 12, 20]]) {
    for (const [stat, physical] of [['=ad100', true], ['=ap100', false]]) {
      const bare = unit(core, 'Ezreal', [stat]), full = unit(core, 'Ezreal', [stat, name]);
      close(full.ad - bare.ad, physical ? ad : 0);
      close(full.ap - bare.ap, physical ? 0 : ap);
    }
  }
});

test('Chỉ số lớn lên sau khi hoàn thành nhiệm vụ, có giới hạn và không nhận trước thời điểm', () => {
  const at = (name, seconds) => unit(core, 'Ezreal', ['=ad100', name], null, {questSeconds: seconds});
  const before = at('Black Mist Scythe', 59);
  for (const [s, times] of [[60, 1], [599, 9], [600, 10], [3600, 10]]) {
    close(at('Black Mist Scythe', s).hp - before.hp, 25 * times);
    close(at('Black Mist Scythe', s).ad - before.ad, 2 * times);
    close(at('Spectral Sickle', s).ad, at('Spectral Sickle', 0).ad);
  }
});

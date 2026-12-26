import test from 'node:test';
import assert from 'node:assert/strict';
import {data} from './load.mjs';
import {search} from '../src/search.js';

test('tìm tên: không dấu, viết hoa, gõ tắt, bỏ dấu nháy', () => {
  for (const [q, want] of [['mf', 'Miss Fortune'], ['yi', 'Master Yi'], ['lee', 'Lee Sin'], ['kha', "Kha'Zix"], ['KHAZIX', "Kha'Zix"], ['ksante', "K'Santé"], ["k'santé", "K'Santé"],
    ['j4', 'Jarvan IV'], ['tf', 'Twisted Fate'], ['mundo', 'Dr. Mundo'], ['reksai', "Rek'Sai"], ['jin', 'Jinx'], ['xin', 'Xin Zhao'], ['asol', 'Aurelion Sol'], ['  leona ', 'Leona']]) {
    assert.equal(search(data, q)[0], want, q);
  }
  assert.deepEqual(search(data, ''), []);
  assert.deepEqual(search(data, 'zzzz'), []);
  assert.ok(search(data, 'a').length <= 5);
  for (const n of Object.keys(data.champions)) assert.equal(search(data, n)[0], n);
});

test('bộ gõ tiếng Việt đang bật vẫn tìm ra tướng, gõ thiếu chữ đôi cũng được', () => {
  for (const [q, want] of [['ahé', 'Ashe'], ['âtõ', 'Aatrox'], ['bảd', 'Bard'], ['blitzcảnk', 'Blitzcrank'], ['daiú', 'Darius'], ['gaẻn', 'Garen'], ['lê sin', 'Lee Sin'], ['mí', 'Miss Fortune'], ['têmo', 'Teemo'], ['tưitch', 'Twitch'],
    ['ưukong', 'Wukong'], ['naú', 'Nasus'], ['thréh', 'Thresh'], ['zeỉ', 'Zeri'], ['yauó', 'Yasuo'], ['kasadin', 'Kassadin'], ['anie', 'Annie'], ['ngộ không', 'Wukong'], ['ngo khong', 'Wukong']]) {
    assert.ok(search(data, q).slice(0, 3).includes(want), `${q}: ${search(data, q)}`);
  }
  assert.deepEqual(search(data, 'ưưưư'), []);
});

test('mỗi tướng ra đầu danh sách sau tối đa ba chữ cái gõ, hoặc nằm trong năm ô hiện ra', () => {
  const plain = s => s.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase();
  const slow = Object.keys(data.champions).filter(n => ![1, 2, 3].some(k => search(data, plain(n).slice(0, k)).includes(n)) && !data.champions[n].alias.some(a => a.length < 4));
  assert.deepEqual(slow, []);
});

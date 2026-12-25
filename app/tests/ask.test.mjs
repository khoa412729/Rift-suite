import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, randomDraft, LANES} from './load.mjs';
import {newMatch, lanesNow, mineOf} from '../src/draft.js';
import {about, factsText, analysisPrompt, picksPrompt, askTurns, readPrompt, parse, goodOf, nameOf, itemsOf, readBuild, readPicks, applyReading, matchKey, questions, failure, tidy} from '../src/ask.js';

const rammus = draft({lane: 'jungle', me: 'Rammus', allies: {baron: 'Garen', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Mordekaiser', jungle: "Kha'Zix", mid: 'Ahri', dragon: 'Ziggs', support: 'Thresh'}, bans: ['Zed']});
const vn = n => data.items[n].vn;

test('mọi đặc điểm của tướng và của chiêu đều được viết ra tiếng Việt cho Claude', () => {
  for (const n of Object.keys(data.champions)) assert.doesNotMatch(about(data, n), /undefined|\{t\}|\{c\}/, n);
  assert.match(about(data, 'Rammus'), /E khiêu khích/);
  assert.match(about(data, 'Rammus'), /Sát thương phép|Sát thương vật lý|Sát thương hỗn hợp/);
});

test('dữ kiện một trận có đủ mười tướng, kết luận của Lab và trang bị tính sẵn', () => {
  const t = factsText(data, rammus);
  for (const n of ['Rammus', 'Garen', 'Orianna', 'Jinx', 'Lulu', 'Mordekaiser', "Kha'Zix", 'Ahri', 'Ziggs', 'Thresh']) assert.ok(t.includes(`- ${n}:`), n);
  assert.match(t, /Đã cấm: Zed/);
  assert.match(t, /Địch chủ yếu gây sát thương phép/);
  assert.match(t, /Mordekaiser khắc chế Garen/);
  assert.ok(t.includes(vn('Hollow Radiance')) && t.includes(vn('Thornmail')));
  assert.ok(t.includes(data.meta.date.split('-').reverse()[0]), 'có ngày của số liệu');
});

test('dữ kiện dựng được cho mọi trận dở dang, không lòi chữ của máy, không quá dài', () => {
  for (let i = 0; i < 400; i++) {
    const full = randomDraft(i, {full: i % 2 === 0}), d = i % 3 ? full : {...full, me: null};
    for (const text of [factsText(data, d), picksPrompt(data, {...d, me: null}, 'pick'), picksPrompt(data, d, 'ban')]) {
      assert.doesNotMatch(text, /undefined|NaN|\[object|null|\{t\}/, `#${i}`);
      assert.ok(new TextEncoder().encode(text).length < 60_000, `#${i} dài ${text.length}`);
    }
  }
  assert.doesNotThrow(() => factsText(data, draft({})));
  assert.doesNotThrow(() => analysisPrompt(data, draft({me: 'Rammus', lane: 'jungle'})));
});

test('lời giao việc nói rõ vai trò, tên trang bị được dùng và các phần phải viết', () => {
  const t = analysisPrompt(data, rammus);
  for (const [n, i] of Object.entries(data.items)) if (!i.start) assert.ok(t.includes(i.vn), n);
  for (const k of ['thang', 'duong', 'giao-tranh', 'doi-thu', 'trang-bi', 'loi-the', 'bat-loi', 'doi-do', 'dau-tran', 'giua-tran', 'cuoi-tran', 'muc-tieu']) assert.ok(t.includes(`## ${k}`), k);
});

test('hỏi thêm: lượt đầu là dữ kiện, giữ các câu đã hỏi, kết thúc bằng câu mới', () => {
  const turns = askTurns(data, rammus, {analysis: '## thang\nGiữ Jinx.', past: [{q: 'Gank đâu?', a: 'Đường Rồng.'}], question: 'Thua đường thì sao?'});
  assert.equal(turns[0].role, 'user');
  assert.equal(turns.at(-1).role, 'user');
  assert.match(turns.at(-1).content, /Thua đường thì sao\?/);
  assert.deepEqual(turns.filter(t => t.role === 'assistant').map(t => t.content), ['## thang\nGiữ Jinx.', 'Đường Rồng.']);
  assert.ok(turns.every(t => t.content.trim()));
});

test('đọc câu trả lời theo từng phần, chịu được chữ thừa và phần còn viết dở', () => {
  const p = parse('Xin chào\n## Thang\nBảo vệ Jinx.\n\n**## trang-bi**\n1. [[Giáp Gai]] | chống Kha\'Zix\n- [[Giày Thủy Ngân]] | chống phép\n## doi-thu\nAhri | né E');
  assert.deepEqual(p.thang, [['Bảo vệ Jinx.']]);
  assert.deepEqual(p['trang-bi'], [['[[Giáp Gai]]', "chống Kha'Zix"], ['[[Giày Thủy Ngân]]', 'chống phép']]);
  assert.deepEqual(p['doi-thu'], [['Ahri', 'né E']]);
  assert.deepEqual(parse('## trang-bi\n[[Giáp Gai]] | tốt\n[[Giáp', {done: false})['trang-bi'], [['[[Giáp Gai]]', 'tốt']]);
  assert.deepEqual(parse(''), {});
});

test('tên trang bị, ngọc, phép: nhận tên tiếng Việt lẫn tiếng Anh, tên lạ thì bỏ', () => {
  assert.equal(goodOf(data, vn('Thornmail')).key, 'Thornmail');
  assert.equal(goodOf(data, 'thornmail').key, 'Thornmail');
  assert.equal(goodOf(data, 'Tốc Biến').key, 'Flash');
  assert.equal(goodOf(data, 'Kiếm Vô Địch'), null);
  assert.deepEqual(itemsOf(data, `[[${vn('Thornmail')}]] rồi [[${vn('Force of Nature')}]], [[Kiếm Vô Địch]]`), ['Thornmail', 'Force of Nature']);
});

test('trang bị AI viết được kiểm lại: tên lạ, trùng, sai số giày, cùng nhóm', () => {
  const good = ['Hollow Radiance', "Mercury's Treads", 'Force of Nature', 'Kaenic Rookern', 'Thornmail', "Amaranth's Twinguard"].map(n => [`[[${vn(n)}]]`, 'lý do']);
  const ok = readBuild(data, good);
  assert.equal(ok.items.length, 6);
  assert.deepEqual(ok.issues, []);
  assert.deepEqual(ok.items[0], {name: 'Hollow Radiance', note: 'lý do'});
  const bad = readBuild(data, [...good.slice(0, 4), [`[[${vn('Sunfire Aegis')}]]`, 'x'], ['[[Kiếm Vô Địch]]', 'x']]);
  assert.equal(bad.items.length, 5);
  assert.match(bad.issues.join(' '), /Kiếm Vô Địch/);
  assert.match(bad.issues.join(' '), new RegExp(vn('Sunfire Aegis')));
  assert.match(readBuild(data, good.filter((_, i) => i !== 1)).issues.join(' '), /giày/);
});

test('gợi ý chọn và cấm của AI chỉ giữ tướng có thật và còn chọn được', () => {
  const d = {...rammus, me: null}, parts = parse('## nen-chon\nVi | R giữ chân Ahri | Dễ bị Thresh chặn\nZed | đã cấm\nJinx | đã chọn\nKiên | không có\nAmumu | Khống chế nhiều người\n## nen-tranh\nRammus | Địch nhiều sát thương phép');
  const r = readPicks(data, d, parts, 'pick');
  assert.deepEqual(r.list.map(x => x.name), ['Vi', 'Amumu']);
  assert.deepEqual(r.list[0].reasons.map(x => [x.text, x.score > 0]), [['R giữ chân Ahri', true], ['Dễ bị Thresh chặn', false]]);
  assert.equal(r.list[0].lane, 'jungle');
  assert.equal(r.avoid.name, 'Rammus');
  const b = readPicks(data, d, parse('## nen-cam\nZed | x\nMaster Yi | Jinx không có chiêu cơ động'), 'ban');
  assert.deepEqual(b.list.map(x => x.name), ['Master Yi']);
  assert.ok(b.list[0].ban >= 0 && LANES.includes(b.list[0].lane));
});

test('gợi ý chọn của AI theo đúng tuỳ chọn chỉ tướng của tôi', () => {
  const d = {...draft({lane: 'jungle', enemies: {mid: 'Ahri'}}), pool: {Rammus: 2, Vi: 1}, onlyPool: true}, parts = parse('## nen-chon\nAmumu | khống chế cả nhóm\nVi | bám theo Ahri\n## nen-tranh\nEvelynn | dễ bị bắt');
  assert.deepEqual(readPicks(data, d, parts, 'pick').list.map(x => x.name), ['Vi']);
  assert.deepEqual(readPicks(data, {...d, onlyPool: false}, parts, 'pick').list.map(x => x.name), ['Amumu', 'Vi']);
  assert.deepEqual(readPicks(data, {...d, pool: {}}, parts, 'pick').list.map(x => x.name), ['Amumu', 'Vi'], 'chưa đánh dấu tướng nào thì không lọc');
  assert.deepEqual(readPicks(data, {...d, bans: ['Vi', 'Rammus']}, parts, 'pick').list.map(x => x.name), ['Amumu'], 'tướng của mình đều đã mất thì không giới hạn');
});

test('đọc ảnh: điền đúng đội, đúng đường, đúng người chơi; tên lạ thì báo', () => {
  const m = newMatch({lane: 'jungle'});
  const raw = {me: 'Rammus', lane: 'jungle', allies: [{name: 'Garen', lane: 'baron'}, {name: 'Rammus'}, 'Ahri'], enemies: [{name: "Kha'Zix", lane: 'jungle'}, {name: 'khong co'}, {name: 'Yasuo', lane: 'mid'}], bans: {allies: ['Zed'], enemies: ['Vayne', 'Garen']}, unsure: ['Yasuo', 'Lux']};
  const r = applyReading(data, m, raw);
  assert.equal(mineOf(r.match), 'Rammus');
  assert.equal(r.match.slot, 1);
  assert.deepEqual(r.match.allies.filter(Boolean), ['Garen', 'Rammus', 'Ahri']);
  assert.equal(lanesNow(data, r.match, 'allies').baron, 'Garen');
  assert.equal(lanesNow(data, r.match, 'enemies').mid, 'Yasuo');
  assert.deepEqual(r.match.bans, ['Zed', 'Vayne']);
  assert.deepEqual(r.match.foeBans, ['Vayne']);
  assert.equal(applyReading(data, {...m, bans: ['Zed'], myBan: 'Zed'}, raw).match.myBan, 'Zed', 'tướng bạn đã cấm vẫn là của bạn');
  assert.deepEqual(applyReading(data, {...m, bans: ['Lux'], myBan: 'Lux'}, raw).match.bans, ['Lux', 'Zed', 'Vayne']);
  assert.deepEqual(r.unknown, ['khong co']);
  assert.deepEqual(r.unsure, ['Yasuo']);
  assert.equal(r.count, 7);
});

test('đọc ảnh: không rõ ai là người chơi thì đoán theo vị trí và báo lại; ảnh không có tướng thì giữ nguyên trận', () => {
  const m = newMatch({lane: 'dragon'});
  const r = applyReading(data, m, {allies: ['Garen', 'Vi', 'Ahri', 'Jinx', 'Lulu'], enemies: []});
  assert.equal(mineOf(r.match), 'Jinx');
  assert.equal(r.guessed, true);
  const part = applyReading(data, m, {allies: ['Garen', 'Vi'], enemies: ['Zed']});
  assert.equal(mineOf(part.match), null);
  assert.deepEqual(part.match.allies.filter(Boolean), ['Garen', 'Vi']);
  for (const junk of [null, 'x', [], {}, {allies: 'Garen', enemies: 5, bans: ['Zed'], unsure: 3}]) assert.equal(applyReading(data, m, junk).count, 0);
  const kept = applyReading(data, r.match, {allies: [], enemies: ['Zed', 'Jinx']});
  assert.equal(kept.match.enemies.includes('Jinx'), false, 'một tướng không ở hai đội');
  assert.equal(mineOf(kept.match), 'Jinx');
});

test('tên tướng: nhận tên gọi tắt, bỏ dấu, tên kèm chú thích; không đoán bừa', () => {
  for (const [s, n] of [['khazix', "Kha'Zix"], ['Kha’Zix', "Kha'Zix"], ['j4', 'Jarvan IV'], ['Nunu', 'Nunu & Willump'], ['Wukong (Ngộ Không)', 'Wukong'], ['MISS FORTUNE', 'Miss Fortune']]) assert.equal(nameOf(data, s), n, s);
  for (const s of ['', 'a', 'Teemon', 'Không rõ']) assert.equal(nameOf(data, s), null, s);
});

test('dấu của trận đổi khi đội hình đổi, không đổi khi chỉ khác thứ tự nhập', () => {
  assert.equal(matchKey(rammus), matchKey({...rammus, enemies: Object.fromEntries(Object.entries(rammus.enemies).reverse())}));
  assert.notEqual(matchKey(rammus), matchKey({...rammus, enemies: {...rammus.enemies, mid: 'Lux'}}));
  assert.notEqual(matchKey(rammus), matchKey({...rammus, me: null}));
});

test('câu hỏi có sẵn nói tới đúng người trong trận và bỏ câu đã hỏi', () => {
  const l = questions(data, rammus);
  assert.ok(l.length >= 5 && l.length <= 8);
  assert.ok(l.some(q => q.includes("Kha'Zix")));
  assert.equal(questions(data, rammus, [l[0]]).includes(l[0]), false);
  for (let i = 0; i < 200; i++) for (const q of questions(data, randomDraft(i))) assert.doesNotMatch(q, /undefined|null/, q);
  assert.ok(questions(data, draft({})).length > 0);
});

test('lỗi nào cũng có lời báo tiếng Việt; người dùng tự dừng thì im lặng', () => {
  assert.equal(failure({code: 'cancelled'}), null);
  for (const c of ['not_granted', 'sampling_disabled', 'rate_limited', 'session_expired', 'image_rejected', 'images_unavailable', 'refused', 'invalid_json', 'upstream_error', 'la_lam', undefined]) assert.ok(failure({code: c}).text.length > 10, c);
  assert.equal(failure({code: 'not_granted'}).off, true);
  assert.notEqual(failure({code: 'upstream_error'}).off, true);
  assert.match(failure({code: 'rate_limited', reason: 'usage_limit'}).text, /hạn mức/);
});

test('ảnh: lời giao việc có đủ tên tướng và vị trí của người chơi', () => {
  const t = readPrompt(data, newMatch({lane: 'support'}));
  for (const n of Object.keys(data.champions)) assert.ok(t.includes(n), n);
  assert.match(t, /support/);
});

test('bỏ dấu định dạng thừa khi chép ra chữ thường', () => {
  assert.equal(tidy('## thang\n**Giữ** [[Giáp Gai]] | lý do'), 'Giữ Giáp Gai: lý do');
});

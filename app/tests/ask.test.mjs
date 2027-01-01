import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, randomDraft, LANES} from './load.mjs';
import {ORDER, mineOf, newState, readState, redSide, reduce, slotOf} from '../src/state.js';
import {runMatch} from '../src/match.js';
import {about, factsText, analysisPrompt, picksPrompt, askTurns, readPrompt, parse, goodOf, nameOf, itemsOf, readBuild, readPicks, applyReading, matchKey, questions, failure, tidy, proof} from '../src/ask.js';
import {LIVE} from '../src/state.js';

const rammus = draft({lane: 'jungle', me: 'Rammus', allies: {baron: 'Garen', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Mordekaiser', jungle: "Kha'Zix", mid: 'Ahri', dragon: 'Ziggs', support: 'Thresh'}, bans: ['Zed']});
const vn = n => data.items[n].vn;

test('mọi đặc điểm của tướng và của chiêu đều được viết ra tiếng Việt cho Claude', () => {
  for (const n of Object.keys(data.champions)) assert.doesNotMatch(about(data, n), /undefined|\{t\}|\{c\}/, n);
  assert.match(about(data, 'Rammus'), /chiêu 3 khiêu khích/);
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

test('tướng hiếm: nói tỉ lệ thắng kèm nhóm đã lấy số, không trộn với số của nhóm chính', () => {
  const t = factsText(data, draft({lane: 'jungle', me: 'Rammus', allies: {support: 'Bard', dragon: 'Nilah'}}));
  assert.match(t, /Bard.*ít được chọn; số ở nhóm khác \(Thách Đấu trở lên[^)]*\): thắng 51,7%, chọn 1,1%, cấm 0,2%/);
  assert.match(t, /Nilah.*ít được chọn; số ở nhóm khác \(WRstats[^)]*\): thắng 49,9%(?!,)/);
});

test('dữ kiện dựng được cho mọi trận dở dang, không lòi chữ của máy, không quá dài', () => {
  for (let i = 0; i < 400; i++) {
    const full = randomDraft(i, {full: i % 2 === 0}), d = i % 3 ? full : {...full, me: null};
    for (const text of [factsText(data, d), picksPrompt(data, {...d, me: null}, 'pick'), picksPrompt(data, d, 'ban')]) {
      assert.doesNotMatch(text, /undefined|NaN|\[object|null|\{t\}/, `#${i}`);
      assert.ok(new TextEncoder().encode(text).length < 60_000, `#${i} dài ${text.length}`);
      assert.doesNotMatch(text.replace('Không viết Q, W, E, R.', ''), /(?<![\p{L}\p{N}'.&-])[QWER](?![\p{L}\p{N}'])/u, `#${i} còn gọi chiêu bằng chữ cái`);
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

test('hỏi lúc đang trong trận: Claude biết ai đang mạnh, ai vắng mặt, đã mua gì và Lab tính ra sao', () => {
  const [foe, away] = [rammus.enemies.mid, rammus.enemies.support], live = {...LIVE, team: 'behind', self: 'ahead', foe, ally: rammus.allies.dragon, away: [away], bought: ['Thornmail']}, said = askTurns(data, rammus, {question: 'Mua gì tiếp?', live}).at(-1).content;
  for (const x of ['TÌNH HÌNH LÚC NÀY', 'bất lợi', `Đang mạnh nhất đội địch: ${foe}`, `Đang mạnh nhất đội ta: ${rammus.allies.dragon}`, `Vắng mặt: ${away}`, data.items.Thornmail.vn, 'Mua gì tiếp?']) assert.ok(said.includes(x), `thiếu "${x}" trong ${said}`);
  assert.doesNotMatch(said, /undefined|null|\[object|(?<![\p{L}'])[QWER](?![\p{L}'])/u);
  assert.doesNotMatch(askTurns(data, rammus, {question: 'Mua gì tiếp?'}).at(-1).content, /TÌNH HÌNH/, 'hỏi trước trận thì không có phần này');
  const l = questions(data, rammus, ['Lúc này nên làm gì?'], live);
  assert.ok(l.includes('Lúc này nên làm gì?'), 'tình hình đổi liên tục nên câu đã hỏi vẫn hỏi lại được');
  assert.ok(l.some(q => q.includes(foe)) && l.length < 9); assert.ok(questions(data, rammus, [], LIVE).every(q => !/undefined|null/.test(q)));
});

test('đọc câu trả lời theo từng phần, chịu được chữ thừa và phần còn viết dở', () => {
  const p = parse('Xin chào\n## Thang\nBảo vệ Jinx.\n\n**## trang-bi**\n1. [[Giáp Gai]] | chống Kha\'Zix\n- [[Giày Thủy Ngân]] | chống phép\n## doi-thu\nAhri | né E');
  assert.deepEqual(p.thang, [['Bảo vệ Jinx.']]);
  assert.deepEqual(p['trang-bi'], [['[[Giáp Gai]]', "chống Kha'Zix"], ['[[Giày Thủy Ngân]]', 'chống phép']]);
  assert.deepEqual(p['doi-thu'], [['Ahri', 'né chiêu 3']]);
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
  assert.deepEqual(r.list[0].reasons.map(x => [x.text, x.score > 0]), [['Chiêu cuối giữ chân Ahri', true], ['Dễ bị Thresh chặn', false]]);
  assert.equal(r.list[0].lane, 'jungle');
  assert.equal(r.avoid.name, 'Rammus');
  const b = readPicks(data, d, parse('## nen-cam\nZed | x\nMaster Yi | Jinx không có chiêu cơ động'), 'ban');
  assert.deepEqual(b.list.map(x => x.name), ['Master Yi']);
  assert.ok(b.list[0].ban >= 0 && LANES.includes(b.list[0].lane));
});

const setUp = (change, from = newState()) => reduce(from, {type: 'SETUP', change});
const side = (s, x) => ORDER.filter(id => id[0] === x).map(id => s.draft[id].champion).filter(Boolean);

test('đọc ảnh: ghi đúng đội, đúng vị trí, đúng người chơi; tên lạ thì báo', () => {
  const s = setUp({draftSide: 'first', pickOrder: 1, playerRole: 'jungle'});
  const raw = {me: 'Rammus', lane: 'jungle', allies: [{name: 'Garen', lane: 'baron'}, {name: 'Rammus'}, 'Ahri'], enemies: [{name: "Kha'Zix", lane: 'jungle'}, {name: 'khong co'}, {name: 'Yasuo', lane: 'mid'}], bans: {allies: ['Zed'], enemies: ['Vayne', 'Garen']}, unsure: ['Yasuo', 'Lux']};
  const r = applyReading(data, s, raw);
  assert.equal(mineOf(r.state), 'Rammus');
  assert.equal(slotOf(r.state), 'B2', 'lượt của bạn theo đúng thứ tự trong ảnh');
  assert.equal(r.state.stage, 'pick');
  assert.deepEqual(side(r.state, 'B'), ['Garen', 'Rammus', 'Ahri']);
  assert.deepEqual([r.state.draft.B1.role, r.state.draft.B2.role, r.state.draft.R2.role], ['baron', 'jungle', 'mid']);
  assert.deepEqual([r.state.allyBans, r.state.enemyBans], [['Zed', null, null, null, null], ['Vayne', null, null, null, null]]);
  assert.equal(applyReading(data, reduce(s, {type: 'BAN', side: 'ally', name: 'Zed', mine: true}), raw).state.myBan, 'Zed', 'tướng bạn đã cấm vẫn là của bạn');
  const other = applyReading(data, reduce(s, {type: 'BAN', side: 'ally', name: 'Lux', mine: true}), raw).state;
  assert.deepEqual([other.allyBans.slice(0, 3), other.myBan], [['Lux', 'Zed', null], 'Lux']);
  assert.deepEqual([r.unknown, r.unsure, r.count, r.side], [['khong co'], ['Yasuo'], 7, false]);
  const back = applyReading(data, setUp({draftSide: 'second', pickOrder: 4, playerRole: 'jungle'}), raw).state;
  assert.deepEqual([slotOf(back), side(back, 'R'), side(back, 'B')], ['R2', ['Garen', 'Rammus', 'Ahri'], ["Kha'Zix", 'Yasuo']], 'chọn sau thì đội ta ở bên R');
});

test('đọc ảnh: không rõ ai là người chơi thì đoán theo vị trí và báo lại; ảnh không có tướng thì giữ nguyên trận', () => {
  const s = setUp({draftSide: 'first', pickOrder: 5, playerRole: 'dragon'}), five = {allies: ['Garen', 'Vi', 'Ahri', 'Jinx', 'Lulu'], enemies: []}, r = applyReading(data, s, five);
  assert.deepEqual([mineOf(r.state), slotOf(r.state), r.guessed], ['Jinx', 'B4', true]);
  const part = applyReading(data, setUp({pickOrder: 2}, s), {allies: ['Garen', 'Vi'], enemies: ['Zed']}).state;
  assert.deepEqual([mineOf(part), part.draft.B1.champion, part.draft.B3.champion], [null, 'Garen', 'Vi'], 'chừa lượt của bạn');
  for (const junk of [null, 'x', [], {}, {allies: 'Garen', enemies: 5, bans: ['Zed'], unsure: 3}]) { const x = applyReading(data, s, junk); assert.equal(x.count, 0); assert.equal(x.state, s); }
  const kept = applyReading(data, r.state, {allies: [], enemies: ['Zed', 'Lulu']}).state;
  assert.equal(side(kept, 'B').includes('Lulu'), false, 'một tướng không ở hai đội');
  assert.equal(mineOf(kept), 'Jinx');
});

test('đọc ảnh khi chưa thiết lập: vẫn ghi đủ mười tướng, thiếu gì thì quay về bước thiết lập', () => {
  const raw = {allies: ['Garen', 'Vi', 'Ahri', 'Jinx', 'Lulu'], enemies: ['Darius', 'Lee Sin', 'Zed', 'Caitlyn', 'Thresh'], bans: {}}, r = applyReading(data, newState(), raw);
  assert.deepEqual([r.state.stage, r.side, side(r.state, 'B').length, side(r.state, 'R').length], ['setup', true, 5, 5]);
  assert.equal(applyReading(data, newState(), {...raw, me: 'Vi', lane: 'jungle'}).state.stage, 'ready', 'ảnh cho biết đủ mười tướng và ai là bạn thì mở thẳng kế hoạch');
  assert.doesNotMatch(readPrompt(data, newState()), /undefined/);
});

// Màn hình tải trận: đủ mười tướng nhưng không ghi vị trí của ai, cũng không cho biết đội nào chọn trước.
const LOADING = {me: 'Jarvan IV', allies: ['Sion', 'Jarvan IV', 'Twisted Fate', "Kai'Sa", 'Swain'].map(name => ({name, lane: null})), enemies: ['Dr. Mundo', 'Viego', 'Yasuo', 'Jinx', 'Morgana'].map(name => ({name, lane: null}))};
test('ảnh màn hình tải trận gửi ngay ở trang đầu: tự tính vị trí của bạn và mở thẳng kế hoạch', () => {
  const r = applyReading(data, newState(), LOADING), m = runMatch(data, r.state);
  assert.deepEqual([r.state.stage, r.state.playerRole, mineOf(r.state), r.lane], ['ready', 'jungle', 'Jarvan IV', true]);
  assert.deepEqual([m.draft.allies, m.draft.enemies], [{baron: 'Sion', mid: 'Twisted Fate', dragon: "Kai'Sa", support: 'Swain'}, {baron: 'Dr. Mundo', jungle: 'Viego', mid: 'Yasuo', dragon: 'Jinx', support: 'Morgana'}]);
  assert.equal(applyReading(data, newState(), {...LOADING, unsure: ['Viego']}).state.stage, 'pick', 'còn tướng chưa chắc thì dừng ở bước chọn để xem lại');
  assert.equal(applyReading(data, setUp({playerRole: 'mid'}), LOADING).lane, false, 'đã chọn vị trí thì không phải đoán');
});

test('ảnh không cho biết đội nào chọn trước: không khẳng định Bùa Đỏ ở phía nào cho tới khi người chơi chọn bên', () => {
  const {state} = applyReading(data, newState(), LOADING);
  assert.equal(redSide(state), null);
  assert.equal(runMatch(data, state).slot, null, 'cũng không ghi lượt chọn mà ảnh không cho biết');
  assert.equal(redSide(readState(JSON.parse(JSON.stringify(state)), data).state), null, 'mở lại trận đã lưu vẫn nhớ là chưa biết');
  assert.deepEqual([redSide(setUp({draftSide: 'first'}, state)), redSide(setUp({draftSide: 'second'}, state))], ['dragon', 'baron']);
  assert.equal(mineOf(setUp({draftSide: 'second'}, state)), 'Jarvan IV');
  assert.equal(redSide(applyReading(data, setUp({draftSide: 'second'}), LOADING).state), 'baron', 'đã chọn bên từ trước thì dùng bên đó');
});

test('ảnh đọc được tới đâu thì app hiện được tới đó: thiếu vị trí, thiếu người, không rõ ai là bạn', () => {
  const five = LOADING.allies, foes = LOADING.enemies;
  for (const set of [{}, {pickOrder: 5}, {draftSide: 'second'}, {playerRole: 'mid'}, {draftSide: 'first', pickOrder: 2}]) for (const allies of [[], five.slice(0, 1), five.slice(0, 3), five]) for (const enemies of [[], foes]) for (const me of [null, 'Jarvan IV', 'Swain', 'Viego']) {
    if (!allies.length && !enemies.length) continue;
    const {state: s} = applyReading(data, setUp(set), {me, allies, enemies}), said = JSON.stringify([set, allies.length, enemies.length, me]), m = runMatch(data, s);
    assert.equal(Boolean(mineOf(s)) && !s.playerRole, false, `biết tướng của bạn mà không biết vị trí: ${said}`);
    if (m) assert.ok(m.phases.length && m.loadout.items.length, said);
  }
  const broken = {...newState(), draftSide: 'first', pickOrder: 2, draft: {...newState().draft, B2: {champion: 'Jarvan IV', role: null}}};
  assert.equal(runMatch(data, broken), null, 'trận lỗi đã lưu trên máy vẫn mở lại được');
});

test('đọc ảnh: lời dặn cho Claude nói cách đọc màn hình tải trận', () => {
  const said = readPrompt(data, newState());
  assert.match(said, /màn hình tải trận, hai đội là hai hàng/);
  assert.match(said, /Trừng Phạt/);
});

test('tên tướng: nhận tên gọi tắt, bỏ dấu, tên kèm chú thích; không đoán bừa', () => {
  for (const [s, n] of [['khazix', "Kha'Zix"], ['Kha’Zix', "Kha'Zix"], ['j4', 'Jarvan IV'], ['Nunu', 'Nunu & Willump'], ['Wukong (Ngộ Không)', 'Wukong'], ['MISS FORTUNE', 'Miss Fortune']]) assert.equal(nameOf(data, s), n, s);
  for (const s of ['', 'a', 'Teemon', 'Không rõ']) assert.equal(nameOf(data, s), null, s);
});

test('dấu của trận đổi khi đội hình đổi, không đổi khi chỉ khác thứ tự nhập', () => {
  assert.equal(matchKey(rammus), matchKey({...rammus, enemies: Object.fromEntries(Object.entries(rammus.enemies).reverse())}));
  assert.notEqual(matchKey(rammus), matchKey({...rammus, enemies: {...rammus.enemies, mid: 'Lux'}}));
  assert.notEqual(matchKey(rammus), matchKey({...rammus, me: null}));
  assert.notEqual(matchKey(rammus, 'dragon'), matchKey(rammus, 'baron'), 'đi rừng: bản đồ đổi hướng thì phân tích cũ không còn đúng');
  assert.notEqual(matchKey({...rammus, lane: 'baron'}, 'dragon'), matchKey({...rammus, lane: 'baron'}, 'baron'), 'đi đường: rừng địch tới từ phía nào cũng phụ thuộc bên chọn');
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
  const t = readPrompt(data, setUp({playerRole: 'support'}));
  for (const n of Object.keys(data.champions)) assert.ok(t.includes(n), n);
  assert.match(t, /support/);
});

test('bỏ dấu định dạng thừa khi chép ra chữ thường', () => {
  assert.equal(tidy('## thang\n**Giữ** [[Giáp Gai]] | lý do'), 'Giữ Giáp Gai: lý do');
});

test('AI biết rừng địch dễ tới đường nào trước, theo đúng bên chọn', () => {
  const d = draft({lane: 'baron', me: 'Shen', allies: {jungle: 'Vi', mid: 'Ahri', dragon: 'Ezreal', support: 'Braum'}, enemies: {baron: 'Garen', jungle: 'Lillia', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}});
  const [first, second] = ['dragon', 'baron'].map(red => factsText(data, d, {red}));
  assert.match(first, /Lillia cần Bùa Xanh.*phía Rồng: đường của bạn dễ bị gank đầu tiên/);
  assert.match(second, /Lillia cần Bùa Xanh.*phía Baron/);
});

const yuumi = draft({lane: 'support', me: 'Yuumi', allies: {baron: 'Malphite', jungle: 'Amumu', mid: 'Yasuo', dragon: 'Ezreal'}, enemies: {baron: 'Nautilus', jungle: 'Jarvan IV', mid: 'Galio', dragon: 'Miss Fortune', support: 'Braum'}});
test('chữ của AI: văn nói thành văn viết, bỏ vế nhắc phép bổ trợ mà người chơi không mang', () => {
  const fix = proof(data, ['Heal', 'Exhaust']);
  assert.equal(fix('Đừng đứng dồn một chỗ, đừng rời Ezreal.'), 'Không đứng dồn một chỗ, không rời Ezreal.');
  assert.equal(fix('Cấu rỉa ngoài tầm chiêu 1 của cô ấy.', 'Miss Fortune'), 'Cấu rỉa ngoài tầm chiêu 1 của Miss Fortune.');
  assert.equal(fix('Jarvan IV hay gank từ cấp 3. Khi Malphite tung chiêu cuối, dùng chiêu 3 tăng tốc đánh cho Ezreal.'), 'Jarvan IV thường gank từ cấp 3. Khi Malphite dùng chiêu cuối, dùng chiêu 3 tăng tốc độ đánh cho Ezreal.');
  assert.equal(fix('Tránh đường thẳng tới cờ, giữ Tốc Biến khỏi chiêu cuối giam. Cắm mắt bụi sông.'), 'Tránh đường thẳng tới cờ. Cắm mắt bụi sông.');
  assert.equal(fix('Giữ [[Tốc Biến]] để né. Đứng sau Malphite.'), 'Đứng sau Malphite.');
  assert.equal(fix('Dùng Kiệt Sức lên Jarvan IV.'), 'Dùng Kiệt Sức lên Jarvan IV.');
  assert.equal(fix('Khi địch dùng Tốc Biến, lùi lại.'), 'Khi địch dùng Tốc Biến, lùi lại.', 'phép của địch thì vẫn nhắc được');
  assert.equal(proof(data, ['Flash', 'Heal'])('Giữ Tốc Biến để né.'), 'Giữ Tốc Biến để né.');
  assert.deepEqual(parse('## doi-thu\nMiss Fortune | Tránh chiêu 1 của cô ấy.', {fix})['doi-thu'], [['Miss Fortune', 'Tránh chiêu 1 của Miss Fortune.']]);
});

test('Claude được báo trước: tướng bám vào đồng đội, phép đang mang, hỗ trợ không ăn lính, mỗi ý nói một lần', () => {
  const t = analysisPrompt(data, yuumi);
  assert.match(t, /Yuumi bám vào đồng đội/);
  assert.doesNotMatch(factsText(data, rammus), /bám vào đồng đội/);
  assert.match(t, /Chỉ nhắc phép bổ trợ/);
  assert.match(t, /Tướng hỗ trợ không ăn lính/);
  assert.match(t, /Mỗi ý chỉ viết một lần/);
  assert.doesNotMatch(factsText(data, yuumi), /: tiếp cận Miss Fortune từ cánh/);
});

test('dữ kiện cho Claude: chiêu cuối của Kalista chỉ được kể với người đi cùng đường', () => {
  const at = allies => factsText(data, draft({lane: 'jungle', me: 'Ambessa', allies, enemies: {mid: 'Ahri'}}));
  assert.match(at({dragon: 'Kalista', support: 'Alistar'}), /Kalista dùng (?:R|chiêu cuối) đưa Alistar/);
  assert.doesNotMatch(at({baron: 'Kalista', support: 'Alistar'}), /Kalista dùng (?:R|chiêu cuối) đưa/);
  assert.doesNotMatch(at({dragon: 'Kalista', support: 'Alistar'}), /Kalista dùng (?:R|chiêu cuối) đưa (?:Ambessa|bạn)/);
});

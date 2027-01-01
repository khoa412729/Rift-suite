import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, randomDraft, stateOf, LANES} from './load.mjs';
import {readPatch, readRates, readPaste, applyUpdates, restoreUpdates, noUpdates, patchEffect} from '../src/patch.js';
import {scorePick, chores, suggestBans, assignLanes} from '../src/pick.js';
import {makeBuild} from '../src/build.js';
import {runMatch, enemyCard} from '../src/match.js';
import {runLive} from '../src/live.js';
import {DONE} from '../src/tell.js';

// Đoạn mẫu tự viết theo đúng bố cục trang của Riot, không chép nguyên văn.
const EN = `WILD RIFT PATCH NOTES 7.9X
Some changes.
Game Updates
2027-02-03T10:00:00.000Z
CHAMPIONS
FIZZ
Too strong in the jungle, so we are toning him down.
Seastone Trident
Damage to Monsters: 100% → 85%
KAYLE
We want her to scale better.
Divine Ascent
Attack Range from level 5 onward: 525 → 550
EZREAL
Moving power around.
Mystic Shot
Damage: 25/55/85/115 + 135% Attack Damage → 25/55/85/115 + 100% Attack Damage
Essence Flux
Cooldown: 10s → 7s
DR. MUNDO
Base Stats
Health: 700 → 660
ZAAHEN, THE UNSUNDERED
A new face in Baron lane.
Items
Stormsurge
Base Stats
Price: 2800 → 2900
Knight's Vow
Sacrifice
Damage Redirected: 12% → 10%
Eclipse
Base Stats
Attack Damage: 60 → 65
Some Component
Base Stats
Attack Damage: 60 → 10
AAA ARAM
Champion Balance Changes
Aatrox
Damage Taken: 75% → 85%
RELATED ARTICLES
2026-12-09T10:00:00.000Z
Wild Rift Patch Notes 7.8a`;

const VI = `TỐC CHIẾN - THÔNG TIN BẢN CẬP NHẬT 7.9Y
Cập nhật trò chơi
2027-02-10T10:00:00.000Z
TƯỚNG
TRYNDAMERE
Say Máu
Hồi chiêu: 12 giây → 10,5 giây
ĐỎ
Vladimir đang quá tốt nên chúng tôi giảm bớt.
Chỉ Số Cơ Bản
Giáp Cơ Bản: 37 → 34
Trang Bị
Gươm Suy Vong
Sát Thương Cận Chiến: 8% → 9%
Chiến Trường
Hệ Thống Tiền Thưởng
Tiền Thưởng: 25 → 30`;

const dirs = l => Object.fromEntries(l.map(x => [x.name, x.dir]));

test('đọc bản tiếng Anh: đúng phiên bản, ngày, tướng, đồ, mạnh lên hay yếu đi', () => {
  const p = readPatch(data, EN);
  assert.equal(p.v, '7.9x');
  assert.equal(p.date, '2027-02-03');
  assert.deepEqual(dirs(p.champions), {Fizz: -1, Kayle: 1, Ezreal: 0, 'Dr. Mundo': -1});
  assert.deepEqual(p.champions.find(c => c.name === 'Fizz').lanes, ['jungle']);
  assert.deepEqual(dirs(p.items), {Stormsurge: -1, "Knight's Vow": -1, Eclipse: 1});
  assert.deepEqual(p.unknown, ['Zaahen']);
});

test('đọc bản tiếng Việt: số có dấu phẩy, tên đồ tiếng Việt, tiêu đề bị dịch nhầm thì tìm tên trong câu giới thiệu', () => {
  const p = readPatch(data, VI);
  assert.equal(p.v, '7.9y');
  assert.deepEqual(dirs(p.champions), {Tryndamere: 1, Vladimir: -1});
  assert.deepEqual(dirs(p.items), {'Blade of the Ruined King': 1});
});

test('dán nhầm thứ khác thì nói rõ, không đổi gì', () => {
  assert.equal(readPatch(data, 'hôm nay ăn gì'), null);
  assert.equal(readPatch(data, 'a → b'), null);
  assert.equal(readPaste(data, 'linh tinh').kind, 'none');
  assert.equal(readPaste(data, '').kind, 'none');
  assert.equal(readPaste(data, EN).kind, 'patch');
});

test('bản cập nhật mới hơn bảng tỉ lệ thắng thì tính vào điểm chọn tướng, cũ hơn thì thôi', () => {
  const with_ = date => applyUpdates(data, {...noUpdates(), patches: [{v: '9.9', date, champions: [{name: 'Kayle', dir: 2}, {name: 'Fizz', dir: -2, lanes: ['jungle']}], items: []}]});
  const s = (d, n, lane) => scorePick(d, draft({lane}), n).score;
  const fresh = with_('2027-02-03'), old = with_('2026-01-01');
  assert.ok(s(fresh, 'Kayle', 'baron') > s(old, 'Kayle', 'baron') + 0.5);
  assert.ok(s(fresh, 'Fizz', 'jungle') < s(old, 'Fizz', 'jungle') - 0.5);
  assert.equal(s(fresh, 'Fizz', 'mid'), s(old, 'Fizz', 'mid'));
  assert.match(scorePick(fresh, draft({lane: 'baron'}), 'Kayle').reasons.find(r => r.kind === 'patch').text, /Được tăng sức mạnh ở bản 9\.9/);
  assert.equal(patchEffect(fresh, 'Garen', 'baron'), null);
});

test('áp dụng không đụng vào dữ liệu gốc; món bị bỏ khỏi game thì mọi bộ đồ tự có món thay, vẫn đúng luật', () => {
  const before = JSON.stringify(data);
  const d = applyUpdates(data, {...noUpdates(), gone: ['Eclipse', 'Infinity Edge']});
  for (const [n, ls] of Object.entries(d.builds)) for (const [l, b] of Object.entries(ls)) for (const x of [b, b.alt].filter(Boolean)) {
    assert.ok(!x.items.includes('Eclipse') && !x.items.includes('Infinity Edge'), `${n} ${l}`);
    assert.equal(new Set(x.items).size, 5, `${n} ${l}`);
    const g = x.items.map(i => d.items[i].group).filter(Boolean);
    assert.equal(new Set(g).size, g.length, `${n} ${l}`);
  }
  assert.ok(!d.items.Eclipse);
  assert.equal(JSON.stringify(data), before);
});

test('tướng mới: khai tên, đường và tướng giống nhất là dùng được ngay', () => {
  const d = applyUpdates(data, {...noUpdates(), champions: {Zaahen: {like: 'Aatrox', lanes: ['baron']}}});
  assert.deepEqual(Object.keys(d.builds.Zaahen), ['baron']);
  assert.equal(d.champions.Zaahen.dmg, 'ad');
  const {early, fight, threat, role} = d.champions.Zaahen;
  assert.doesNotMatch(early + fight + threat, /Aatrox/);
  assert.match(role, /mới/);
  assert.ok(Number.isFinite(scorePick(d, draft({lane: 'baron', enemies: {baron: 'Garen'}}), 'Zaahen').score));
});

test('tướng mới chưa có trong Core: đứng ở bất kỳ vị trí nào thì bước Sẵn sàng, thẻ tướng địch và Trong trận vẫn có lời khuyên', () => {
  const like = {baron: 'Aatrox', jungle: 'Vi', mid: 'Ahri', dragon: 'Jhin', support: 'Lulu'}, bad = new Map();
  let met = 0;
  for (const l of LANES) {
    const d = applyUpdates(data, {...noUpdates(), champions: {Zaahen: {like: like[l], lanes: [l]}}});
    for (let i = 0; i < 14; i++) {
      const r = randomDraft(i, {full: true}), there = [...Object.values(r.allies), ...Object.values(r.enemies)], mine = DONE.filter(n => data.builds[n][r.lane] && !there.includes(n)), me = i % 2 && mine.length ? mine[i % mine.length] : r.me;
      const seats = [{...r, me, enemies: {...r.enemies, [l]: 'Zaahen'}}, r.lane === l ? {...r, me: 'Zaahen'} : {...r, me, allies: {...r.allies, [l]: 'Zaahen'}}];
      for (const [side, x] of seats.entries()) try {
        const m = runMatch(d, stateOf(x));
        for (const n of Object.values(x.enemies)) enemyCard(d, m, n);
        for (const self of ['even', 'ahead', 'behind']) assert.ok(runLive(d, m, {team: 'even', self, foe: x.enemies[l], ally: null, away: [], bought: []}).advice.length);
        met++;
      } catch (e) { bad.set(`${side ? 'ta' : 'địch'} ${l}: ${e.message}`, `${x.me} ${x.lane}`); }
    }
  }
  assert.deepEqual([...bad], []); assert.equal(met, 140);
});

test('đồ mới và bộ đồ tự sửa', () => {
  const d = applyUpdates(data, {...noUpdates(), items: {'Kiếm Mới': {like: 'Eclipse'}}, builds: {'Aatrox|baron': {items: ['Kiếm Mới', 'Sundered Sky', 'Black Cleaver', "Sterak's Gage", "Death's Dance"], boots: 'Plated Steelcaps'}}});
  assert.equal(d.items['Kiếm Mới'].vn, 'Kiếm Mới');
  assert.equal(d.builds.Aatrox.baron.items[0], 'Kiếm Mới');
  assert.ok(d.builds.Aatrox.baron.own);
  assert.equal(d.builds.Aatrox.jungle.items[0], 'Eclipse');
});

test('dán số liệu của Tencent hoặc bảng CSV để thay tỉ lệ thắng', () => {
  const row = (hero_id, w, dtstatdate = '20270203') => ({hero_id, win_rate: w, appear_rate: '0.05', forbid_rate: '0.1', dtstatdate});
  const id = n => Object.keys(data.heroes).find(k => data.heroes[k] === n), full = {1: [], 2: [row(id('Wukong'), '0.512'), row('99999', '0.5')], 3: [], 4: [row(id('Leona'), '0.49')], 5: []};
  const r = readRates(data, JSON.stringify({data: {2: full}}));
  assert.equal(r.meta.date, '2027-02-03');
  assert.deepEqual(r.meta.lanes.baron, {Wukong: [51.2, 5, 10]});
  assert.deepEqual(r.meta.lanes.support, {Leona: [49, 5, 10]});
  assert.deepEqual(r.unknown, ['mã 99999']);
  assert.deepEqual(r.meta.few, data.meta.few, 'giữ số của tướng hiếm');
  const csv = readRates(data, 'đường,tướng,thắng,chọn,cấm\nBaron,garen,52.5,10,3\nhỗ trợ;leona;49,5;8;1\nmid,Ai Đó,50,1,1', '2027-02-04');
  assert.deepEqual(csv.meta.lanes.baron.Garen, [52.5, 10, 3]);
  assert.deepEqual(csv.meta.lanes.support.Leona, [49.5, 8, 1]);
  assert.deepEqual(csv.unknown, ['Ai Đó']);
  // Bảng chép tay thường chỉ có vài tướng: tướng nào không nhắc tới thì giữ số cũ.
  assert.deepEqual(csv.meta.lanes.baron.Darius, data.meta.lanes.baron.Darius);
  assert.equal(readRates(data, '{"data":{}}'), null);
  assert.equal(readRates(data, 'Garen mạnh lắm'), null);
});

test('mở lại phần cập nhật đã lưu: hỏng chỗ nào bỏ chỗ đó', () => {
  for (const bad of [null, '', '[]', '{', '{"v":9}']) assert.deepEqual(restoreUpdates(data, bad), noUpdates());
  const good = {...noUpdates(), patches: [{v: '7.9x', date: '2027-02-03', champions: [{name: 'Garen', dir: 1}, {name: 'Ma', dir: 1}, {name: 'Jax', dir: 'x'}], items: [{name: 'Eclipse', dir: -1}]}], gone: ['Eclipse', 'Không có'], champions: {Zaahen: {like: 'Aatrox', lanes: ['baron', 'top']}, X: {like: 'Ma', lanes: ['mid']}}, builds: {'Garen|baron': {items: ['Eclipse'], boots: 'x'}}};
  const u = restoreUpdates(data, JSON.stringify(good));
  assert.deepEqual(u.patches[0].champions, [{name: 'Garen', dir: 1}]);
  assert.deepEqual(u.gone, ['Eclipse']);
  assert.deepEqual(u.champions, {Zaahen: {like: 'Aatrox', lanes: ['baron']}});
  assert.deepEqual(u.builds, {});
});

test('bảng tỉ lệ thắng tự dán: tải lại app vẫn còn số của tướng hiếm, kể cả bảng lưu từ bản cũ chưa có phần này', () => {
  const {meta} = readRates(data, 'đường,tướng,thắng,chọn,cấm\nBaron,garen,52.5,10,3', '2027-02-04'), {few, ...before} = meta;
  for (const saved of [meta, before]) assert.deepEqual(applyUpdates(data, restoreUpdates(data, JSON.stringify({...noUpdates(), meta: saved}))).meta, meta);
  assert.deepEqual(few, data.meta.few);
});

test('ngày trên trang chép tay: tiếng Anh là tháng trước, tiếng Việt là ngày trước', () => {
  const swap = (text, day) => text.replace(/20\d\d-\d\d-\d\dT[\d:.]+Z/, day);
  assert.equal(readPatch(data, swap(EN, '2/3/2027')).date, '2027-02-03');
  assert.equal(readPatch(data, swap(EN, '12/23/2026')).date, '2026-12-23');
  assert.equal(readPatch(data, swap(VI, '10/2/2027')).date, '2027-02-10');
  assert.equal(readPatch(data, swap(EN, '23/12/2026')).date, '2026-12-23');
});

test('không thấy ngày: bản mới hơn bản app biết thì tính từ hôm nay, bản đã biết thì lấy ngày cũ, bản cũ thì không cộng', () => {
  const at = v => readPaste(data, EN.replace(/20\d\d-\d\d-\d\dT[\d:.]+Z/g, '').replace('7.9X', v), '2027-05-01').patch.date;
  assert.equal(at('9.1'), '2027-05-01');
  assert.equal(at('7.3H'), data.patches.find(p => p.v === '7.3h').date);
  assert.equal(at('7.1'), null);
  const old = applyUpdates(data, {...noUpdates(), patches: [{v: '7.1', date: null, champions: [{name: 'Vi', dir: 1}], items: []}]});
  assert.equal(patchEffect(old, 'Vi', 'jungle'), null);
});

test('các bản xếp theo số hiệu, mới nhất đứng đầu kể cả khi không có ngày', () => {
  const u = {...noUpdates(), patches: [{v: '7.10', date: null, champions: [], items: []}, {v: '8.0a', date: null, champions: [], items: []}, {v: '8.0', date: null, champions: [], items: []}]};
  assert.deepEqual(applyUpdates(data, u).patches.slice(0, 4).map(p => p.v), ['8.0a', '8.0', '7.10', '7.3i']);
});

test('tên chiêu viết hoa có chữ cái trong ngoặc không bị nhầm là tướng', () => {
  const p = readPatch(data, 'PATCH NOTES 9.1\nCHAMPIONS\nGAREN\nWe want him better early on in lane.\n(Q) DECISIVE STRIKE\nBase damage: 30/65/100 → 45/80/115\nVI\n(E) RELENTLESS FORCE\nBase damage: 40/60/80 → 25/45/65');
  assert.deepEqual(p.champions, [{name: 'Garen', dir: 1}, {name: 'Vi', dir: -1}]);
});

test('bản chỉ đổi chế độ phụ hoặc mới chép phần đầu: nói rõ là không thấy tướng hay đồ nào, không báo lỗi đọc', () => {
  assert.deepEqual(readPaste(data, 'WILD RIFT PATCH NOTES 9.2B\nNew augments.\nGAME MODE CHANGE\nAAA ARAM\nAatrox\nDamage Taken: 75% → 85%', '2027-05-01'), {kind: 'empty', v: '9.2b'});
  assert.deepEqual(readPaste(data, 'hôm nay trời đẹp', '2027-05-01'), {kind: 'none'});
});

test('tướng tự thêm chưa có trong Core: phần tính sẵn bỏ qua, các tướng khác vẫn tính', () => {
  const d = applyUpdates(data, {...noUpdates(), champions: {Zaahen: {like: 'Aatrox', lanes: ['baron']}}});
  assert.equal(chores(d).length, chores(data).length);
  for (const job of chores(d)) job();
});

test('dán bảng Tencent phải đúng ngày, đơn vị và đủ đường để Lab bốc được đội mẫu', () => {
  const row = {hero_id: Object.keys(data.heroes).find(k => data.heroes[k] === 'Garen'), win_rate: 0.5, appear_rate: 0.05, forbid_rate: 0, dtstatdate: '20261230'};
  const json = rows => JSON.stringify({data: {2: {2: rows}}});
  for (const rows of [{}, [null], ...[{dtstatdate: '20261232'}, {dtstatdate: null}, {win_rate: null}, {win_rate: ''}, {appear_rate: -0.1}, {forbid_rate: 2}, {win_rate: 55}].map(bad => [{...row, ...bad}])]) {
    assert.equal(readRates(data, json(rows)), null, JSON.stringify(rows));
  }
  assert.equal(readPaste(data, json([row])).kind, 'sparse', 'một tướng không thể thay bảng năm đường');
  const withOne = applyUpdates(data, {...noUpdates(), champions: {Mới: {like: 'Vi', lanes: ['jungle']}}});
  const r = readRates(withOne, json([row, {...row, hero_id: '99999'}]));
  assert.deepEqual(r.unknown, ['mã 99999'], 'không suy ra mã từ việc có đúng một tướng tự thêm');
  assert.equal(r.meta.lanes.baron.Mới, undefined);
  assert.equal(readRates(data, 'baron,Garen,52,5,3,2'), null, 'dấu phẩy thập phân lẫn dấu ngăn cột thì không đoán');
});

test('CSV thay ngày số liệu của đúng tướng và đường đã ghi, cả sau khi tải lại', () => {
  const u = {...noUpdates(), patches: [{v: '9.9', date: '2027-02-03', champions: [{name: 'Vi', dir: 1}, {name: 'Garen', dir: 1}], items: []}]};
  const first = applyUpdates(data, u), p = readRates(first, 'jungle,Vi,50,3,1', '2027-02-06');
  const next = applyUpdates(data, {...u, meta: p.meta}), q = readRates(next, 'mid,Ahri,51,5,1', '2027-02-07');
  const loaded = applyUpdates(data, restoreUpdates(data, JSON.stringify({...u, meta: q.meta})));
  for (const d of [next, loaded]) {
    assert.equal(patchEffect(d, 'Vi', 'jungle'), null);
    assert.deepEqual(patchEffect(d, 'Vi', 'baron'), patchEffect(first, 'Vi', 'baron'));
    assert.deepEqual(patchEffect(d, 'Garen', 'baron'), {dir: 1, v: '9.9'});
    assert.equal(d.meta.date, data.meta.date, 'không nâng ngày cả bảng');
  }
});

test('bảng tự nhập có lượt chọn 0%, cấm 100% hoặc tướng chỉ xuất hiện ở đường lạ vẫn xếp đủ người và tính điểm hữu hạn', () => {
  const {meta} = readRates(data, 'mid,Bard,52,12,1\njungle,Amumu,50,0,100\nbaron,Garen,55,0,1', '2027-02-06'), d = applyUpdates(data, {...noUpdates(), meta});
  const bans = suggestBans(d, draft({lane: 'baron', plan: 'Aatrox'}), 200);
  assert.equal(bans.find(x => x.name === 'Bard').lane, 'mid');
  assert.ok(bans.every(x => Number.isFinite(x.score)));
  assert.deepEqual(assignLanes(d, ['Garen'], {}, ['baron']), {baron: 'Garen'});
});

test('mượn bộ cho tướng tự thêm phải đúng vị trí, kể cả giày và món nhiệm vụ', () => {
  const lanes = Object.keys(data.meta.lanes);
  for (const like of Object.keys(data.builds)) {
    const d = applyUpdates(data, {...noUpdates(), champions: {Mới: {like, lanes}}});
    for (const lane of lanes) {
      const b = d.builds.Mới[lane], at = `${like} ${lane}`;
      assert.equal(b.spells.includes('Smite'), lane === 'jungle', at);
      assert.equal(new Set(b.spells).size, 2, at);
      assert.ok(d.items[b.boots].boots, at);
      assert.equal(new Set(b.items).size, 5, at);
      assert.equal(b.items.filter(n => d.items[n].group === 'quest').length, Number(lane === 'support'), at);
      if (lane === 'support') assert.equal(d.items[b.items[0]].group, 'quest', at);
    }
  }
});

test('tệp lưu có bộ tự chỉnh sai luật thì bỏ đúng bộ, kể cả trùng nhóm hoặc giày ở ô khác', () => {
  const {items, boots} = data.builds.Garen.baron, key = 'Garen|baron';
  const open = b => restoreUpdates(data, JSON.stringify({...noUpdates(), builds: {[key]: b}})).builds;
  const good = {items, boots};
  assert.deepEqual(open(good), {[key]: good});
  for (const bad of [{items, boots: 'Eclipse'}, {items: Array(5).fill('Eclipse'), boots}, ...['Boots of Mana', 'Long Sword', 'Black Mist Scythe', 'Mortal Reminder'].map(n => ({items: [n, ...items.slice(1)], boots}))]) {
    assert.deepEqual(open(bad), {}, JSON.stringify(bad));
  }
});

test('bỏ một món nhiệm vụ vẫn giữ món nhiệm vụ ở ô đầu, kể cả khi mượn bộ', () => {
  for (const removed of ['Black Mist Scythe', 'Bulwark of the Mountain']) {
    const d = applyUpdates(data, {...noUpdates(), gone: [removed]});
    for (const b of Object.values(d.builds)) if (b.support) assert.equal(d.items[b.support.items[0]].group, 'quest');
    assert.equal(d.items[makeBuild(d, draft({me: 'Garen', lane: 'support'})).items[0].name].group, 'quest');
  }
});

test('tệp loại hết giày hoặc cả hai món nhiệm vụ không được làm hỏng mọi bộ trang bị', () => {
  for (const gone of [Object.keys(data.items).filter(n => data.items[n].boots), ['Black Mist Scythe', 'Bulwark of the Mountain']]) {
    const issues = [], u = restoreUpdates(data, {...noUpdates(), gone}, issues);
    assert.deepEqual(u.gone, []);
    assert.ok(issues.length);
  }
});

test('ngày sai không được tính như thiếu ngày và không thể áp dụng', () => {
  for (const bad of ['2/29/2027', '31/13/2027', '2027-02-31T00:00:00Z', '2027-02-29']) {
    assert.equal(readPaste(data, EN.replace(/20\d\d-\d\d-\d\dT[\d:.]+Z/, bad), '2027-05-01').kind, 'badDate', bad);
  }
});

test('đơn vị thay đổi không tự xét mạnh yếu hoặc thay chỉ số trong Core', () => {
  const p = readPatch(data, 'Wild Rift Patch Notes 9.5\nCHAMPIONS\nFIZZ\nDamage: 30% Ability Power → 50% Attack Damage');
  assert.deepEqual(p.champions, [{name: 'Fizz', dir: 0}]);
});

test('bản lưu có dòng trùng chỉ dùng lần cuối và không cộng đôi tác động', () => {
  const one = {name: 'Garen', dir: 1}, opposite = {...one, dir: -1};
  const p = {v: '9.6a', date: '2027-02-03', champions: [opposite, one, one], items: []};
  const u = restoreUpdates(data, {...noUpdates(), patches: [{...p, v: '9.6A', champions: [opposite]}, p, {...p, v: '9.6a??'}]});
  assert.deepEqual(u.patches, [{...p, champions: [one]}]);
  assert.deepEqual(patchEffect(applyUpdates(data, u), 'Garen', 'baron'), {dir: 1, v: '9.6a'});
});

test('không dùng nhầm bài cập nhật ghi rõ bản PC, vẫn đọc tên đầy đủ của Tốc Chiến', () => {
  for (const title of ['League of Legends (PC) patch notes 9.1', 'League of Legends Patch 9.1 Notes', 'Liên Minh Huyền Thoại - Bản cập nhật 9.1', 'Liên Minh Huyền Thoại PC - Bản cập nhật 9.1']) {
    const text = EN.replace(/^.*\n/, title + '\n');
    assert.equal(readPatch(data, text), null);
    assert.equal(readPaste(data, text).kind, 'pc');
  }
  assert.equal(readPaste(data, EN.replace('WILD RIFT', 'LEAGUE OF LEGENDS: WILD RIFT')).kind, 'patch');
  assert.equal(readPaste(data, VI.replace('TỐC CHIẾN', 'LIÊN MINH HUYỀN THOẠI: TỐC CHIẾN')).kind, 'patch');
});

test('không tính hướng tăng giảm từ hai hệ đơn vị tầm, thời gian hay giá viết mơ hồ', () => {
  for (const change of ['Base Attack Range: 5.45 → 575', 'Movement Speed: 340 → 3.45', 'Stun Duration: 1.5s → 1200ms', 'Ability Power ratio: 30% → 40% Attack Damage']) {
    const p = readPatch(data, 'Wild Rift Patch Notes 9.5\nCHAMPIONS\nFIZZ\nBase Stats\n' + change);
    assert.deepEqual(p.champions, [{name: 'Fizz', dir: 0}], change);
  }
  const p = readPatch(data, 'Wild Rift Patch Notes 9.5\nITEMS\nStormsurge\nBase Stats\nPrice: 2800 → 2,900');
  assert.deepEqual(p.items, [{name: 'Stormsurge', dir: 0}]);
});

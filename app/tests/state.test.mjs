import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES} from './load.mjs';
import {LIVE, ORDER, UNKNOWN, VERSION, newState, reduce, history, readState, slotOf, sideOf, mineOf, nextSlot, banNames, canEnter, draftDone, isEmpty, isStale, backupPool, following, outlook, redSide} from '../src/state.js';

const run = (s, ...l) => l.reduce(reduce, s);
const setup = (change = {}) => run(newState(), {type: 'SETUP', change: {draftSide: 'first', pickOrder: 3, playerRole: 'support', ...change}}, {type: 'CONFIRM', stage: 'setup'}, {type: 'CONFIRM', stage: 'ban'});
const TEN = ['Garen', 'Malphite', 'Zed', 'Vi', 'Brand', 'Yasuo', 'Lucian', 'Ahri', 'Jinx', 'Leona'];
const full = s => TEN.reduce((x, name, i) => reduce(x, {type: 'PICK', id: ORDER[i], name}), s);

test('năm bước mở dần: thiết lập xong mới cấm, cấm xong mới chọn, có tướng của bạn mới xem được kế hoạch', () => {
  const s = newState();
  assert.deepEqual(['setup', 'ban', 'pick', 'ready', 'live'].map(x => canEnter(s, x)), [true, false, false, false, false]);
  assert.equal(reduce(s, {type: 'CONFIRM', stage: 'setup'}), s, 'thiếu thiết lập thì không sang bước sau');
  const at = setup();
  assert.equal(at.stage, 'pick');
  assert.ok(!canEnter(at, 'ready') && !canEnter(at, 'live'));
  const mine = reduce(at, {type: 'PICK', id: 'B3', name: 'Brand'});
  assert.ok(canEnter(mine, 'ready') && canEnter(mine, 'live'), 'có tướng của bạn là xem trước được');
  assert.equal(reduce(mine, {type: 'CONFIRM', stage: 'pick'}), mine, 'chưa đủ mười tướng thì chưa chốt được');
  const done = reduce(full(setup()), {type: 'CONFIRM', stage: 'pick'});
  assert.equal(done.stage, 'ready');
  assert.ok(done.confirmed.pick && draftDone(done));
  const back = reduce(done, {type: 'PICK', id: slotOf(done), name: null});
  assert.equal(back.stage, 'pick', 'mất tướng của bạn thì trở lại bước chọn');
  assert.ok(!back.confirmed.pick);
});

test('ghế của bạn luôn mang vị trí của bạn; đồng đội không trùng vị trí đó', () => {
  for (const draftSide of ['first', 'second']) for (const pickOrder of [1, 2, 3, 4, 5]) for (const playerRole of LANES) {
    const s = full(setup({draftSide, pickOrder, playerRole})), me = slotOf(s);
    assert.equal(s.draft[me].role, playerRole);
    const mate = ORDER.find(id => id !== me && sideOf(s, id) === 'ally'), foe = ORDER.find(id => sideOf(s, id) === 'enemy');
    assert.equal(reduce(s, {type: 'ROLE', id: mate, role: playerRole}).draft[mate].role, null);
    assert.equal(reduce(s, {type: 'ROLE', id: foe, role: playerRole}).draft[foe].role, playerRole);
    const other = LANES.find(l => l !== playerRole), moved = run(s, {type: 'ROLE', id: mate, role: other}, {type: 'SETUP', change: {playerRole: other}});
    assert.equal(moved.draft[mate].role, null, 'bạn đổi sang vị trí của đồng đội thì vị trí của đồng đội thành chưa rõ');
    assert.equal(moved.draft[me].role, other);
  }
  const s = setup(), next = reduce(reduce(s, {type: 'PICK', id: 'B3', name: 'Brand'}), {type: 'SETUP', change: {pickOrder: 1}});
  assert.equal(next.draft.B3.role, null);
  assert.equal(mineOf(next), null);
});

test('hai tướng cùng đội không cùng vị trí; chỉ định sau thắng chỉ định trước', () => {
  const s = run(setup(), {type: 'PICK', id: 'R1', name: 'Zed', role: 'mid'}, {type: 'PICK', id: 'R2', name: 'Yasuo', role: 'mid'});
  assert.deepEqual([s.draft.R1.role, s.draft.R2.role], [null, 'mid']);
});

test('một tướng không bao giờ ở hai chỗ, kể cả khi đang bị cấm', () => {
  const s = run(setup(), {type: 'BAN', side: 'enemy', i: 0, name: 'Yasuo'}, {type: 'PICK', id: 'B1', name: 'Yasuo'}, {type: 'PICK', id: 'B1', name: 'Garen'}, {type: 'PICK', id: 'R1', name: 'Garen'}, {type: 'BAN', side: 'ally', i: 0, name: 'Garen'});
  assert.equal(s.draft.B1.champion, 'Garen');
  assert.equal(s.draft.R1.champion, null);
  assert.deepEqual(banNames(s), ['Yasuo']);
});

test('bạn chỉ cấm được một tướng: cấm tướng khác thì thay tướng cũ, không động tới lượt của đồng đội', () => {
  let s = run(setup(), {type: 'BAN', side: 'ally', name: 'Zed'}, {type: 'BAN', side: 'ally', name: 'Leona', mine: true});
  assert.deepEqual([s.allyBans.slice(0, 3), s.myBan], [['Zed', 'Leona', null], 'Leona']);
  s = reduce(s, {type: 'BAN', side: 'ally', name: 'Nautilus', mine: true});
  assert.deepEqual([s.allyBans.slice(0, 3), s.myBan], [['Zed', 'Nautilus', null], 'Nautilus']);
  s = reduce(s, {type: 'BAN', side: 'ally', i: 1, name: null});
  assert.deepEqual([s.allyBans.slice(0, 2), s.myBan], [['Zed', null], null]);
  s = run(s, ...['Ahri', 'Lux', 'Vi', 'Jinx'].map(name => ({type: 'BAN', side: 'ally', name})));
  assert.equal(reduce(s, {type: 'BAN', side: 'ally', name: 'Leona', mine: true}), s, 'đội ta đủ năm lượt thì không nhận thêm');
  assert.equal(reduce(s, {type: 'BAN', side: 'ally', i: 0, name: 'Lux'}), s, 'một đội không cấm trùng');
  assert.deepEqual(banNames(run(s, {type: 'BAN', side: 'enemy', i: 0, name: UNKNOWN}, {type: 'BAN', side: 'enemy', i: 1, name: 'Zed'})).length, 5);
});

test('hoàn tác từng thay đổi; chuyển bước không tính là thay đổi', () => {
  let h = {now: newState(), past: []};
  const steps = [{type: 'SETUP', change: {draftSide: 'first'}}, {type: 'SETUP', change: {pickOrder: 1}}, {type: 'SETUP', change: {playerRole: 'mid'}}, {type: 'CONFIRM', stage: 'setup'}, {type: 'CONFIRM', stage: 'ban'}, {type: 'PICK', id: 'B1', name: 'Ahri'}, {type: 'NEW_MATCH'}];
  for (const a of steps) h = history(h, a);
  assert.equal(h.past.length, 5);
  assert.ok(isEmpty(h.now));
  h = history(h, {type: 'UNDO'});
  assert.equal(mineOf(h.now), 'Ahri');
  h = history(h, {type: 'UNDO'});
  assert.equal(mineOf(h.now), null);
  for (let i = 0; i < 9; i++) h = history(h, {type: 'UNDO'});
  assert.equal(h.now.draftSide, null);
  const same = history(h, {type: 'PICK', id: 'B1', name: null});
  for (let i = 0; i < 80; i++) h = history(h, {type: 'POOL_TOGGLE', name: 'Lux'});
  assert.ok(h.past.length <= 30 && same);
});

test('trận mới giữ vị trí và tướng thường dùng, bỏ tướng dự định và đội hình', () => {
  const s = run(full(setup()), {type: 'POOL_TOGGLE', name: 'Lulu'}, {type: 'SETUP', change: {intendedPrimary: 'Nami'}}), n = reduce(s, {type: 'NEW_MATCH'});
  assert.ok(isEmpty(n));
  assert.deepEqual([n.matchId, n.stage, n.playerRole, n.championPool.includes('Lulu'), n.draftSide], [2, 'setup', 'support', true, null]);
  assert.ok(!backupPool(reduce(s, {type: 'SETUP', change: {intendedPrimary: 'Lulu'}})).includes('Lulu'));
});

test('app không tự điền tướng thường dùng: lần đầu mở và sau khi đặt lại đều trống', () => {
  assert.deepEqual(newState().championPool, []);
  assert.deepEqual(run(newState(), {type: 'POOL_TOGGLE', name: 'Lulu'}, {type: 'RESET'}).championPool, []);
  assert.deepEqual(readState({v: 2, lane: 'support', allies: [], enemies: []}, data).state.championPool, []);
});

test('trận lưu bởi bản còn điền sẵn bảy tướng hỗ trợ: bỏ phần app tự điền, giữ phần người chơi đã chọn', () => {
  const filled = ['Brand', 'Braum', 'Blitzcrank', 'Alistar', 'Hwei', 'Janna', 'Karma'], open = (championPool, v = 3) => readState({...setup(), v, championPool}, data).state;
  assert.deepEqual(open(filled).championPool, []);
  assert.deepEqual(open([...filled, 'Lulu', 'Vi']).championPool, ['Lulu', 'Vi']);
  assert.deepEqual(open(['Brand', 'Hwei', 'Lulu']).championPool, ['Brand', 'Hwei', 'Lulu'], 'người chơi đã sửa danh sách thì không đụng vào');
  assert.deepEqual(open(filled, VERSION).championPool, filled, 'tự chọn đúng bảy tướng này ở bản mới thì giữ');
  assert.equal(open(filled).v, VERSION);
});

test('lưu rồi mở lại vẫn nguyên trận; phần hỏng thì bỏ và nói rõ', () => {
  const s = run(full(setup()), {type: 'BAN', side: 'ally', name: 'Nautilus', mine: true}, {type: 'BAN', side: 'enemy', i: 4, name: UNKNOWN}, {type: 'CONFIRM', stage: 'pick'}, {type: 'OVERRIDE', change: {scope: 'full', meta: 1.6}});
  const {state, issues} = readState(JSON.parse(JSON.stringify(s)), data);
  assert.deepEqual(state, s);
  assert.deepEqual(issues, []);
  const bad = readState({...s, intendedPrimary: 'Không Ai', championPool: ['Lux', 'Lux', 7], allyBans: ['Zed', 'Zed', 'x'], draft: {...s.draft, B1: {champion: 'Leona', role: 'bếp'}, R1: {champion: 'Zed'}}, stage: 'ready', overrides: 5}, data);
  assert.deepEqual(bad.state.championPool, ['Lux']);
  assert.deepEqual(bad.state.allyBans, ['Zed', null, null, null, null]);
  assert.equal(bad.state.draft.R1.champion, null);
  assert.ok(bad.issues.length >= 4);
  for (const x of [null, 3, [], {}, 'x']) assert.equal(readState(x, data).state, null);
});

test('dữ liệu bỏ một tướng tự thêm: tướng đó biến mất khỏi trận, tướng thường dùng và mọi bước hoàn tác', () => {
  const more = {...data, champions: {...data.champions, 'Tướng Thử': data.champions.Vi}}, acts = [{type: 'POOL_TOGGLE', name: 'Tướng Thử'}, {type: 'SETUP', change: {intendedPrimary: 'Tướng Thử'}}, {type: 'PICK', id: 'B1', name: 'Tướng Thử'}, {type: 'BAN', side: 'enemy', name: 'Zed'}, {type: 'SETUP', change: {intendedPrimary: 'Nami'}}, {type: 'PICK', id: 'B1', name: 'Garen'}];
  const h = acts.reduce(history, {now: setup(), past: []}), same = history(h, {type: 'DATA', data: more});
  assert.deepEqual(same, h, 'tướng còn đủ thì không đổi gì');
  let x = history(h, {type: 'DATA', data});
  assert.deepEqual(x.now, {...h.now, championPool: h.now.championPool.filter(n => n !== 'Tướng Thử')});
  assert.equal(x.past.length, h.past.length, 'vẫn hoàn tác được');
  for (let n = 0; n <= h.past.length; n++) { assert.ok(!JSON.stringify(x.now).includes('Tướng Thử'), `hoàn tác ${n} bước`); x = history(x, {type: 'UNDO'}); }
});

test('mở được trận lưu bởi bản trước: đủ tướng, vị trí, lượt cấm và tướng thường dùng', () => {
  const old = {v: 2, turns: true, first: false, lane: 'jungle', slot: 1, allies: ['Garen', 'Vi', null, null, null], enemies: ['Zed', null, null, null, null], fixed: {allies: {baron: 'Garen'}, enemies: {mid: 'Zed'}}, bans: ['Yasuo', 'Leona', 'Ahri'], foeBans: ['Leona'], myBan: 'Ahri', plan: null, at: 5};
  const {state: s} = readState(old, data, {pool: ['Vi', 'Lee Sin']});
  assert.deepEqual([slotOf(s), mineOf(s), s.draft.R1, s.draft.B1, s.stage], ['R2', 'Vi', {champion: 'Garen', role: 'baron'}, {champion: 'Zed', role: 'mid'}, 'pick']);
  assert.deepEqual([s.allyBans.slice(0, 3), s.enemyBans[0], s.myBan], [['Yasuo', 'Ahri', null], 'Leona', 'Ahri']);
  assert.deepEqual(s.championPool, ['Vi', 'Lee Sin']);
  assert.equal(nextSlot(s), 'B2');
});

test('trận để quá ba tiếng thì coi là trận cũ', () => {
  const now = 1e12;
  assert.ok(isStale({at: now - 4 * 36e5}, now));
  assert.ok(!isStale({at: now - 36e5}, now));
  assert.ok(!isStale(null, now) && !isStale({}, now));
});

const live = change => ({type: 'LIVE', change});
test('tình hình trong trận: ghi được, hoàn tác được, lưu rồi mở lại vẫn còn, trận mới thì xóa', () => {
  const s = run(full(setup()), {type: 'CONFIRM', stage: 'pick'}, {type: 'GOTO', stage: 'live'}), foe = ORDER.find(id => sideOf(s, id) === 'enemy'), mate = ORDER.find(id => id !== slotOf(s) && sideOf(s, id) === 'ally'), [F, A] = [s.draft[foe].champion, s.draft[mate].champion];
  assert.deepEqual([s.stage, s.live], ['live', LIVE]);
  const x = run(s, live({team: 'behind', self: 'ahead'}), live({foe: F, ally: A}), live({away: [F, A], bought: ["Rylai's Crystal Scepter", 'Boots of Mana']}));
  assert.deepEqual(x.live, {team: 'behind', self: 'ahead', foe: F, ally: A, away: [F, A], bought: ["Rylai's Crystal Scepter", 'Boots of Mana'], dragon: null});
  assert.equal(run(x, live({dragon: 'Ocean'})).live.dragon, 'Ocean'); assert.equal(run(x, live({dragon: 'Ocean'}), live({dragon: 'Chemtech'})).live.dragon, null, 'loại không có trong game thì bỏ');
  assert.deepEqual(x.draft, s.draft);
  assert.deepEqual(readState(JSON.parse(JSON.stringify(x)), data).state, x, 'tải lại trang giữa trận thì vẫn còn');
  assert.deepEqual(readState({...x, live: undefined}, data).state.live, LIVE, 'trận lưu từ trước khi có tab này');
  const h = [live({foe: F}), live({away: [F]})].reduce(history, {now: s, past: []});
  assert.deepEqual(history(h, {type: 'UNDO'}).now.live, {...LIVE, foe: F});
  assert.deepEqual(reduce(x, {type: 'NEW_MATCH'}).live, LIVE);
});

test('tình hình trong trận không bao giờ nhắc tới người hay món không có', () => {
  const s = full(setup()), me = mineOf(s), foe = ORDER.find(id => sideOf(s, id) === 'enemy'), mate = ORDER.find(id => id !== slotOf(s) && sideOf(s, id) === 'ally'), [F, A] = [s.draft[foe].champion, s.draft[mate].champion];
  for (const change of [{foe: A}, {foe: me}, {foe: 'Teemo'}, {ally: F}, {ally: me}, {away: [me, 'Teemo']}, {team: 'x'}, {self: 3}]) assert.deepEqual(reduce(s, live(change)).live, LIVE, JSON.stringify(change));
  const x = run(s, live({foe: F, ally: A, away: [F, A], bought: ['Boots of Mana']}));
  assert.deepEqual(reduce(x, {type: 'PICK', id: foe, name: 'Teemo'}).live, {...LIVE, ally: A, away: [A], bought: ['Boots of Mana']}, 'sửa tướng địch thì bỏ đúng phần của người đó');
  assert.deepEqual(reduce(x, {type: 'PICK', id: slotOf(s), name: 'Teemo'}).live.bought, [], 'đổi tướng của bạn thì đồ đã mua không còn đúng');
  const bad = readState({...x, live: {team: 'nhanh', self: null, foe: 'Không Ai', ally: 5, away: 'x', bought: ['Kiếm Giả', 'Boots of Mana', 'Boots of Mana', 7]}}, data).state;
  assert.deepEqual(bad.live, {...LIVE, bought: ['Boots of Mana']});
  const seven = Object.keys(data.items).filter(n => !data.items[n].start && !data.items[n].boots).slice(0, 7);
  assert.equal(reduce(s, live({bought: seven})).live.bought.length, 6);
  const now = {...data, items: Object.fromEntries(Object.entries(data.items).filter(([n]) => n !== 'Boots of Mana'))};
  assert.deepEqual(history({now: x, past: []}, {type: 'DATA', data: now}).now.live.bought, [], 'dữ liệu bỏ món đó thì món đó biến mất');
});

test('mọi thao tác đều trả trận mới, không sửa trận cũ', () => {
  const s = full(setup()), was = JSON.stringify(s);
  for (const a of [{type: 'PICK', id: 'B1', name: null}, {type: 'ROLE', id: 'R1', role: 'mid'}, {type: 'BAN', side: 'ally', name: 'Lux'}, {type: 'SETUP', change: {pickOrder: 5}}, {type: 'NEW_MATCH'}]) reduce(s, a);
  assert.equal(JSON.stringify(s), was);
});

test('lượt chọn: đếm đúng đã thấy bao nhiêu người và địch còn mấy lượt', () => {
  const at = (draftSide, pickOrder) => outlook(reduce(newState(), {type: 'SETUP', change: {draftSide, pickOrder}}));
  assert.deepEqual(at('first', 1), {id: 'B1', foes: 0, mates: 0, left: 5});
  assert.deepEqual(at('first', 3), {id: 'B3', foes: 2, mates: 2, left: 3});
  assert.deepEqual(at('second', 1), {id: 'R1', foes: 1, mates: 0, left: 4});
  assert.deepEqual(at('second', 5), {id: 'R5', foes: 5, mates: 4, left: 0});
  assert.equal(outlook(newState()), null);
});

test('ghi liền: các lượt cấm còn trống của cùng đội, hai lượt chọn liền nhau; không nhảy vào lượt của bạn', () => {
  let s = reduce(newState(), {type: 'SETUP', change: {draftSide: 'first', pickOrder: 3, playerRole: 'mid'}});
  s = reduce(s, {type: 'BAN', side: 'enemy', name: 'Zed', i: 1});
  assert.deepEqual(following(s, {kind: 'ban', side: 'enemy', i: 0}), {kind: 'ban', side: 'enemy', i: 2}, 'bỏ qua lượt đã ghi');
  assert.equal(following(s, {kind: 'ban', side: 'enemy', i: 4}), null, 'lượt cuối thì đóng');
  assert.equal(following(s, {kind: 'ban', side: 'enemy', i: 1}), null, 'sửa lượt đã ghi thì đóng');
  assert.equal(following(s, {kind: 'ban', side: 'ally', i: 0, mine: true}), null, 'bạn chỉ cấm một tướng');
  assert.deepEqual(following(s, {kind: 'slot', id: 'R1'}), {kind: 'slot', id: 'R2'});
  assert.equal(following(s, {kind: 'slot', id: 'R2'}), null);
  assert.equal(following(s, {kind: 'slot', id: 'B1'}), null);
  assert.equal(following(s, {kind: 'slot', id: 'B2'}), null, 'B3 là lượt của bạn, cần xem gợi ý trước');
  assert.equal(following(s, {kind: 'primary'}), null);
});

test('phía của Bùa Đỏ suy từ lượt chọn: chọn trước là phía Rồng, chọn sau là phía Baron; lựa chọn cũ trong trận đã lưu bị bỏ', () => {
  const at = draftSide => reduce(newState(), {type: 'SETUP', change: {draftSide}});
  assert.deepEqual([newState(), at('first'), at('second')].map(redSide), [null, 'dragon', 'baron']);
  const s = full(setup()), {state, issues} = readState(JSON.parse(JSON.stringify({...s, overrides: {...s.overrides, red: 'baron'}})), data);
  assert.deepEqual([redSide(state), 'red' in state.overrides, issues], ['dragon', false, []]);
});

test('sửa bên chọn khi đã ghi tướng: đội ta vẫn là đội ta, bạn giữ tướng và vị trí của mình', () => {
  const s = full(setup()), of = (x, side) => ORDER.filter(id => sideOf(x, id) === side).map(id => x.draft[id].champion).sort();
  const t = reduce(s, {type: 'SETUP', change: {draftSide: 'second'}});
  assert.deepEqual([of(t, 'ally'), of(t, 'enemy')], [of(s, 'ally'), of(s, 'enemy')]);
  assert.deepEqual([slotOf(t), mineOf(t), t.draft.R3.role], ['R3', mineOf(s), 'support']);
  assert.deepEqual(reduce(t, {type: 'SETUP', change: {draftSide: 'first'}}).draft, s.draft);
  const both = reduce(s, {type: 'SETUP', change: {draftSide: 'second', pickOrder: 1}});
  assert.deepEqual([slotOf(both), of(both, 'ally')], ['R1', of(s, 'ally')]);
});

test('không biến tệp chỉ có số phiên bản hoặc trường sai kiểu thành một trận mới', () => {
  for (const bad of [{v: 2}, {v: 4, draft: 3, championPool: 'x'}, {v: 4, allyBans: {}}, {v: 4, draft: []}]) assert.equal(readState(bad, data).state, null);
});

test('nhập tệp rồi hoàn tác giữ nguyên cả trận và dữ liệu của từng bên', () => {
  const before = {champions: {'Tướng Thử': {like: 'Vi', lanes: ['jungle']}}}, after = {champions: {}};
  const game = {...setup(), championPool: ['Tướng Thử']}, start = {now: game, past: [], updates: before};
  const played = history(start, {type: 'PICK', id: 'B3', name: 'Tướng Thử'});
  const opened = history(played, {type: 'LOAD', state: full(setup()), updates: after});
  assert.deepEqual(opened.updates, after);
  const edited = history(opened, {type: 'DATA', updates: {...after, gone: ['Eclipse']}, data});
  const undo = h => history(h, {type: 'UNDO'});
  assert.deepEqual(undo(edited), played);
  assert.deepEqual(undo(undo(edited)), start);
});

test('lọc trang bị đã mua khi mở tệp và khi sửa vị trí, không mất món còn hợp lệ', () => {
  const s = full(setup()), bought = ['Black Mist Scythe', 'Boots of Mana', 'Plated Steelcaps', 'Black Cleaver', 'Mortal Reminder', 'Eclipse'];
  const opened = readState({...s, live: {bought}}, data).state;
  assert.deepEqual(opened.live.bought, ['Black Mist Scythe', 'Boots of Mana', 'Black Cleaver', 'Eclipse']);
  const moved = reduce(opened, {type: 'SETUP', change: {playerRole: 'mid'}, items: data.items});
  assert.deepEqual(moved.live.bought, ['Boots of Mana', 'Black Cleaver', 'Eclipse']);
  const other = ['Abyssal Mask', 'Ardent Censer', 'Eclipse', 'Redemption', 'Manamune', 'Black Cleaver', 'Boots of Mana'];
  assert.deepEqual(readState({...moved, live: {bought: other}}, data).state.live.bought, [...other.slice(0, 5), 'Boots of Mana']);
});

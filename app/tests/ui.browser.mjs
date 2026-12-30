// Thử app đã dựng bằng trình duyệt thật: NODE_PATH=$(npm root -g) node --test app/tests/ui.browser.mjs
import test, {before, after, describe} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {data, randomMatch} from './load.mjs';
import {launch, openPage, PHONES, SIDEWAYS} from './browser.mjs';
import {ORDER, mineOf, reduce, slotOf} from '../src/state.js';
import {rankPicks, view} from '../src/advise.js';

const url = new URL('../dist/rift-strat-omega.html', import.meta.url).href;
let browser;
before(async () => { browser = await launch(); });
after(() => browser.close());

const open = (width = 390, height = 844, more = {}) => openPage(browser, url, {width, height, ...more});
/** Trận ngẫu nhiên lặp lại được, đang mở ở bước `stage`. */
const match = (seed, stage = 'ready', more = {}) => { const s = randomMatch(seed, more); return stage === 'ready' ? reduce(reduce(s, {type: 'CONFIRM', stage: 'pick'}), {type: 'GOTO', stage}) : reduce(s, {type: 'GOTO', stage}); };
/** Master Yi đi rừng, chọn thứ ba của đội chọn trước; đủ mười tướng. */
const YI = (stage = 'ready') => {
  const team = {B1: ['Garen', 'baron'], B2: ['Lulu', 'support'], B3: ['Master Yi', 'jungle'], B4: ['Orianna', 'mid'], B5: ['Jinx', 'dragon'], R1: ['Malphite', 'baron'], R2: ['Lee Sin', 'jungle'], R3: ['Ahri', 'mid'], R4: ['Ezreal', 'dragon'], R5: ['Leona', 'support']};
  let s = reduce(randomMatch(0, {upTo: 0}), {type: 'RESET'});
  for (const a of [{type: 'SETUP', change: {draftSide: 'first', pickOrder: 3, playerRole: 'jungle', intendedPrimary: 'Master Yi'}}, {type: 'CONFIRM', stage: 'setup'}, {type: 'BAN', side: 'ally', name: 'Zed', mine: true}, {type: 'CONFIRM', stage: 'ban'}, ...ORDER.map(id => ({type: 'PICK', id, name: team[id][0], role: team[id][1]})), {type: 'CONFIRM', stage: 'pick'}, {type: 'GOTO', stage}]) s = reduce(s, a);
  return s;
};
const PATCH = `Wild Rift Patch Notes 9.1\nCHAMPIONS\nGAREN\nWe want Garen to feel better early.\n(Q) DECISIVE STRIKE\nBase damage: 30/65/100 → 45/80/115\nVI\nVi is too strong.\n(E) RELENTLESS FORCE\nBase damage: 40/60/80 → 25/45/65\nITEMS\nTRINITY FORCE\nHealth: 300 → 400`;
const clipboard = () => { Object.defineProperty(navigator, 'clipboard', {value: {writeText: async t => { window.copied = t; }}}); };

// Mỗi bài mở một trang riêng nên chạy bốn bài cùng lúc được.
describe('app trong trình duyệt', {concurrency: 4}, () => {
test('không thứ gì trong nội dung đè lên thanh đầu trang hay thanh mục lục khi cuộn', async () => {
  const a = await open(393, 727, {state: YI()});
  for (const t of ['course', 'matchup', 'combat', 'draft']) {
    await a.page.click(`#tab-${t}`);
    const over = await a.page.evaluate(() => { const z = e => Number(getComputedStyle(e).zIndex) || 0, bars = Math.min(...['.top', '.jump'].map(q => z(document.querySelector(q)))); return [...document.querySelectorAll('main *')].filter(e => !e.closest('.jump') && z(e) >= bars).map(e => `${e.className}: ${e.textContent.slice(0, 30)}`); });
    assert.deepEqual(over, [], `thẻ ${t}`);
  }
  await a.done();
});
for (const [w, h] of [[360, 740], [390, 844], [820, 1100], [1280, 800]]) {
  test(`rộng ${w}: ba bước đầu và mọi bảng không phải kéo ngang, không bị cắt, nút đủ to để chạm`, async () => {
    const a = await open(w, h);
    await a.fits('thiết lập');
    await a.page.click('#primary-pick'); await a.fits('bảng tướng dự định'); await a.type('yi');
    await a.page.click('#pool-add'); await a.fits('bảng tướng thường dùng'); await a.page.click('.sheet-foot .btn');
    await a.setup({order: 2});
    await a.page.click('#menu-button'); await a.fits('menu'); await a.page.keyboard.press('Escape');
    await a.next(); await a.fits('cấm');
    await a.page.click('#ban-now'); await a.ban('enemy', 'blitz', 'yasuo'); await a.fits('đã cấm');
    await a.unfold();
    await a.fits('các bảng số liệu');
    await a.next(); await a.fits('chọn');
    await a.pick('B1', 'garen'); await a.pick('R1', 'jinx'); await a.fits('đang chọn');
    await a.page.click('#pick-now'); await a.fits('đã chọn tướng');
    for (const id of ['save', 'open', 'data']) { await a.menu(id); await a.fits(`bảng ${id}`); if (id === 'data') { await a.page.fill('#paste', PATCH); await a.page.click('.update button[aria-expanded]'); await a.fits('đọc bản cập nhật'); } await a.shut(); }
    await a.done();
  });
  test(`rộng ${w}: bước sẵn sàng, mọi thẻ và bảng đều vừa màn`, async () => {
    const a = await open(w, h, {state: YI()});
    for (const t of ['course', 'matchup', 'combat', 'draft']) { await a.page.click(`#tab-${t}`); await a.fits(`thẻ ${t}`); }
    await a.page.click('#adaptive-loadout [data-item]');
    await a.unfold();
    await a.fits('mở hết các phần');
    await a.page.click('#team-overview [data-look]'); await a.fits('xem một tướng'); await a.shut();
    await a.done();
  });
  test(`rộng ${w}: bước trong trận vừa màn khi chưa ghi gì và khi đã ghi đủ mọi thứ`, async () => {
    const a = await open(w, h, {state: YI('live')});
    await a.fits('chưa ghi gì');
    await a.page.click('#now-do button:has-text("Bất lợi")'); await a.page.click('#now-do button:has-text("Yếu")');
    await a.page.click('#now-do [data-mark=Ezreal]'); await a.page.click('#now-do [data-mark=Orianna]');
    for (const n of ['Malphite', 'Leona', 'Garen']) await a.page.click(`#now-fight [data-mark=${n}]`);
    await a.page.click('#now-buy [data-item]');
    await a.unfold(); await a.fits('đã ghi đủ');
    for (let i = 0; i < 5; i++) await a.page.click('#now-buy [data-item][aria-pressed=false]');
    await a.fits('đã đủ sáu món');
    await a.done();
  });
}

test('năm bước theo đúng trình tự; chưa đủ thông tin thì chưa sang được và nói rõ còn thiếu gì', async () => {
  const a = await open(), off = () => a.page.$$eval('.stages button:disabled', l => l.map(x => x.dataset.stage));
  assert.deepEqual(await off(), ['ban', 'pick', 'ready', 'live']);
  assert.match(await a.text('.bar'), /Còn thiếu bên chọn, lượt chọn, vị trí/);
  assert.equal(await a.page.isDisabled('#stage-confirm'), true);
  await a.setup({side: 'second', order: 5, role: 'support'});
  assert.match(await a.text('.rail-note'), /R5: bạn thấy trước 5 tướng địch và 4 đồng đội\. Đội địch đã chọn xong/);
  await a.next();
  assert.deepEqual(await off(), ['pick', 'ready', 'live']);
  await a.next();
  assert.deepEqual(await off(), ['ready', 'live']);
  assert.match(await a.text('#stage-confirm'), /Xem gợi ý chọn/);
  await a.next();
  await a.page.waitForFunction(() => { const r = document.querySelector('#pick-engine').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight / 2; });
  await a.page.click('#pick-now');
  assert.match(await a.text('#stage-confirm'), /Xem trước kế hoạch/);
  await a.next();
  assert.match(await a.text('#partial'), /Mới ghi 1\/10 tướng/);
  await a.stage('setup');
  assert.equal(await a.page.getAttribute('[data-role=support]', 'aria-pressed'), 'true', 'muốn sửa bước trước thì chạm vào tên bước');
  await a.done();
});

for (const [w, h] of PHONES) {
  test(`điện thoại ${w}×${h}: nút chính luôn trong tầm mắt; tướng nên cấm thấy ngay`, async () => {
    const a = await open(w, h), seen = async at => { for (const y of [0, 1e4]) { await a.page.evaluate(v => scrollTo(0, v), y); assert.ok(await a.hit('#stage-confirm'), `nút chính bị che: ${at}`); } await a.page.evaluate(() => scrollTo(0, 0)); };
    await seen('thiết lập');
    await a.setup(); await a.next(); await seen('cấm');
    assert.ok((await a.box('#recommended-ban')).bottom <= await a.floor(), 'tên tướng nên cấm phải thấy ngay');
    await a.next(); await seen('chọn');
    assert.ok((await a.box('[data-slot=B1]')).bottom <= await a.floor(), 'lượt đầu phải thấy ngay');
    await a.done();
  });
  test(`điện thoại ${w}×${h}: bàn phím mở thì ô tìm và kết quả vẫn nằm phía trên bàn phím`, async () => {
    const a = await open(w, h, {state: match(3, 'pick', {upTo: 0})}), free = h - 290;
    await a.page.click('[data-slot=B1] .slot-main');
    await a.page.click('#champion-search');
    await a.page.setViewportSize({width: w, height: free});
    await a.page.fill('#champion-search', 'yas');
    assert.ok((await a.box('#champion-search')).top >= 0, 'ô tìm không bị đẩy khỏi màn');
    assert.ok((await a.box('.pick-row')).bottom <= free, `kết quả đầu bị che: ${(await a.box('.pick-row')).bottom} > ${free}`);
    await a.page.click('.pick-row');
    assert.equal(Object.values(await a.slots())[0], 'Yasuo');
    await a.done();
  });
}

test('đội hình ngẫu nhiên: nhiệm vụ, cách đánh và lý do luôn nằm gọn trong màn đầu ở 393×727', async () => {
  const a = await open(393, 727, {state: match(1), keep: true}), out = [];
  for (let i = 0; i < 30; i++) {
    await a.page.evaluate(v => localStorage.setItem('rift-suite-tran', v), JSON.stringify({at: Date.now(), ...match(i)}));
    await a.page.reload();
    const x = await a.box('#strategic-verdict');
    if (x.top < 0 || x.bottom > await a.floor()) out.push(`#${i}: ${Math.round(x.bottom)}`);
  }
  assert.deepEqual(out, []);
  await a.done();
});

for (const [w, h] of SIDEWAYS) {
  test(`cầm ngang ${w}×${h}: bước nào cũng còn chỗ đọc, nút chính và menu chạm được`, async () => {
    const a = await open(w, h), room = async at => {
      const free = await a.floor() - (await a.box('.top')).bottom;
      assert.ok(free >= h * 0.5, `${at}: chỉ còn ${Math.round(free)}px để đọc`);
      await a.fits(at);
      await a.page.click('#menu-button');
      assert.ok((await a.box('.menu-list')).bottom <= h, `${at}: menu dài quá màn`);
      assert.ok(await a.hit('[data-menu=new]'), `${at}: menu bị che`);
      await a.page.keyboard.press('Escape');
    };
    await room('thiết lập'); await a.setup(); await a.next();
    await room('cấm'); await a.next(); await room('chọn');
    await a.page.click('[data-slot=B1] .slot-main');
    assert.ok((await a.box('.pick-row')).bottom <= h, 'thấy ít nhất một hàng tướng');
    await a.type('yi'); await a.next(); await room('sẵn sàng');
    await a.done();
  });
}

test('ở 320×568 mọi nút chọn Rồng đều đủ lớn để chạm', async () => {
  const a = await open(320, 568, {state: YI('live')});
  await a.page.waitForSelector('#next-dragon');
  await a.page.evaluate(() => document.fonts.ready);
  await a.fits('trong trận, màn hình hẹp');
  for (const [width, height] of [[359, 616], [360, 616], [361, 616], [519, 812], [520, 812], [559, 320], [560, 320], [568, 320], [639, 320], [640, 320], [719, 320], [720, 320], [320, 568]]) {
    await a.page.setViewportSize({width, height});
    await a.still();
    await a.fits(`trong trận, ${width}×${height}`);
  }
  await a.done();
});

test('ở 802×293 thẻ nhiệm vụ của Yi cùng lý do không bị thanh dưới che', async () => {
  const a = await open(802, 293, {state: YI()});
  assert.ok((await a.box('#strategic-verdict')).bottom <= await a.floor());
  await a.done();
});

test('menu mở ở bước nào, cỡ màn nào cũng không bị thanh nào che; chạm ra ngoài hoặc bấm Esc thì đóng', async () => {
  for (const [w, h] of [[360, 616], [390, 844], [1280, 800]]) {
    const a = await open(w, h, {state: YI()});
    for (const s of ['live', 'ready', 'pick', 'ban', 'setup']) {
      await a.stage(s);
      await a.page.click('#menu-button');
      for (const id of ['new', 'reset', 'save', 'open', 'data']) assert.ok(await a.hit(`[data-menu=${id}]`), `${w} ${s}: mục ${id} bị che`);
      if (s === 'pick') await a.page.keyboard.press('Escape'); else await a.page.mouse.click(8, h - 200);
      assert.equal(await a.has('.menu-list'), false);
    }
    await a.done();
  }
});

test('không thanh nào đè lên nội dung: cuộn hết trang thì khối cuối nằm trên thanh dưới, thông báo không che nút chính', async () => {
  for (const [w, h] of [[393, 727], [802, 293]]) {
    const a = await open(w, h, {state: YI()});
    for (const s of ['live', 'ready', 'pick', 'ban', 'setup']) {
      await a.stage(s);
      await a.page.evaluate(() => scrollTo(0, 1e6));
      await a.still();
      assert.ok((await a.box('main > :last-child')).bottom <= await a.floor(), `${w} ${s}: khối cuối bị che`);
    }
    await a.menu('new');
    assert.ok(await a.has('.toast'));
    assert.ok(await a.hit('#stage-confirm'), 'thông báo che nút chính');
    assert.ok(await a.hit('#toast-undo'));
    await a.done();
  }
});

test('cấm: chỉ nêu một tướng nên cấm kèm hai dự phòng; cấm rồi thì thôi gợi ý, đổi lại được', async () => {
  const a = await open(390, 844, {state: match(2, 'ban', {upTo: 0})}), first = await a.text('#recommended-ban');
  await a.ban('ally', 'garen');
  assert.equal(await a.page.locator('#ban-engine .alts li').count(), 2);
  await a.page.click('#ban-now');
  assert.equal(await a.text('#my-ban'), first);
  assert.equal(await a.has('#recommended-ban'), false);
  assert.match(await a.text('#ban-engine'), /Các lượt cấm còn lại là của đồng đội/);
  await a.page.click('#ban-engine button:has-text("Đổi lượt cấm")');
  assert.equal(await a.text('#recommended-ban'), first);
  await a.page.click('#ban-other');
  await a.type('teemo');
  assert.equal(await a.text('#my-ban'), 'Teemo', 'tự cấm tướng khác');
  assert.match(await a.text('[data-ban^=ally]:has-text("Của bạn")'), /Của bạn/);
  await a.done();
});

test('cấm: ghi liền các lượt của một đội trong một lần mở; tối đa năm mỗi đội, có lượt không rõ, không cấm trùng tướng đã chọn', async () => {
  const a = await open(390, 844, {state: match(2, 'ban', {upTo: 0})}), names = side => a.page.$$eval(`[data-ban^=${side}]`, l => l.map(x => x.getAttribute('aria-label').split(': ')[1]));
  await a.page.evaluate(() => 0);
  const had = (await names('enemy')).filter(n => n !== 'chưa ghi').length;
  await a.page.click(`[data-ban=enemy-${had}]`);
  await a.page.click('.pick-row.plain:has-text("Không rõ")');
  assert.ok(await a.has('dialog[open]'), 'còn lượt trống thì bảng vẫn mở');
  for (const n of ['yone', 'zed', 'lux', 'jinx', 'vi'].slice(0, 4 - had)) await a.type(n);
  assert.equal(await a.has('dialog[open]'), false, 'đủ năm lượt thì tự đóng');
  assert.equal((await names('enemy')).includes('chưa ghi'), false);
  assert.ok((await names('enemy')).includes('không rõ'));
  await a.next();
  await a.page.click('[data-slot=B1] .slot-main');
  await a.page.fill('#champion-search', 'yone');
  assert.equal(await a.page.isDisabled('[data-champion=Yone]'), true);
  assert.match(await a.text('[data-champion=Yone]'), /Đã bị cấm/);
  await a.done();
});

test('cả trận theo lượt: gợi ý đổi theo từng lượt, đủ mười tướng thì tới kế hoạch, thử lại từng bước bằng Hoàn tác', async () => {
  const a = await open();
  await a.setup({side: 'second', order: 3, role: 'jungle'});
  await a.next(); await a.next();
  assert.match(await a.text('#scope-note'), /Trước lượt R3: 0 tướng địch, 0 đồng đội/);
  await a.pick('B1', 'jinx');
  await a.page.click('[data-slot=R1] .slot-main');
  await a.type('orianna');
  assert.match(await a.text('dialog[open] h2'), /^R2/, 'hai lượt liền nhau ghi trong một lần mở');
  await a.type('leona');
  assert.equal(await a.has('dialog[open]'), false);
  await a.pick('B2', 'ahri'); await a.pick('B3', 'thresh');
  assert.match(await a.text('#scope-note'), /Trước lượt R3: 3 tướng địch, 2 đồng đội/);
  const best = await a.text('#recommended-pick');
  await a.page.click('#pick-now');
  assert.equal((await a.slots()).R3, best);
  await a.pick('R4', 'garen'); await a.pick('B4', 'darius'); await a.pick('B5', 'amumu'); await a.pick('R5', 'ezreal');
  assert.match(await a.text('#recorded-champions'), /10\/10/);
  await a.page.click('#undo');
  assert.equal((await a.slots()).R5, null);
  await a.pick('R5', 'ezreal');
  assert.match(await a.text('#stage-confirm'), /Xem kế hoạch trận/);
  await a.next();
  assert.ok((await a.text('#strategic-verdict')).includes(best));
  assert.equal(await a.has('#partial'), false);
  assert.equal(await a.page.locator('#team-overview [data-look]').count(), 10);
  await a.done();
});

test('một lượt đã ghi: đổi tướng, đổi vị trí, bỏ trống; hai người cùng đội không trùng vị trí', async () => {
  const a = await open(390, 844, {state: YI('pick')});
  await a.pick('R1', 'darius');
  assert.equal((await a.slots()).R1, 'Darius');
  await a.page.selectOption('#role-R1', 'mid');
  assert.deepEqual([await a.page.inputValue('#role-R1'), await a.page.inputValue('#role-R3')], ['mid', ''], 'vị trí vừa chỉ định thắng');
  await a.page.click('[data-slot=R1] .slot-main');
  await a.page.click('.pick-row.plain:has-text("Bỏ trống")');
  assert.equal((await a.slots()).R1, null);
  await a.page.click('[data-quick="Master Yi"]');
  assert.equal((await a.slots()).B3, null, 'chạm lại tướng đang chọn thì bỏ chọn');
  await a.page.click('[data-quick="Master Yi"]');
  assert.equal((await a.slots()).B3, 'Master Yi');
  await a.done();
});

test('bảng chọn tướng: tìm không dấu và gõ tắt, lọc theo vị trí, tướng không chọn được thì nói lý do, Esc để đóng', async () => {
  const a = await open(390, 844, {state: YI('pick')}), names = () => a.page.$$eval('[data-champion]', l => l.map(x => x.dataset.champion));
  await a.page.click('[data-slot=R5] .slot-main');
  assert.equal(new Set(await names()).size, Object.keys(data.champions).length, 'có đủ mọi tướng');
  for (const [q, n] of [['khazix', "Kha'Zix"], ['j4', 'Jarvan IV'], ['mf', 'Miss Fortune']]) { await a.page.fill('#champion-search', q); assert.equal((await names())[0], n); }
  await a.page.fill('#champion-search', '');
  await a.page.click('[data-filter=support]');
  assert.ok((await names()).includes('Thresh') && !(await names()).includes('Zed'));
  await a.page.click('[data-filter=all]');
  assert.match(await a.text('[data-champion=Jinx]'), /Đã được chọn ở B5/);
  await a.page.fill('#champion-search', 'zzz');
  assert.match(await a.text('.sheet-list'), /Không tìm thấy “zzz”/);
  await a.page.fill('#champion-search', '');
  await a.page.keyboard.press('Escape');
  await a.page.waitForSelector('dialog[open]', {state: 'detached'});
  assert.equal((await a.slots()).R5, 'Leona', 'đóng bảng thì không đổi gì');
  await a.done();
});

test('gợi ý chọn: theo lượt của bạn hoặc cả đội hình; tướng bị cấm không được gợi ý', async () => {
  const a = await open(1280, 800, {state: match(4, 'pick', {mine: false})});
  const turn = await a.text('#scope-note');
  await a.page.click('#pick-engine button:has-text("Cả đội hình")');
  assert.notEqual(await a.text('#scope-note'), turn);
  assert.match(await a.text('#scope-note'), /5 tướng địch, 4 đồng đội/);
  const best = await a.text('#recommended-pick');
  await a.stage('ban');
  await a.ban('enemy', best);
  await a.next();
  assert.notEqual(await a.text('#recommended-pick'), best);
  await a.done();
});

test('Master Yi: bốn thẻ kế hoạch theo đúng trận, chạm tướng địch thì đổi thẻ của tướng đó', async () => {
  const a = await open(390, 844, {state: YI()});
  const foe = (await a.text('#strategic-verdict h2')).match(/Ahri|Ezreal|Malphite|Lee Sin|Leona/)?.[0];
  assert.ok(foe, 'nhiệm vụ gọi tên mục tiêu');
  assert.equal(await a.page.locator('.phase:visible').count(), 1, 'điện thoại xem từng giai đoạn');
  await a.page.click('.phase-pick button:has-text("Cuối trận")');
  assert.equal(await a.page.getAttribute('.phase:visible', 'data-phase'), 'late');
  await a.page.click('#tab-matchup');
  await a.page.click('#tactical-command [data-foe=Leona]');
  assert.match(await a.text('#enemy-card'), /^Leona/);
  await a.page.click('#tab-combat');
  assert.match(await a.text('.targets li:first-child'), new RegExp(foe), 'mục tiêu đầu tiên là mục tiêu của nhiệm vụ');
  await a.page.click('#tab-draft');
  assert.match(await a.text('.comps'), /Đội ta.*Đội địch/);
  await a.done();
  const b = await open(1280, 900, {state: YI()});
  assert.equal(await b.page.locator('.phase:visible').count(), 3, 'máy tính thấy cả ba giai đoạn');
  await b.done();
});

test('trang bị: chạm một món thì biết vì sao', async () => {
  const a = await open(390, 844, {state: YI()}), was = await a.page.$$eval('#adaptive-loadout [data-item]', l => l.map(x => x.dataset.item));
  assert.equal(was.length, 6);
  await a.page.click('#adaptive-loadout [data-item]');
  assert.ok((await a.text('.item-info')).includes(data.items[was[0]].vn));
  await a.done();
});

test('trong trận: mỗi câu trả lời đổi lời khuyên ngay bên dưới, không đổi kế hoạch trước trận', async () => {
  const a = await open(393, 727, {state: YI()}), plan = await a.text('#adaptive-loadout .items'), lines = () => a.page.$$eval('#now-do .answers', l => l.map(x => x.innerText).join(' '));
  await a.page.click('#enter-match');
  await a.page.waitForSelector('.stages .on[data-stage=live]');
  assert.ok((await a.box('#now-do')).top < 140, 'mở bước này là thấy ngay khối đầu');
  const calm = await lines();
  await a.page.click('#now-do button:has-text("Bất lợi")'); assert.notEqual(await lines(), calm);
  await a.page.click('#now-do [data-mark=Ahri]'); assert.match(await lines(), /Ahri đang mạnh/);
  await a.page.click('#now-do [data-mark=Ezreal]'); assert.match(await lines(), /Ezreal đang mạnh/); assert.doesNotMatch(await lines(), /Ahri đang mạnh/, 'mỗi bên chỉ một người mạnh nhất');
  await a.page.click('#now-do [data-mark=Jinx]'); assert.match(await lines(), /Jinx đang mạnh/);
  await a.page.click('#undo'); assert.doesNotMatch(await lines(), /Jinx đang mạnh/, 'hoàn tác bỏ lượt chạm vừa rồi');
  await a.page.click('#now-do button:has-text("Bỏ chọn")'); assert.equal(await lines(), calm);
  await a.stage('ready');
  assert.equal(await a.text('#adaptive-loadout .items'), plan);
  await a.done();
});

test('trong trận: đánh dấu món đã mua thì có món kế tiếp; đủ sáu món thì nói đổi món nào; mua ngoài kế hoạch cũng ghi được', async () => {
  const a = await open(393, 727, {state: YI('live')}), all = () => a.page.$$eval('#now-buy .items [data-item]', l => l.map(x => x.dataset.item)), next = () => a.page.getAttribute('#next-buy', 'data-next'), plan = await all();
  assert.equal(await next(), plan[0]);
  await a.page.click(`#now-buy [data-item="${plan[0]}"]`); assert.equal(await next(), plan[1]);
  await a.page.click(`#now-buy [data-item="${plan[0]}"]`); assert.equal(await next(), plan[0], 'chạm lại thì bỏ đánh dấu');
  await a.unfold();
  const odd = Object.keys(data.items).find(n => !plan.includes(n) && !data.items[n].boots && !data.items[n].start && !data.items[n].group);
  await a.page.selectOption('#bought-other', odd);
  assert.equal((await all())[0], odd); assert.equal((await all()).length, 6);
  for (let i = 0; i < 5; i++) await a.page.click('#now-buy .items [data-item][aria-pressed=false]');
  assert.equal(await a.has('#next-buy'), false); assert.match(await a.text('#now-buy'), /Đã đủ trang bị/);
  assert.match(await a.text('#now-buy'), /Từ 10:00, nếu chưa nâng cấp/);
  await a.done();
});

test('đã mua giày hay món xuyên giáp thì không thể ghi thêm món cùng nhóm, ngoài hỗ trợ không có món nhiệm vụ', async () => {
  const a = await open(393, 727, {state: YI('live')}), p = a.page;
  await a.unfold();
  const options = () => p.locator('#bought-other option').evaluateAll(list => list.map(o => o.value).filter(Boolean));
  const choices = await options();
  assert.ok(choices.every(n => data.items[n].group !== 'quest'));
  await p.selectOption('#bought-other', choices.find(n => data.items[n].boots));
  assert.ok((await options()).every(n => !data.items[n].boots));
  await p.selectOption('#bought-other', (await options()).find(n => data.items[n].group === 'armorPen'));
  assert.ok((await options()).every(n => data.items[n].group !== 'armorPen'));
  await a.done();
});

test('đổi sang hỗ trợ rồi bán món nhiệm vụ: vẫn ghi được món thay thế khi đã có giày và bốn món thường', async () => {
  const held = ["Warmog's Armor", 'Thornmail', 'Heartsteel', 'Force of Nature', 'Plated Steelcaps'];
  let state = reduce(YI('live'), {type: 'PICK', id: 'B3', name: 'Braum'});
  state = reduce(state, {type: 'LIVE', change: {bought: held}});
  const a = await open(360, 616, {state}), p = a.page;
  const owned = () => p.locator('#now-buy [data-item][aria-pressed=true]').evaluateAll(l => l.map(x => x.dataset.item));
  await p.click('#now-do [data-mark=Ahri]'); await p.click('#now-do [data-mark=Ezreal]');
  assert.match(await a.text('#now-star'), /Ezreal đang mạnh/);
  assert.doesNotMatch(await a.text('#now-star'), /Ahri đang mạnh/);
  await a.stage('pick');
  await p.selectOption('#role-B3', 'support');
  await a.pick('R4', 'Tristana');
  await a.stage('live');
  assert.doesNotMatch(await a.text('#main'), /Ezreal/);
  assert.equal(await p.locator('#now-do [data-mark][aria-pressed=true]').count(), 0);
  assert.deepEqual(await owned(), held);
  const quest = await p.getAttribute('#now-buy [data-item][aria-pressed=false]', 'data-item');
  assert.equal(data.items[quest].group, 'quest');
  await p.click(`#now-buy [data-item="${quest}"]`);
  assert.deepEqual(await owned(), [...held, quest]);
  await p.click(`#now-buy [data-item="${quest}"]`);
  await a.unfold();
  assert.ok(await a.has('#bought-other'), 'bán món nhiệm vụ vẫn còn một ô để ghi món đã mua khác');
  assert.doesNotMatch(await a.text('#now-buy'), /Đã đủ trang bị/);
  assert.match(await a.text('#now-buy'), /5\/6 món.*tự nâng cấp/);
  await a.fits('còn ô sau khi bán món nhiệm vụ');
  assert.ok(!await a.has('#next-buy'), 'nhiệm vụ tự nâng cấp, không cần mua lại');
  await p.selectOption('#bought-other', 'Frozen Heart');
  assert.deepEqual(await owned(), [...held, 'Frozen Heart']);
  assert.match(await a.text('#now-buy'), /Đã đủ trang bị/);
  assert.ok(!await a.has('#bought-other'), 'đã đủ sáu ô');
  await p.reload(); await p.waitForSelector('#now-buy');
  assert.deepEqual(await owned(), [...held, 'Frozen Heart']);
  await a.done();
});

test('trong trận: ghi ai vắng mặt thì biết nên giao tranh, lấy mục tiêu hay lùi; tải lại trang vẫn còn, trận mới thì xóa', async () => {
  const a = await open(393, 727, {state: YI('live')}), off = n => a.page.click(`#now-fight [data-mark="${n}"]`);
  assert.equal(await a.has('#verdict'), false);
  assert.match(await a.text('#now-fight'), /Chờ Malphite/);
  await off('Malphite'); await off('Leona');
  assert.match(await a.text('#verdict'), /Địch chỉ còn ba tướng/);
  assert.doesNotMatch(await a.text('#now-fight .bullets'), /Malphite|Leona/);
  await a.page.reload(); await a.page.waitForSelector('#verdict');
  assert.match(await a.text('#verdict'), /Địch chỉ còn ba tướng/, 'trình duyệt điện thoại hay tải lại trang khi quay về từ trò chơi');
  await a.page.click('#now-fight button:has-text("Đã đủ người")'); assert.equal(await a.has('#verdict'), false);
  await off('Garen'); await off('Jinx'); assert.match(await a.text('#verdict'), /kém hai tướng/);
  await a.page.click('#new-match');
  await a.page.waitForSelector('.stages .on[data-stage=setup]');
  assert.equal(JSON.parse(await a.page.evaluate(() => localStorage.getItem('rift-suite-tran'))).live.away.length, 0);
  await a.done();
});

test('trong trận: chín người còn lại đều ghi được, thanh dưới đưa tới đúng khối', async () => {
  const a = await open(360, 616, {state: YI('live'), motion: true});
  assert.equal(await a.page.locator('#now-do [data-mark]').count(), 9); assert.equal(await a.page.locator('#now-fight [data-mark]').count(), 9);
  for (const id of ['now-fight', 'now-do', 'now-buy']) {
    await a.page.click(`[data-jump=${id}]`); await a.still();
    await a.page.waitForFunction(v => document.querySelector(`[data-jump=${v}]`).getAttribute('aria-current') === 'true', id);
  }
  await a.done();
  const b = await open(390, 844, {state: match(5, 'live', {upTo: 4})});
  assert.ok(await b.has('#partial')); assert.ok(await b.has('#next-buy'));
  await b.done();
});

test('thanh dưới của bước sẵn sàng đưa thẳng tới từng khối và cho biết đang ở đâu', async () => {
  const a = await open(393, 727, {state: YI(), motion: true});
  for (const id of ['win-loss', 'adaptive-loadout', 'final-reminder', 'tactical-command', 'strategic-verdict']) {
    await a.page.click(`[data-jump=${id}]`);
    await a.still();
    await a.page.waitForFunction(v => document.querySelector(`[data-jump=${v}]`).getAttribute('aria-current') === 'true', id);
    const x = await a.box(`#${id}`), top = (await a.box('.top')).bottom;
    assert.ok(x.top < await a.floor() && x.bottom > top, `${id} phải hiện ra`);
  }
  await a.done();
});

test('tải lại trang mà bộ nhớ trình duyệt báo trống: trận đang ghi và bản cập nhật vẫn còn, rồi được lưu lại', async () => {
  const a = await open(393, 727, {state: YI('live')}), kept = () => a.page.evaluate(() => JSON.parse(localStorage.getItem('rift-suite-tran'))?.live.away);
  await a.page.click('#now-fight [data-mark=Malphite]'); await a.page.click('#now-fight [data-mark=Leona]');
  await a.menu('data'); await a.page.fill('#paste', PATCH); await a.page.click('#paste-apply'); await a.shut();
  // Chromium đôi khi đưa bộ nhớ trống cho tệp HTML vừa tải lại, nhất là khi máy đang tải nặng.
  await a.page.evaluate(() => localStorage.clear()); await a.page.reload();
  await a.page.waitForSelector('.stages .on[data-stage=live]');
  assert.match(await a.text('#verdict'), /Địch chỉ còn ba tướng/); assert.deepEqual(await kept(), ['Malphite', 'Leona']);
  await a.menu('data'); assert.match(await a.text('dialog[open]'), /9\.1/); await a.shut();
  // Mở app ở một thẻ khác thì không thừa hưởng gì từ thẻ này.
  const other = await a.context.newPage(); await a.page.evaluate(() => localStorage.clear()); await other.goto(url); await other.waitForSelector('.stages .on[data-stage=setup]');
  await a.done();
});

test('nút Quay lại của máy đóng bảng trước, rồi về bước trước chứ không thoát; tải lại vẫn ở đúng bước', async () => {
  const a = await open(390, 844), on = () => a.page.getAttribute('.stages .on', 'data-stage');
  await a.setup(); await a.next(); await a.next();
  assert.equal(await on(), 'pick');
  await a.page.click('[data-slot=B1] .slot-main');
  await a.page.goBack();
  await a.page.waitForSelector('dialog[open]', {state: 'detached'});
  assert.equal(await on(), 'pick');
  await a.page.goBack();
  await a.page.waitForSelector('.stages .on[data-stage=ban]');
  await a.page.reload();
  assert.equal(await on(), 'ban');
  await a.done();
});

test('tướng thường dùng: thêm, bỏ, còn nguyên khi mở lại và khi sang trận mới', async () => {
  const a = await open(), chips = () => a.page.$$eval('#pool-chips .chip > span:nth-child(2)', l => l.map(x => x.textContent));
  assert.deepEqual(await chips(), [], 'app không tự điền tướng nào');
  await a.page.click('#pool-add');
  await a.page.click('[data-filter=all]');
  for (const n of ['Vi', 'Brand', 'Garen']) { await a.page.fill('#champion-search', n); await a.page.click(`[data-champion=${n}]`); }
  assert.ok((await a.box('[data-champion=Garen] .check')).height > 18, 'ô chọn phải nhìn thấy được');
  await a.page.click('.sheet-foot .btn');
  await a.page.click('#pool-chips [aria-label^="Bỏ Brand"]');
  const now = await chips();
  assert.deepEqual(now, ['Vi', 'Garen']);
  await a.setup({role: 'support', order: 4});
  await a.page.reload();
  assert.deepEqual(await chips(), now);
  await a.menu('new');
  assert.deepEqual(await chips(), now);
  assert.equal(await a.page.getAttribute('[data-role=support]', 'aria-pressed'), 'true', 'trận mới giữ vị trí');
  await a.menu('reset');
  assert.deepEqual(await chips(), [], 'đặt lại thì trống');
  await a.page.click('#toast-undo');
  assert.deepEqual(await chips(), now, 'hoàn tác được');
  await a.done();
});

test('dán bản cập nhật của Riot: đọc ra, sửa được, áp dụng vào gợi ý, còn nhớ khi mở lại, bỏ được', async () => {
  const s = reduce(match(0, 'setup', {upTo: 0}), {type: 'SETUP', change: {playerRole: 'baron', intendedPrimary: 'Garen'}});
  const a = await open(390, 844, {state: {...s, championPool: []}});
  await a.page.click('#patch');
  await a.page.fill('#paste', PATCH);
  assert.match(await a.text('.found'), /Bản 9\.1/);
  const dir = n => a.page.locator('.changes li', {hasText: n}).locator('select');
  assert.deepEqual([await dir('Garen').inputValue(), await dir('Vi').inputValue()], ['1', '-1']);
  await a.page.click('#paste-apply');
  assert.match(await a.text('.toast'), /Đã áp dụng bản 9\.1/);
  await a.shut();
  await a.page.reload();
  assert.equal(await a.text('#patch'), 'Bản 9.1');
  await a.stage('pick');
  await a.page.click('[data-quick=Garen]');
  await a.page.click('#pick-engine button:has-text("Cả đội hình")');
  assert.match(await a.text('#pick-engine'), /tăng sức mạnh ở bản 9\.1/i);
  await a.page.click('#patch');
  await a.page.click('#own-changes li:has-text("9.1") button');
  assert.doesNotMatch(await a.text('.update'), /9\.1/);
  await a.page.fill('#paste', 'hôm nay trời đẹp');
  assert.match(await a.text('.found'), /Không đọc được/);
  await a.done();
});

test('xem trước giá và công thức trang bị, không ghi đè bản cũ và hoàn tác đúng thứ tự', async () => {
  const a = await open(360, 616), p = a.page;
  const first = "Wild Rift Patch Notes 9.5\nITEMS\nStormsurge\nBuild Path: Hextech Alternator + Aether Wisp → Hextech Alternator + Blasting Wand\nSeeker's Armguard\nPrice: 1400 → 1450";
  const second = "Tốc Chiến - Bản cập nhật 9.5a\nTrang bị\nGiáp Tay Seeker\nGiá: 1450 → 1500";
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('rift-suite-cap-nhat'))?.patches);
  await a.menu('data');
  for (const bad of [first.replace('Wild Rift ', ''), first.replace('9.5', '7.2a'), first + '\nWild Rift Patch Notes 9.6', first.replace('Blasting Wand', 'Stormsurge')]) {
    await p.fill('#paste', bad);
    assert.ok(!await a.has('#paste-apply'), bad);
  }
  await p.fill('#paste', first);
  assert.match(await a.text('.found'), /Giáp Tay Seeker/);
  assert.match(await a.text('.found'), /công thức ghép.*Quyền Trượng Bão Tố/);
  await a.fits('thành phần và công thức vừa dán');
  await p.click('#paste-apply');
  assert.deepEqual((await saved())[0].recipes[0].now, ['Hextech Alternator', 'Blasting Wand']);
  await p.fill('#paste', first.replace('1450', '1500'));
  assert.ok(!await a.has('#paste-apply'));
  assert.match(await a.text('.found'), /đã lưu/);
  await p.fill('#paste', second);
  await p.click('#paste-apply');
  assert.equal((await saved())[1].parts[0].facts[0].now, 'gold1500');
  await p.click('#own-changes li:first-child button');
  assert.match(await a.text('.update'), /không khớp/);
  await p.click('#own-changes li:first-child button');
  assert.doesNotMatch(await a.text('.update'), /không khớp/);
  assert.deepEqual(await saved(), []);
  await a.done();
});

test('ngày sai không được báo thành công, xóa món giữa lúc dán phải đọc lại bản cập nhật', async () => {
  const a = await open(360, 616), p = a.page;
  await a.menu('data');
  await p.fill('#paste', '31/2/2027\n' + PATCH);
  assert.match(await a.text('.found'), /Ngày.*không hợp lệ/);
  assert.ok(!await a.has('#paste-apply'));
  await p.fill('#paste', PATCH);
  assert.equal(await p.locator('.found .changes select').count(), 3);
  await p.click('.update button:has-text("Tướng và trang bị mới")');
  await p.selectOption('#og-name', 'Trinity Force');
  await p.click('#old-item button');
  await p.waitForFunction(() => document.querySelectorAll('.found .changes select').length === 2);
  await p.click('#paste-apply');
  assert.match(await a.text('#own-changes'), /Bản 9\.1.*2 tướng, 0 trang bị/);
  await a.done();
});

test('khi bộ gõ còn ghép chữ, Enter chưa chốt tướng', async () => {
  const a = await open(390, 664), p = a.page;
  await p.tap('#primary-pick');
  await p.fill('#champion-search', 'Garen');
  await p.dispatchEvent('#champion-search', 'keydown', {key: 'Enter', isComposing: true});
  await a.still();
  assert.ok(await a.has('#champion-search'));
  await p.press('#champion-search', 'Enter');
  assert.match(await a.text('#primary-pick'), /Garen/);
  await a.done();
});

test('dán bản cập nhật có số liệu: cho biết lời khuyên nào đổi trước khi áp dụng, áp dụng xong thì gợi ý đổi đúng như đã báo', async () => {
  const s = {...reduce(match(0, 'setup', {upTo: 0}), {type: 'SETUP', change: {playerRole: 'baron', intendedPrimary: null}}), championPool: []}, rank = rankPicks(data, s, view(data, s)).all, nasus = rank.find(x => x.name === 'Nasus');
  // Ba tướng đứng ngay trên Nasus: được tăng mạnh thì Nasus phải vượt qua ít nhất một tướng.
  const pool = [...rank.filter(x => x.score > nasus.score).slice(-3).map(x => x.name), 'Nasus'];
  const a = await open(390, 844, {state: {...s, championPool: pool}}), [cd] = data.core.champions.Nasus.Q.match(/cd[\d.~]+/), [from, to] = cd.slice(2).split('~');
  await a.page.click('#patch');
  const text = `Wild Rift Patch Notes 9.2\nCHAMPIONS\nNASUS\nNasus gets a lot stronger.\nSiphoning Strike\nCooldown: ${from}/${to}s → ${from / 2}/${to / 2}s\nBase Stats\nBase Health: ${data.core.champions.Nasus.base.split('~')[0]} → 900\nFury Gained: 5 → 9`;
  await a.page.fill('#paste', text);
  await a.page.waitForSelector('#advice-shift dd');
  assert.match(await a.text('#advice-shift'), /Nasus lên thứ [123], trước đó thứ 4\./);
  assert.match(await a.text('.found'), /Đọc được số liệu của 2 trên 3 thay đổi/);
  await a.fits('lời khuyên thay đổi');
  await a.page.selectOption('.changes li:has-text("Nasus") select', '-1');
  await a.page.waitForFunction(() => !/Nasus lên/.test(document.querySelector('#advice-shift').textContent) && !/Đang so sánh/.test(document.querySelector('#advice-shift').textContent));
  await a.page.selectOption('.changes li:has-text("Nasus") select', '1');
  await a.page.click('#paste-apply');
  const kept = () => a.page.evaluate(() => Object.values(localStorage).find(v => v.includes('"9.2"')) ?? null);
  assert.ok(await kept(), 'ghi ngay trong lượt chạm');
  // Bộ nhớ có lúc trống ngay sau khi tải lại: app phải ghi trả số liệu đã dán, không thì đóng thẻ là mất.
  await a.page.evaluate(() => localStorage.clear()); await a.page.reload();
  const saved = JSON.parse(await kept());
  assert.deepEqual(saved.patches[0].champions[0].facts.map(f => f.key), ['Q', 'hp']);
  await a.done();
});

test('người đi rừng được báo bản đồ xuôi hay ngược, không phải tự chọn phía Bùa Đỏ', async () => {
  const yi = YI(), say = async state => { const a = await open(390, 844, {state}); await a.stage('ready'); const t = await a.text('#map-side'); assert.equal(await a.has('#map-side button'), false); await a.done(); return t; };
  assert.match(await say(yi), /Bản đồ xuôi\s*Bùa Đỏ của đội ta ở phía Rồng, Bùa Xanh ở phía Baron\./);
  const flip = id => (id[0] === 'B' ? 'R' : 'B') + id[1], second = {...yi, draftSide: 'second', draft: Object.fromEntries(ORDER.map(id => [flip(id), yi.draft[id]]))};
  assert.match(await say(second), /Bản đồ ngược\s*Bùa Đỏ của đội ta ở phía Baron, Bùa Xanh ở phía Rồng\./);
  const b = await open(390, 844, {state: {...yi, playerRole: 'dragon', pickOrder: 5}}); await b.stage('ready'); assert.equal(await b.has('#map-side'), false); await b.done();
});

test('nguồn dữ liệu chỉ nằm trong bảng cập nhật dữ liệu, không lặp lại ở từng màn', async () => {
  const a = await open(390, 844, {state: match(3)});
  for (const s of ['setup', 'ban', 'pick', 'ready', 'live']) { await a.stage(s); assert.doesNotMatch(await a.text('main'), /Nguồn dữ liệu|Tencent|Riot Games/, s); }
  await a.page.click('#patch');
  const box = await a.text('.update');
  assert.match(box, /Tencent, Cao Thủ trở lên, tính tới ngày/);
  assert.match(box, /không được Riot Games xác nhận hay tài trợ/);
  assert.equal(box.match(/Tencent, Cao Thủ/g).length, 1);
  await a.page.click('.update button:has-text("Thấp")');
  await a.shut(); await a.page.click('#patch');
  assert.equal(await a.page.locator('.update button:has-text("Thấp")').getAttribute('aria-pressed') ?? await a.page.locator('.update button:has-text("Thấp")').getAttribute('aria-checked'), 'true');
  await a.done();
});

test('dán bảng tỉ lệ thắng tự làm: thay số liệu đang dùng', async () => {
  const a = await open(390, 844, {state: {...match(0, 'ban', {upTo: 0}), playerRole: 'jungle'}});
  await a.menu('data');
  await a.page.fill('#paste', 'đường,tướng,thắng,chọn,cấm\nrừng,Amumu,60,12,5\nrừng,Vi,49,9,3');
  await a.page.click('#paste-apply');
  await a.shut();
  await a.page.click('#ban-engine button:has-text("Tướng phổ biến")');
  assert.match(await a.text('table.meta'), /Amumu 60%/);
  await a.done();
});

test('bảng thiếu đường không thể áp dụng, chỉnh một dòng ngoài đường quen vẫn cấm và tải lại được', async () => {
  const a = await open(360, 616, {state: match(619, 'ban', {upTo: 0})}), p = a.page;
  await a.menu('data');
  await p.fill('#paste', JSON.stringify({data: {2: {1: [{hero_id: 10001, win_rate: 0.5, appear_rate: 0.05, forbid_rate: 0, dtstatdate: '20261230'}]}}}));
  assert.match(await a.text('.found'), /chưa đủ tướng/);
  assert.ok(!await a.has('#paste-apply'));
  await p.fill('#paste', 'giữa,Bard,52,12,1');
  await p.click('#paste-apply');
  await a.shut();
  await p.reload(); await p.waitForSelector('#ban-engine');
  await a.menu('data');
  assert.match(await a.text('.update'), /Đã thay 1 dòng bằng số liệu tự nhập/);
  await a.done();
});

test('tướng mới, trang bị mới, trang bị bị bỏ, bộ tự chỉnh: dùng được ngay; tên lạ luôn là chữ; bỏ thì mọi thứ trở lại', async () => {
  const a = await open(390, 844, {state: match(0, 'pick', {upTo: 0})}), evil = '<img src=x onerror=alert(1)>', mine = slotOf(match(0, 'pick', {upTo: 0}));
  await a.menu('data');
  await a.page.click('.update button:has-text("Tướng và trang bị mới")');
  await a.page.fill('#nc-name', evil.slice(0, 30)); await a.page.selectOption('#nc-like', 'Vi'); await a.page.selectOption('#nc-lane', 'jungle'); await a.page.click('#new-champion button');
  await a.page.fill('#ni-name', 'Kiếm Thử'); await a.page.click('#new-item button');
  await a.page.selectOption('#og-name', 'Black Cleaver'); await a.page.click('#old-item button');
  assert.equal(await a.page.locator('#own-changes li').count(), 3);
  await a.shut();
  await a.pick(mine, '<img');
  assert.equal((await a.slots())[mine], evil.slice(0, 30));
  await a.next();
  assert.equal(await a.page.locator('#main img').count(), 0);
  assert.equal(await a.page.locator('#adaptive-loadout [data-item="Black Cleaver"]').count(), 0);
  await a.done();
  const b = await open(390, 844, {state: YI()});
  await b.menu('data');
  await b.page.click('.update button:has-text("Tướng và trang bị mới")');
  await b.page.fill('#ni-name', 'Kiếm Thử'); await b.page.click('#new-item button');
  await b.shut();
  await b.page.click('#adaptive-loadout button:has-text("Tự chỉnh bộ trang bị")');
  await b.page.selectOption('.own-build label:first-child select', 'Kiếm Thử');
  await b.page.click('#adaptive-loadout button:has-text("Lưu cho các trận sau")');
  assert.match(await b.text('#adaptive-loadout .items'), /Kiếm Thử/);
  assert.match(await b.text('#adaptive-loadout'), /Bộ tự chỉnh/);
  await b.menu('data');
  for (let n = await b.page.locator('#own-changes li').count(); n > 0; n--) await b.page.click('#own-changes li button');
  await b.shut();
  assert.doesNotMatch(await b.text('#adaptive-loadout'), /Kiếm Thử|Bộ tự chỉnh/);
  await b.done();
});

test('tướng và món tự thêm dùng làm mẫu lần nữa vẫn còn khi xóa mẫu trung gian và tải lại', async () => {
  const changes = {v: 1, champions: {'Mẫu Một': {like: 'Garen', lanes: ['baron']}}, items: {'Món Một': {like: 'Eclipse'}}};
  const a = await open(390, 664, {store: {'rift-suite-cap-nhat': JSON.stringify(changes)}}), p = a.page;
  await a.menu('data');
  await p.click('.update button:has-text("Tướng và trang bị mới")');
  await p.fill('#nc-name', 'Mẫu Hai'); await p.selectOption('#nc-like', 'Mẫu Một'); await p.click('#new-champion button');
  await p.fill('#ni-name', 'Món Hai'); await p.selectOption('#ni-like', 'Món Một'); await p.click('#new-item button');
  for (const n of ['Mẫu Một', 'Món Một']) await p.click(`#own-changes li:has-text("${n}") button`);
  await a.shut(); await p.reload(); await a.menu('data');
  const text = await a.text('#own-changes');
  assert.match(text, /Mẫu Hai: tính theo Garen/);
  assert.match(text, /Món Hai/);
  assert.doesNotMatch(text, /Mẫu Một|Món Một/);
  await a.done();
});

test('xóa một tướng tự thêm đang nằm trong tướng thường dùng: các bước vẫn mở được, hoàn tác cũng không gọi tướng đó về', async () => {
  const s = match(0, 'setup', {upTo: 0}), own = {'rift-suite-cap-nhat': JSON.stringify({v: 1, champions: {'Tướng Thử': {like: 'Vi', lanes: ['jungle']}}})};
  const a = await open(390, 844, {state: {...s, intendedPrimary: null, championPool: ['Vi', 'Lee Sin', 'Tướng Thử']}, store: own});
  assert.match(await a.text('#pool-chips'), /Tướng Thử/);
  await a.page.click('#pool-chips [aria-label^="Bỏ Lee Sin"]');
  await a.menu('data');
  await a.page.click('.update button:has-text("Tướng và trang bị mới")');
  await a.page.click('#own-changes li button');
  await a.shut();
  for (const id of ['ban', 'pick', 'setup']) { await a.stage(id); assert.ok(await a.has('#main .stage'), id); assert.doesNotMatch(await a.text('#main'), /Tướng Thử/); }
  await a.page.click('#undo');
  assert.match(await a.text('#pool-chips'), /Lee Sin/, 'vẫn hoàn tác được');
  assert.doesNotMatch(await a.text('#pool-chips'), /Tướng Thử/);
  await a.done();
});

test('chưa có tướng thường dùng: các bước vẫn gợi ý đủ, không hiện danh sách trống hay số 0/0', async () => {
  for (const primary of [null, 'Vi']) {
    const a = await open(393, 727), clean = async where => { assert.doesNotMatch(await a.text('main'), /0\/0|thường dùng/i, where); await a.fits(where); };
    assert.match(await a.text('#player-setup'), /Không bắt buộc\. Khi có danh sách này, gợi ý chọn sẽ ưu tiên những tướng bạn chơi được\./);
    if (primary) { await a.page.click('#primary-pick'); await a.type('vi'); }
    await a.setup({role: 'jungle', order: 2}); await a.next();
    await clean('cấm');
    assert.equal(await a.has('#pool-overview'), false);
    await a.page.click('#ban-now'); await a.ban('enemy', 'blitz', 'yasuo'); await clean('đã cấm');
    await a.next(); await a.pick('B1', 'garen'); await clean('chọn');
    const best = await a.text('#recommended-pick'), others = await a.page.$$eval('#pick-others .option-text strong', l => l.map(x => x.textContent));
    assert.ok(others.length >= 4 && !others.some(n => n.startsWith(best)), `${best} / ${others}`);
    await a.done();
  }
});

test('lưu ra tệp rồi mở lại trên máy khác: đủ trận, tướng thường dùng, cập nhật; tệp lạ thì báo; mở được tệp của bản cũ', async () => {
  const a = await open(390, 844, {state: YI('pick')});
  await a.menu('data'); await a.page.fill('#paste', PATCH); await a.page.click('#paste-apply'); await a.shut();
  await a.menu('save');
  const [file] = await Promise.all([a.page.waitForEvent('download'), a.page.click('#save-file')]), buffer = fs.readFileSync(await file.path()), was = await (async () => { await a.shut(); return a.slots(); })();
  await a.done();
  const b = await open(), put = buf => b.page.setInputFiles('#import-file', {name: 'x.json', mimeType: 'application/json', buffer: buf});
  await b.menu('open');
  await put(Buffer.from('{"a":1}'));
  await b.page.waitForSelector('dialog[open] .bad');
  await put(buffer);
  await b.page.waitForSelector('.toast:has-text("Đã mở tệp")');
  assert.deepEqual(await b.slots(), was);
  assert.equal(await b.text('#patch'), 'Bản 9.1');
  await b.menu('open');
  await b.page.fill('#import-text', JSON.stringify({app: 'rift-suite', v: 1, match: {v: 2, first: true, lane: 'support', slot: 1, allies: ['Garen', 'Thresh', null, null, null], enemies: ['Jinx', null, null, null, null], bans: ['Zed'], foeBans: [], myBan: 'Zed', fixed: {allies: {}, enemies: {}}}, pool: {Vi: 2}, updates: null}));
  await b.page.click('#import-confirm');
  await b.page.waitForFunction(() => document.querySelector('[data-slot=B2] strong')?.textContent === 'Thresh');
  const s = await b.slots();
  assert.deepEqual([s.B1, s.B2, s.R1], ['Garen', 'Thresh', 'Jinx']);
  await b.done();
});

test('hoàn tác nhập tệp khôi phục cả tướng tự thêm, kể cả khi bộ nhớ máy trả về trống lúc tải lại', async () => {
  const updates = {v: 1, champions: {'Tướng Thử': {like: 'Garen', lanes: ['baron']}}};
  const a = await open(390, 664, {state: {...match(283, 'setup'), championPool: ['Tướng Thử']}, store: {'rift-suite-cap-nhat': JSON.stringify(updates)}}), p = a.page;
  assert.match(await a.text('#pool-chips'), /Tướng Thử/);
  await p.evaluate(() => localStorage.clear()); await p.reload();
  assert.match(await a.text('#pool-chips'), /Tướng Thử/);
  await a.menu('open');
  await p.fill('#import-text', '{"v":2}'); await p.click('#import-confirm');
  assert.ok(await a.has('dialog[open] .bad'));
  await p.fill('#import-text', JSON.stringify({app: 'rift-suite', v: 2, match: YI('pick'), updates: {v: 1}}));
  await p.click('#import-confirm'); await p.waitForSelector('#toast-undo');
  assert.equal((await a.slots()).B3, 'Master Yi');
  await p.click('#toast-undo');
  assert.match(await a.text('#pool-chips'), /Tướng Thử/);
  await p.reload();
  assert.match(await a.text('#pool-chips'), /Tướng Thử/);
  await a.done();
});

test('mở bằng bản cũ không được ghi đè dữ liệu định dạng mới hơn hoặc nhận nhầm tệp như vậy', async () => {
  const key = 'rift-suite-cap-nhat', raw = JSON.stringify({v: 99, items: {}}), a = await open(390, 664, {store: {[key]: raw}}), p = a.page;
  await a.setup({role: 'jungle'});
  assert.equal(await p.evaluate(k => localStorage.getItem(k), key), raw);
  assert.match(await a.text('main'), /phiên bản mới hơn/);
  await a.menu('open');
  for (const next of [{match: YI(), updates: {v: 99}}, {match: {...YI(), v: 99}, updates: {v: 1}}]) {
    await p.fill('#import-text', JSON.stringify({app: 'rift-suite', v: 2, ...next}));
    await p.click('#import-confirm');
    assert.ok(await a.has('dialog[open] .bad'));
  }
  await a.done();
});

test('hết chỗ lưu giữa trận thì phải báo và không lùi lượt khi tải lại cùng thẻ', async () => {
  const a = await open(390, 664), p = a.page;
  await a.setup({role: 'baron'});
  await p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Hết chỗ', 'QuotaExceededError'); }; });
  await p.click('[data-role=jungle]');
  assert.match(await a.text('main'), /không cho lưu/);
  await p.reload(); await p.waitForSelector('[data-role=jungle]');
  assert.equal(await p.getAttribute('[data-role=jungle]', 'aria-pressed'), 'true');
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('rift-suite-tran')).playerRole), 'jungle');
  await a.done();
});

test('sao chép lời nhắc và cả kế hoạch để gửi đồng đội', async () => {
  const a = await open(390, 844, {state: YI(), init: clipboard}), copied = () => a.page.evaluate(() => window.copied);
  await a.page.click('#copy-reminder');
  assert.equal((await copied()).replace(/\s+/g, ' ').trim(), await a.text('#reminder-text'));
  await a.page.click('#copy-plan');
  assert.match(await copied(), /^Master Yi, rừng/i);
  assert.ok((await copied()).split('\n').length >= 5);
  await a.done();
});

test('mở lại sau vài tiếng: tự vào trận mới, vẫn lấy lại được trận cũ', async () => {
  const a = await open(390, 844, {state: {...YI('pick'), at: Date.now() - 5 * 36e5}});
  assert.equal(await a.page.getAttribute('.stages .on', 'data-stage'), 'setup');
  await a.page.click('#undo');
  assert.equal((await a.slots()).B3, 'Master Yi');
  await a.done();
});

test('dữ liệu lưu bị hỏng, của bản cũ, hoặc trình duyệt cấm lưu: vẫn mở được', async () => {
  for (const saved of ['{', '{"v":0,"x":1}', '{"v":1,"lane":"mid","enemies":{"names":["Jinx"]}}', '{"v":2,"allies":["<img src=x>",null,7]}', '{"v":3,"draft":5,"championPool":"x","allyBans":{}}']) {
    const a = await open(390, 844, {store: {'rift-suite-tran': saved}});
    assert.equal(await a.page.getAttribute('.stages .on', 'data-stage'), 'setup', saved);
    await a.done();
  }
  const a = await open(390, 844, {init: () => { Object.defineProperty(window, 'localStorage', {get() { throw new Error('cấm'); }}); }});
  assert.match(await a.text('#main'), /Trình duyệt này không cho lưu/);
  await a.setup(); await a.next(); await a.next(); await a.pick('B1', 'lee sin');
  assert.equal((await a.slots()).B1, 'Lee Sin');
  await a.done();
});

test('mọi màn của trận ngẫu nhiên: toàn tiếng Việt, không lòi chữ của máy, không gọi chiêu bằng Q, W, E, R', async () => {
  const names = Object.keys(data.champions).sort((x, y) => y.length - x.length), ENGLISH = /(?<!\p{L})(the|and|your|setup|pick|ban|ready|draft|enemy|ally|loadout|build|runes?|items?|jungle|support|dragon|mid|carry|tank|poke|engage|peel|burst|damage|undefined|null|NaN)(?!\p{L})|\[object/iu, out = new Set();
  const a = await open(1280, 900, {state: match(1), keep: true}), scan = async at => {
    let text = await a.page.innerText('body');
    for (const n of names) text = text.replaceAll(n, '');
    for (const line of text.split('\n')) { const m = line.match(ENGLISH) ?? line.match(/(?<![\p{L}\p{N}'.&-])[QWER](?![\p{L}\p{N}'])/u); if (m) out.add(`${at}: ${line.slice(0, 120)}`); }
  };
  for (let i = 0; i < 14; i++) {
    await a.page.evaluate(v => localStorage.setItem('rift-suite-tran', v), JSON.stringify({at: Date.now(), ...match(i * 7 + 1)}));
    await a.page.reload();
    await a.unfold();
    for (const t of ['course', 'matchup', 'combat', 'draft']) { await a.page.click(`#tab-${t}`); await scan(`#${i} ${t}`); }
    await a.stage('live'); await a.unfold(); await scan(`#${i} live`);
    await a.page.evaluate(() => { const tap = q => document.querySelectorAll(q).forEach(x => x.click()); tap('#now-do .seg button:first-child'); tap('#now-do .foes button:first-child'); tap('#now-fight .foes button:nth-child(2)'); }); await a.unfold(); await scan(`#${i} live, đã ghi`);
    for (const s of ['pick', 'ban', 'setup']) { await a.stage(s); await a.unfold(); await scan(`#${i} ${s}`); }
  }
  assert.deepEqual([...out].slice(0, 12), []);
  await a.done();
});

test('file dựng ra tự chứa đủ mọi thứ, có giấy phép của thư viện, không gọi ra ngoài', () => {
  const page = fs.readFileSync(new URL(url), 'utf8');
  assert.doesNotMatch(page, /var\(--(faces|posters|icons)\)|--\w+:url\(data:/, 'ảnh lớn đặt trong biến CSS làm mỗi lần chạm chậm hẳn');
  assert.match(page, /default-src 'none'/);
  assert.match(page, /The MIT License[\s\S]+Copyright \(c\) 2015-present Jason Miller/);
  assert.doesNotMatch(page, /src="https?:|url\(https?:|fetch\(|XMLHttpRequest|WebSocket/);
});
assert.ok(mineOf(YI()) === 'Master Yi' && slotOf(YI()) === 'B3');
});

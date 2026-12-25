// Thử app đã dựng bằng trình duyệt thật: NODE_PATH=$(npm root -g) node --test app/tests/ui.browser.mjs
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const {chromium} = (() => { try { return require('playwright'); } catch { return require('playwright-core'); } })();
const url = new URL('../dist/rift-suite.html', import.meta.url).href;
let browser;
before(async () => { browser = await chromium.launch(process.env.BROWSER_CHANNEL ? {channel: process.env.BROWSER_CHANNEL} : {}); });
after(() => browser.close());

async function open(width = 390, height = 844, {saved = null, init = null} = {}) {
  const context = await browser.newContext({viewport: {width, height}, hasTouch: width < 700});
  if (saved !== null) await context.addInitScript(v => { if (!sessionStorage.seen) { sessionStorage.seen = 1; localStorage.setItem('rift-suite-tran', v); } }, saved);
  if (init) await context.addInitScript(init);
  const page = await context.newPage(), bad = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => bad.push(e.message));
  page.on('console', m => m.type() === 'error' && bad.push(m.text()));
  page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) bad.push(`gọi mạng ${r.url()}`); });
  await page.goto(url);
  const a = {
    page,
    add: async (...names) => { for (const n of names) { await page.fill('#q', n); await page.keyboard.press('Enter'); } },
    begin: () => page.click('.into .next'),
    row: side => page.$$eval(`#${side} .tile`, l => l.map(x => x.dataset.name ?? null)),
    lanes: side => page.$$eval(`#${side} .tile.full`, l => Object.fromEntries(l.map(x => [x.dataset.name, x.dataset.at]))),
    cards: () => page.$$eval('.card h3', l => l.map(x => x.textContent)),
    go: p => page.click(`#tabs [data-page=${p}]`),
    text: sel => page.innerText(sel),
    done: async () => { assert.deepEqual(bad, []); await context.close(); },
  };
  return a;
}
const tile = (side, i) => `#${side} .tile:nth-child(${i})`;
const PATCH = `Wild Rift Patch Notes 9.1\nCHAMPIONS\nGAREN\nWe want Garen to feel better early.\n(Q) DECISIVE STRIKE\nBase damage: 30/65/100 → 45/80/115\nVI\nVi is too strong.\n(E) RELENTLESS FORCE\nBase damage: 40/60/80 → 25/45/65\nITEMS\nTRINITY FORCE\nHealth: 300 → 400`;

for (const [w, h] of [[360, 740], [390, 844], [820, 1100], [1280, 800]]) {
  test(`rộng ${w}: đi hết bốn trang, không phải kéo ngang, không bị cắt, nút đủ to để chạm`, async () => {
    const a = await open(w, h);
    const fits = async step => {
      const r = await a.page.evaluate(() => ({
        over: document.documentElement.scrollWidth - innerWidth,
        cut: [...document.querySelectorAll('main *:not(.wide):not(.wide *):not(.into *)')].filter(x => x.offsetParent && x.getBoundingClientRect().right > innerWidth + 1).map(x => x.className || x.tagName),
        small: [...document.querySelectorAll('button,summary,select,input:not([hidden])')].filter(x => x.offsetParent && (x.offsetHeight < 40 || x.offsetWidth < 40)).map(x => x.textContent || x.id),
        noname: [...document.querySelectorAll('button')].filter(x => x.offsetParent && !(x.getAttribute('aria-label') || x.textContent).trim()).length,
      }));
      assert.deepEqual({step, ...r, over: Math.max(0, r.over)}, {step, over: 0, cut: [], small: [], noname: 0});
    };
    await fits('trận mới');
    await a.add('zed', 'yasuo');
    await fits('cấm');
    await a.begin();
    await a.add('lee sin', 'jinx', 'nunu', 'aurelion');
    await fits('đang chọn');
    await a.page.click(tile('us', 1));
    await a.page.fill('#q', 'a');
    await fits('chạm ô và tìm');
    await a.page.click('.card summary');
    await fits('xem kỹ');
    for (const p of ['build', 'plan', 'data']) { await a.go(p); await fits(p); }
    await a.page.fill('#paste', PATCH);
    await a.page.click('summary:has-text("Tướng mới")');
    await fits('đọc patch notes');
    await a.done();
  });
}

test('cả trận theo lượt: cấm trước, mười lượt vào đúng ô, xong thì có lên đồ và kế hoạch', async () => {
  const a = await open();
  await a.add('zed', 'yasuo');
  assert.equal(await a.page.locator('[data-unban]').count(), 2);
  await a.begin();
  assert.match(await a.text('#turn'), /Lượt 1: tới bạn chọn/);
  await a.add('lee sin');
  assert.match(await a.text('#turn'), /Lượt 2: địch chọn/);
  await a.add('jinx', 'orianna', 'ezreal', 'leona', 'garen', 'thresh', 'ahri', 'darius', 'vi');
  assert.deepEqual(await a.row('us'), ['Lee Sin', 'Ezreal', 'Leona', 'Ahri', 'Darius']);
  assert.deepEqual(await a.row('them'), ['Jinx', 'Orianna', 'Garen', 'Thresh', 'Vi']);
  assert.deepEqual(await a.lanes('us'), {'Lee Sin': 'jungle', Ezreal: 'dragon', Leona: 'support', Ahri: 'mid', Darius: 'baron'});
  assert.match(await a.text('#turn'), /Đã đủ mười tướng/);
  await a.page.click('.done [data-page=build]');
  assert.equal(await a.page.locator('.items li').count(), 6);
  assert.match(await a.text('#build'), /Lee Sin[\s\S]*Khởi đầu với[\s\S]*Ngọc[\s\S]*Nâng chiêu/);
  await a.go('plan');
  assert.equal(await a.page.locator('.phases li').count(), 5);
  assert.equal(await a.page.locator('.threats li').count(), 5);
  assert.equal(await a.page.locator('.edges li').count(), 4);
  await a.done();
});

test('chọn sau, bạn chọn thứ ba: lượt của địch, đồng đội và bạn đều có gợi ý riêng; bấm thẻ là vào đúng lượt', async () => {
  const a = await open();
  await a.page.click('[data-set=lane][data-v=mid]');
  await a.page.click('[data-set=first][data-v=false]');
  await a.page.click('[data-set=slot][data-v="2"]');
  await a.begin();
  const verbs = [];
  for (let i = 1; i <= 10; i++) {
    verbs.push(await a.page.innerText('.card .go >> nth=0'));
    const [name] = await a.cards(), mine = /tới bạn/.test(await a.text('#turn'));
    if (mine) assert.match(await a.text('#advice .chips'), /Cho bạn/);
    await a.page.click('.card .go >> nth=0');
    assert.ok([...await a.row('us'), ...await a.row('them')].includes(name), `lượt ${i}: ${name}`);
  }
  assert.deepEqual(verbs, ['Địch lấy', 'Chọn', 'Chọn', 'Địch lấy', 'Địch lấy', 'Chọn', 'Chọn', 'Địch lấy', 'Địch lấy', 'Chọn']);
  for (const side of ['us', 'them']) assert.equal(new Set(Object.values(await a.lanes(side))).size, 5);
  assert.equal(await a.page.getAttribute(tile('us', 3), 'data-at'), 'mid');
  await a.done();
});

test('gõ tắt, gõ hoa, gõ có dấu; chạm vào kết quả cũng thêm được và bàn phím vẫn mở', async () => {
  const a = await open();
  await a.begin();
  await a.add('MF', 'yi', "K'Santé");
  assert.deepEqual([...await a.row('us'), ...await a.row('them')].filter(Boolean).sort(), ["K'Santé", 'Master Yi', 'Miss Fortune']);
  await a.page.fill('#q', 'kha');
  await a.page.tap('#found button');
  assert.ok((await a.row('us')).includes("Kha'Zix"));
  assert.equal(await a.page.inputValue('#q'), '');
  assert.ok(await a.page.evaluate(() => document.activeElement.id === 'q'), 'bàn phím phải còn mở');
  await a.page.fill('#q', 'zzzz');
  assert.match(await a.text('#found'), /Không có tướng/);
  await a.done();
});

test('nhập tự do: thấy ai gõ người đó, app tự xếp đường, đủ địch thì sang đội mình', async () => {
  const a = await open();
  await a.page.click('#setup summary:has-text("Tùy chọn khác")');
  await a.page.click('[data-set=turns][data-v=false]');
  await a.add('garen', 'jinx', 'jinx', 'ahri', 'leona', 'vi');
  assert.deepEqual(await a.row('them'), ['Garen', 'Vi', 'Ahri', 'Jinx', 'Leona']);
  await a.add('ashe');
  assert.ok((await a.row('us')).includes('Ashe'));
  await a.page.click('[data-aim=me]');
  await a.add('rammus');
  assert.equal((await a.row('us'))[1], 'Rammus');
  await a.done();
});

test('chạm một tướng đã chọn: đổi đường, đổi tướng khác, bỏ ra, lùi lại', async () => {
  const a = await open();
  await a.begin();
  await a.add('lee sin', 'ahri', 'jinx');
  await a.page.tap(tile('them', 1));
  await a.page.tap('[data-lane-of=support]');
  assert.equal((await a.lanes('them')).Ahri, 'support');
  await a.page.tap(tile('them', 1));
  await a.page.tap('[data-do=replace]');
  await a.add('lux');
  assert.deepEqual((await a.row('them')).slice(0, 2), ['Lux', 'Jinx']);
  await a.page.tap(tile('them', 2));
  await a.page.tap('[data-do=drop]');
  assert.deepEqual((await a.row('them')).slice(0, 2), ['Lux', null]);
  assert.match(await a.text('#turn'), /Lượt 3/);
  await a.page.tap('[data-do=undo]');
  assert.deepEqual((await a.row('them')).slice(0, 2), ['Lux', 'Jinx']);
  await a.page.tap(tile('them', 5));
  await a.add('vi');
  assert.equal((await a.row('them'))[4], 'Vi');
  await a.done();
});

test('kéo tướng sang ô khác bằng chuột', async () => {
  const a = await open(1280, 800);
  await a.begin();
  await a.add('lee sin', 'yasuo', 'jinx');
  const from = await a.page.locator(tile('them', 1)).boundingBox(), to = await a.page.locator(tile('them', 4)).boundingBox();
  await a.page.mouse.move(from.x + 40, from.y + 40);
  await a.page.mouse.down();
  await a.page.mouse.move(to.x + 40, to.y + 40, {steps: 6});
  await a.page.mouse.up();
  assert.deepEqual(await a.row('them'), [null, 'Jinx', null, 'Yasuo', null]);
  assert.equal(await a.page.locator('#chosen').isVisible(), false);
  assert.equal(await a.page.locator('.ghost').count(), 0);
  await a.done();
});

test('kéo ngang bằng ngón tay thì dời tướng, vuốt dọc thì cuộn trang', async () => {
  const a = await open(390, 600);
  await a.begin();
  await a.add('lee sin', 'yasuo', 'jinx');
  await a.page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
  const cdp = await a.page.context().newCDPSession(a.page);
  const swipe = async (from, to) => {
    const at = k => [{x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k}];
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: at(0)});
    for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: at(i / 10)});
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  };
  const mid = async i => { const b = await a.page.locator(tile('them', i)).boundingBox(); return {x: b.x + b.width / 2, y: b.y + 40}; };
  await swipe(await mid(1), await mid(4));
  assert.deepEqual(await a.row('them'), [null, 'Jinx', null, 'Yasuo', null]);
  const p = await mid(2);
  await swipe(p, {x: p.x, y: p.y - 90});
  await a.page.waitForFunction(() => scrollY > 20);
  assert.deepEqual(await a.row('them'), [null, 'Jinx', null, 'Yasuo', null]);
  assert.equal(await a.page.locator('.ghost').count(), 0);
  await a.done();
});

test('gợi ý đã bị cấm thì có tướng khác thay vào, bỏ cấm thì trở lại; xem thêm được', async () => {
  const a = await open();
  await a.begin();
  await a.add('lee sin', 'yasuo');
  const old = await a.cards();
  await a.page.tap('.card [data-ban]');
  const now = await a.cards();
  assert.ok(!now.includes(old[0]) && now.length === 3);
  await a.page.tap('[data-unban]');
  assert.deepEqual(await a.cards(), old);
  await a.page.tap('[data-do=more]');
  assert.equal((await a.cards()).length, 6);
  await a.done();
});

test('tướng định chơi: ưu tiên cấm kẻ khắc, xem trước được đồ và kế hoạch', async () => {
  const a = await open();
  await a.page.tap('[data-aim=plan]');
  await a.add('yi');
  assert.match(await a.text('#bans'), /Bạn định chơi[\s\S]*Master Yi/);
  assert.match(await a.text('#advice'), /Khắc Master Yi/);
  await a.go('build');
  assert.match(await a.text('#build'), /Master Yi[\s\S]*Tướng bạn định chơi/);
  await a.done();
});

test('tướng tủ: thêm, đổi mức, chỉ gợi ý tướng chơi được, đóng mở lại còn nhớ', async () => {
  const a = await open();
  await a.go('data');
  for (const n of ['Vi', 'Amumu']) await a.page.selectOption('#pool-add', n);
  await a.page.tap('[data-pool=Amumu]');
  assert.match(await a.text('.pool'), /Vi\s+Tướng tủ\s+Amumu\s+Biết chơi/);
  await a.page.tap('.page:not([hidden]) [data-set=only][data-v=true]');
  await a.page.reload();
  await a.begin();
  assert.deepEqual((await a.cards()).sort(), ['Amumu', 'Vi']);
  assert.match(await a.text('#advice'), /tướng tủ/);
  await a.go('data');
  await a.page.tap('[data-pool=Amumu]');
  assert.doesNotMatch(await a.text('.pool'), /Amumu/);
  await a.done();
});

test('dán patch notes: đọc ra, sửa được, áp dụng vào gợi ý, còn nhớ khi mở lại, bỏ được', async () => {
  const a = await open();
  await a.go('data');
  await a.page.fill('#paste', PATCH);
  assert.match(await a.text('#preview'), /Bản 9\.1/);
  const dir = n => a.page.locator('.changes li', {hasText: n}).locator('select');
  assert.equal(await dir('Garen').inputValue(), '1');
  assert.equal(await dir('Vi').inputValue(), '-1');
  await a.page.tap('[data-do=apply]');
  assert.match(await a.text('#toast'), /Đã tính bản 9\.1/);
  await a.page.reload();
  await a.page.tap('[data-set=lane][data-v=baron]');
  await a.begin();
  await a.go('data');
  await a.page.selectOption('#pool-add', 'Garen');
  await a.go('draft');
  const garen = a.page.locator('.card', {has: a.page.locator('h3', {hasText: 'Garen'})});
  await garen.locator('summary').tap();
  assert.match(await garen.innerText(), /Vừa mạnh lên ở bản 9\.1/);
  await a.go('data');
  await a.page.tap('[data-undo="patches|9.1"]');
  assert.doesNotMatch(await a.text('#data'), /9\.1/);
  await a.page.fill('#paste', 'hôm nay trời đẹp');
  assert.match(await a.text('#preview'), /không đọc được/);
  await a.done();
});

test('dán bảng tỉ lệ thắng tự làm: thay số liệu đang dùng', async () => {
  const a = await open();
  await a.go('data');
  await a.page.fill('#paste', 'đường,tướng,thắng,chọn,cấm\nrừng,Amumu,60,12,5\nrừng,Vi,49,9,3');
  await a.page.tap('[data-do=apply]');
  await a.go('draft');
  assert.match(await a.text('.cards'), /Amumu\s+Rừng, thắng 60%/);
  await a.done();
});

test('tướng mới, đồ mới, đồ bị bỏ, bộ đồ tự sửa: dùng được ngay, bỏ thì mọi thứ trở lại', async () => {
  const a = await open();
  await a.go('data');
  await a.page.tap('summary:has-text("Tướng mới")');
  await a.page.fill('#nc-name', 'Tân Binh <b>');
  await a.page.selectOption('#nc-like', 'Vi');
  await a.page.selectOption('#nc-lane', 'jungle');
  await a.page.tap('[data-do="new-champion"]');
  await a.page.fill('#ni-name', 'Kiếm Thử');
  await a.page.tap('[data-do="new-item"]');
  await a.page.selectOption('#og-name', 'Black Cleaver');
  await a.page.tap('[data-do=gone]');
  await a.go('draft');
  await a.begin();
  await a.add('tan binh');
  assert.equal((await a.row('us'))[0], 'Tân Binh <b>');
  await a.go('build');
  assert.doesNotMatch(await a.text('.items'), /Rìu Đen/);
  await a.page.tap('summary:has-text("Sửa bộ đồ")');
  await a.page.selectOption('[data-slot="0"]', 'Kiếm Thử');
  await a.page.tap('[data-do=save-build]');
  assert.match(await a.text('.items'), /Kiếm Thử/);
  assert.match(await a.text('#build'), /bộ bạn tự sửa/);
  await a.go('data');
  await a.page.tap('[data-undo^="champions|"]');
  assert.deepEqual((await a.go('draft'), await a.row('us')).filter(Boolean), []);
  await a.done();
});

test('lưu ra file rồi mở lại trên máy khác: đủ trận, tướng tủ, cập nhật; file lạ thì báo', async () => {
  const a = await open();
  await a.begin();
  await a.add('lee sin', 'jinx');
  await a.go('data');
  await a.page.selectOption('#pool-add', 'Vi');
  await a.page.fill('#paste', PATCH);
  await a.page.tap('[data-do=apply]');
  const [file] = await Promise.all([a.page.waitForEvent('download'), a.page.tap('[data-do=export]')]);
  const buffer = fs.readFileSync(await file.path());
  await a.done();
  const b = await open();
  await b.go('data');
  await b.page.setInputFiles('#import', {name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}')});
  await b.page.waitForSelector('#toast:has-text("không phải")');
  await b.page.setInputFiles('#import', {name: 'x.json', mimeType: 'application/json', buffer});
  await b.page.waitForSelector('.pool button');
  assert.match(await b.text('#data'), /Bản 9\.1: 2 tướng, 1 món/);
  await b.go('draft');
  assert.deepEqual([(await b.row('us'))[0], (await b.row('them'))[0]], ['Lee Sin', 'Jinx']);
  await b.done();
});

test('chép kế hoạch gửi đồng đội', async () => {
  const a = await open(390, 844, {init: () => { Object.defineProperty(navigator, 'clipboard', {value: {writeText: async t => { window.copied = t; }}}); }});
  await a.begin();
  await a.add('rammus', 'jinx');
  await a.go('plan');
  await a.page.tap('[data-do=copy]');
  assert.match(await a.page.evaluate(() => window.copied), /^Rammus, rừng\nCách thắng: /);
  await a.done();
});

test('mở app sau vài tiếng: tự vào trận mới, vẫn lùi lại được trận cũ', async () => {
  const a = await open();
  await a.begin();
  await a.add('lee sin', 'jinx');
  await a.page.evaluate(() => { const m = JSON.parse(localStorage.getItem('rift-suite-tran')); localStorage.setItem('rift-suite-tran', JSON.stringify({...m, at: Date.now() - 5 * 36e5})); });
  await a.page.reload();
  assert.deepEqual((await a.row('us')).filter(Boolean), []);
  await a.page.tap('[data-do=undo]');
  assert.equal((await a.row('them'))[0], 'Jinx');
  await a.done();
});

test('đóng mở lại còn nguyên trận và thiết lập; trận mới giữ thiết lập', async () => {
  const a = await open();
  await a.page.tap('[data-set=lane][data-v=support]');
  await a.page.tap('[data-set=slot][data-v="4"]');
  await a.begin();
  await a.add('jinx', 'zed');
  const was = [await a.row('us'), await a.row('them')];
  await a.page.reload();
  assert.deepEqual([await a.row('us'), await a.row('them')], was);
  await a.page.tap('[data-do=fresh]');
  assert.deepEqual((await a.row('us')).filter(Boolean), []);
  assert.match(await a.text('#setup-line'), /Hỗ trợ, chọn thứ 5/);
  await a.done();
});

test('dữ liệu lưu bị hỏng, của bản cũ, hoặc trình duyệt cấm lưu: vẫn mở được', async () => {
  for (const saved of ['{', '{"v":0,"x":1}', '{"v":1,"lane":"mid","enemies":{"names":["Jinx"]}}', '{"v":2,"allies":["<img src=x>",null,7]}']) {
    const a = await open(390, 844, {saved});
    assert.match(await a.text('#turn'), /Trận mới/);
    await a.done();
  }
  const a = await open(390, 844, {init: () => { Object.defineProperty(window, 'localStorage', {get() { throw new Error('cấm'); }}); }});
  await a.begin();
  await a.add('lee sin');
  assert.equal((await a.row('us'))[0], 'Lee Sin');
  await a.done();
});

test('file dựng ra tự chứa đủ mọi thứ, không gọi ra ngoài, nhẹ hơn 2,5 MB', () => {
  const page = fs.readFileSync(new URL(url), 'utf8');
  assert.ok(Buffer.byteLength(page) < 2_500_000);
  assert.match(page, /default-src 'none'/);
  assert.doesNotMatch(page, /src="https?:|url\(https?:|fetch\(|XMLHttpRequest|WebSocket/);
});

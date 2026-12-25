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

async function open(width = 390, height = 844, saved = null) {
  const context = await browser.newContext({viewport: {width, height}, hasTouch: width < 700});
  if (saved !== null) await context.addInitScript(v => { if (!sessionStorage.seen) { sessionStorage.seen = 1; localStorage.setItem('rift-suite-tran', v); } }, saved);
  const page = await context.newPage(), bad = [];
  page.on('pageerror', e => bad.push(e.message));
  page.on('console', m => m.type() === 'error' && bad.push(m.text()));
  page.on('request', r => { if (!/^(file|data):/.test(r.url())) bad.push(`gọi mạng ${r.url()}`); });
  await page.goto(url);
  return {
    page,
    add: async (...names) => { for (const n of names) { await page.fill('#q', n); await page.keyboard.press('Enter'); } },
    row: side => page.$$eval(`#${side} .slot`, l => l.map(x => x.dataset.name ?? null)),
    text: () => page.innerText('#sheet'),
    names: sel => page.$$eval(sel, l => l.map(x => x.textContent)),
    done: async () => { assert.deepEqual(bad, []); await context.close(); },
  };
}
const slot = (side, i) => `#${side} .slot:nth-child(${i})`;

for (const [w, h] of [[360, 740], [390, 844], [1180, 760]]) {
  test(`rộng ${w}: đi hết ba bước, không phải kéo ngang, nút đủ to để chạm`, async () => {
    const a = await open(w, h);
    const fits = async step => {
      const r = await a.page.evaluate(() => ({
        over: document.documentElement.scrollWidth - innerWidth,
        cut: [...document.querySelectorAll('.sheet *, .find *, .held *')].filter(x => x.offsetParent && x.getBoundingClientRect().right > innerWidth + 1).length,
        small: [...document.querySelectorAll('button')].filter(x => x.offsetParent && (x.offsetHeight < 34 || x.offsetWidth < 44)).map(x => x.textContent),
      }));
      assert.ok(r.over <= 0, `${step}: thừa ${r.over}px`);
      assert.equal(r.cut, 0, step);
      assert.deepEqual(r.small, [], step);
    };
    assert.match(await a.text(), /^Nên cấm/);
    assert.equal((await a.names('.sug strong')).length, 3);
    await fits('cấm');
    await a.add('yasuo', 'jinx', 'nunu', 'leona', 'aurelion');
    await a.page.fill('#q', 'a');
    await fits('chọn');
    assert.match(await a.text(), /^Nên chọn/);
    await a.page.click('.go');
    await fits('lên đồ');
    const plan = await a.text();
    assert.match(plan, /Lên đồ/);
    assert.match(plan, /Coi chừng/);
    assert.equal((await a.names('.items li')).length, 6);
    await a.done();
  });
}

test('gõ tắt, gõ hoa, gõ có dấu; chạm vào kết quả cũng thêm được', async () => {
  const a = await open();
  await a.add('MF', 'yi', "K'Santé");
  assert.deepEqual((await a.row('enemies')).filter(Boolean).sort(), ["K'Santé", 'Master Yi', 'Miss Fortune']);
  await a.page.fill('#q', 'kha');
  await a.page.tap('#found .slot');
  assert.ok((await a.row('enemies')).includes("Kha'Zix"));
  assert.equal(await a.page.inputValue('#q'), '');
  assert.ok(await a.page.evaluate(() => document.activeElement.id === 'q'), 'bàn phím phải còn mở');
  await a.page.fill('#q', 'zzzz');
  assert.match(await a.page.innerText('#found'), /Không có tướng/);
  await a.done();
});

test('nhập cùng một tướng hai lần không nhân đôi; đội địch đủ thì tự chuyển sang đội mình', async () => {
  const a = await open();
  await a.add('garen', 'jinx', 'jinx', 'ahri', 'leona', 'vi');
  assert.deepEqual(await a.row('enemies'), ['Garen', 'Vi', 'Ahri', 'Jinx', 'Leona']);
  assert.match(await a.page.innerText('#to'), /Đội mình/);
  await a.add('ashe');
  assert.ok((await a.row('allies')).includes('Ashe'));
  await a.done();
});

test('chạm đúng ô rồi gõ thì vào đúng ô; chạm tướng rồi chạm ô khác thì dời; bỏ ra được', async () => {
  const a = await open();
  await a.page.tap(slot('enemies', 1));
  await a.add('yasuo');
  assert.equal((await a.row('enemies'))[0], 'Yasuo');
  await a.page.tap(slot('enemies', 1));
  await a.page.tap(slot('enemies', 3));
  assert.deepEqual(await a.row('enemies'), [null, null, 'Yasuo', null, null]);
  await a.page.tap(slot('enemies', 3));
  await a.add('ahri');
  assert.deepEqual(await a.row('enemies'), [null, null, 'Ahri', null, null]);
  await a.page.tap(slot('enemies', 3));
  await a.page.tap('[data-do=drop]');
  assert.deepEqual(await a.row('enemies'), [null, null, null, null, null]);
  await a.page.tap(slot('allies', 2));
  await a.add('rammus');
  assert.match(await a.text(), /^Rammus/);
  await a.done();
});

test('kéo tướng sang ô khác bằng chuột', async () => {
  const a = await open(1180, 760);
  await a.add('yasuo', 'jinx');
  const from = await a.page.locator(slot('enemies', 3)).boundingBox(), to = await a.page.locator(slot('enemies', 4)).boundingBox();
  await a.page.mouse.move(from.x + 20, from.y + 20);
  await a.page.mouse.down();
  await a.page.mouse.move(to.x + 20, to.y + 20, {steps: 6});
  await a.page.mouse.up();
  assert.deepEqual(await a.row('enemies'), [null, null, 'Jinx', 'Yasuo', null]);
  assert.equal(await a.page.locator('#held').isVisible(), false);
  assert.equal(await a.page.locator('.ghost').count(), 0);
  await a.done();
});

test('kéo ngang bằng ngón tay thì dời tướng, vuốt dọc thì cuộn trang', async () => {
  const a = await open(390, 600);
  await a.add('yasuo', 'jinx');
  await a.page.evaluate(() => document.activeElement.blur());
  const cdp = await a.page.context().newCDPSession(a.page);
  const swipe = async (from, to) => {
    const at = k => [{x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k}];
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: at(0)});
    for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: at(i / 10)});
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  };
  const mid = async i => { const b = await a.page.locator(slot('enemies', i)).boundingBox(); return {x: b.x + b.width / 2, y: b.y + 30}; };
  await swipe(await mid(3), await mid(1));
  assert.deepEqual(await a.row('enemies'), ['Yasuo', null, null, 'Jinx', null]);
  const p = await mid(1);
  await swipe(p, {x: p.x, y: p.y - 80});
  await a.page.waitForFunction(() => scrollY > 20);
  assert.deepEqual(await a.row('enemies'), ['Yasuo', null, null, 'Jinx', null]);
  assert.equal(await a.page.locator('.ghost').count(), 0);
  await a.done();
});

test('đánh dấu bị cấm thì có tướng khác thay vào, bỏ cấm thì trở lại', async () => {
  const a = await open();
  await a.add('yasuo');
  const old = await a.names('.sug strong');
  await a.page.tap('.sug [data-ban]');
  const now = await a.names('.sug strong');
  assert.ok(!now.includes(old[0]));
  assert.equal(now.length, 3);
  assert.match(await a.page.innerText('#bans'), new RegExp(old[0]));
  await a.page.tap('[data-unban]');
  assert.deepEqual(await a.names('.sug strong'), old);
  await a.done();
});

test('chọn đầu tiên khi chưa ai lộ: vẫn xem được nên chọn ai', async () => {
  const a = await open();
  await a.page.tap('[data-do=pick]');
  assert.match(await a.text(), /^Nên chọn\s+Chưa thấy đối thủ/);
  assert.equal((await a.names('.sug strong')).length, 3);
  await a.done();
});

test('đã chọn tướng nhưng chưa biết địch: nhắc nên cấm ai', async () => {
  const a = await open();
  await a.page.tap(slot('allies', 2));
  await a.add('yi');
  assert.match(await a.text(), /Nên cấm: .*Rammus/);
  await a.page.tap('[data-do=change]');
  assert.match(await a.text(), /^Nên cấm/);
  await a.done();
});

test('tướng tủ: thêm ở màn đầu, được gắn nhãn khi gợi ý, đóng mở lại còn nhớ, bỏ ra được', async () => {
  const a = await open();
  await a.page.tap('[data-do=pool]');
  await a.add('vi', 'yi');
  assert.match(await a.page.innerText('.mains'), /Vi[\s\S]*Master Yi/);
  assert.deepEqual(await a.row('enemies'), [null, null, null, null, null]);
  await a.page.tap('[data-do=pooled]');
  await a.add('yasuo', 'jinx', 'leona');
  assert.ok((await a.names('.main')).length >= 1);
  await a.page.reload();
  assert.ok((await a.names('.main')).length >= 1);
  await a.page.tap(slot('allies', 2));
  await a.add('vi');
  assert.equal(await a.page.getAttribute('.acts [data-star]', 'aria-pressed'), 'true');
  await a.page.tap('.acts [data-star]');
  assert.equal(await a.page.getAttribute('.acts [data-star]', 'aria-pressed'), 'false');
  await a.page.tap('#fresh');
  assert.doesNotMatch(await a.page.innerText('.mains'), /Vi\b/);
  assert.match(await a.page.innerText('.mains'), /Master Yi/);
  await a.done();
});

test('mở app sau vài tiếng: tự vào trận mới, vẫn lấy lại được trận cũ', async () => {
  const old = JSON.stringify({v: 1, lane: 'mid', me: null, allies: {names: [], fixed: {}}, enemies: {names: ['Jinx'], fixed: {}}, bans: [], at: Date.now() - 5 * 36e5});
  const a = await open(390, 844, old);
  assert.match(await a.text(), /^Nên cấm/);
  await a.page.tap('[data-do=undo]');
  assert.equal((await a.row('enemies'))[3], 'Jinx');
  await a.done();
});

test('đóng mở lại còn nguyên trận và đường; trận mới rồi lấy lại được', async () => {
  const a = await open();
  await a.page.tap('[data-lane=support]');
  await a.add('jinx', 'zed');
  const was = await a.row('enemies');
  await a.page.reload();
  assert.deepEqual(await a.row('enemies'), was);
  assert.equal(await a.page.getAttribute('[data-lane=support]', 'aria-pressed'), 'true');
  await a.page.tap('#fresh');
  assert.deepEqual(await a.row('enemies'), [null, null, null, null, null]);
  assert.equal(await a.page.getAttribute('[data-lane=support]', 'aria-pressed'), 'true');
  await a.page.tap('[data-do=undo]');
  assert.deepEqual(await a.row('enemies'), was);
  await a.done();
});

test('dữ liệu lưu bị hỏng hoặc của app cũ: mở trận mới, không trắng màn', async () => {
  for (const bad of ['{', '{"v":0,"x":1}', '{"v":1,"lane":"mid","enemies":{"names":["<img src=x>",null,7]}}']) {
    const a = await open(390, 844, bad);
    assert.match(await a.text(), /^Nên cấm/);
    await a.done();
  }
});

test('màn chọn tướng tối đa 70 chữ, màn lên đồ và cách chơi tối đa 140 chữ', async () => {
  const a = await open();
  await a.add('camille', 'nocturne', 'fizz', 'ashe', 'nautilus');
  const words = sel => a.page.$$eval(sel, l => l.map(x => x.textContent).join(' ').trim().split(/\s+/).length);
  assert.ok(await words('.turn, .go, .side b, .avoid') <= 70);
  await a.page.tap('.go');
  assert.ok(await words('.items li, .note, .play dd') <= 146); // cộng nhãn "Ngọc:", "Phép:", "Nâng:"
  await a.done();
});

test('file dựng ra không gọi ra ngoài và nhẹ hơn 2 MB', () => {
  const page = fs.readFileSync(new URL(url), 'utf8');
  assert.ok(page.length < 2_000_000);
  assert.match(page, /default-src 'none'/);
  assert.doesNotMatch(page, /src="https?:|url\(https?:|fetch\(/);
});

// Thử app đã dựng bằng trình duyệt thật: NODE_PATH=$(npm root -g) node --test app/tests/ui.browser.mjs
import test, {before, after, describe} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {randomDraft, LANES} from './load.mjs';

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
    stage: s => page.click(`#stages [data-stage=${s}]`),
    step: s => page.click(`#steps [data-step=${s}]`),
    next: () => page.click('#tabs .next'),
    fresh: async () => { await page.click('#menu-open'); await page.click('#menu [data-do=fresh]'); },
    // Mở lưới tướng rồi chạm vào từng tên; `kind` là nút mở lưới.
    grid: async (kind, ...names) => { await page.click(`[data-do=${kind}] >> visible=true`); for (const n of names) await page.click(`#grid-list button:has(span:text-is("${n}"))`); if (await page.isVisible('#grid')) await page.click('#grid [data-do=shut]'); },
    // Gõ tên trong lưới đang mở rồi bấm Enter.
    type: async name => { await page.fill('#grid-q', name); await page.keyboard.press('Enter'); },
    add: async (...names) => { if (!await page.isVisible('#q')) await a.stage('pick'); for (const n of names) { await page.fill('#q', n); await page.keyboard.press('Enter'); } },
    // Ghi tướng người khác đã cấm: bắt đầu từ đồng đội, đủ bốn thì tự sang đội địch.
    ban: async (...names) => { if (!await page.isVisible('#ban')) await a.stage('ban'); if (await page.getAttribute('[data-banfor=me]', 'aria-pressed') === 'true') await page.click('[data-banfor=allies]'); for (const n of names) { await page.fill('#qb', n); await page.keyboard.press('Enter'); } },
    set: async (key, v) => { if (!await page.isVisible('#setup')) await a.stage('setup'); const at = page.locator(`#setup [data-set=${key}][data-v="${v}"]`); if (!await at.isVisible()) await page.click('#setup summary'); await at.click(); },
    high: () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight),
    worst: () => page.$$eval('#ban .banpick h3, #ban .worst b', l => l.map(x => x.textContent)),
    row: side => page.$$eval(`#${side} .tile`, l => l.map(x => x.dataset.name ?? null)),
    lanes: side => page.$$eval(`#${side} .tile.full`, l => Object.fromEntries(l.map(x => [x.dataset.name, x.dataset.at]))),
    cards: () => page.$$eval('.card h3', l => l.map(x => x.textContent)),
    go: async p => {
      if (p === 'draft') return a.stage('pick');
      if (p === 'data') { await page.click('#menu-open'); return page.click('#menu [data-page=data]'); }
      if (!await page.isVisible(`#tabs [data-page=${p}]`)) await a.stage('ready');
      await page.click(`#tabs [data-page=${p}]`);
    },
    text: sel => page.innerText(sel),
    done: async () => { assert.deepEqual(bad, []); await context.close(); },
  };
  return a;
}
const tile = (side, i) => `#${side} .tile:nth-child(${i})`;
const PATCH = `Wild Rift Patch Notes 9.1\nCHAMPIONS\nGAREN\nWe want Garen to feel better early.\n(Q) DECISIVE STRIKE\nBase damage: 30/65/100 → 45/80/115\nVI\nVi is too strong.\n(E) RELENTLESS FORCE\nBase damage: 40/60/80 → 25/45/65\nITEMS\nTRINITY FORCE\nHealth: 300 → 400`;

// Mỗi bài mở một trang riêng nên chạy bốn bài cùng lúc được.
describe('app trong trình duyệt', {concurrency: 4}, () => {
for (const [w, h] of [[360, 740], [390, 844], [820, 1100], [1280, 800]]) {
  test(`rộng ${w}: đi hết bốn bước, không phải kéo ngang, không bị cắt, nút đủ to để chạm`, async () => {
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
    await a.page.click('#setup summary');
    await fits('thiết lập nâng cao');
    await a.stage('ban');
    await fits('gợi ý cấm');
    await a.page.click('#ban .banpick .go');
    await fits('đã cấm');
    await a.page.click('[data-banfor=enemies]');
    await a.page.fill('#qb', 'a');
    await fits('đang cấm');
    await a.ban('zed', 'yasuo');
    await fits('có tướng bị cấm');
      await a.add('lee sin', 'jinx', 'nunu', 'aurelion');
    await fits('đang chọn');
    await a.page.fill('#q', 'a');
    await fits('đang tìm');
    await a.page.fill('#q', '');
    await a.page.click(tile('us', 1));
    await fits('chạm ô đã có tướng');
    await a.page.click('.card [data-more]');
    await fits('xem kỹ');
    await a.go('brief');
    await fits('trước trận');
    for (const p of ['build', 'plan']) { await a.go(p); for (const b of await a.page.locator('#steps button').all()) { await b.click(); await fits(`${p}, ${await b.innerText()}`); } }
    await a.go('data');
    await fits('data');
    await a.page.fill('#paste', PATCH);
    await a.page.click('summary:has-text("Tướng mới")');
    await fits('đọc patch notes');
    await a.done();
  });
}

test('bốn bước theo đúng trình tự cấm chọn: thiết lập, cấm, chọn, sẵn sàng; mỗi bước gọn một màn, bấm một nút là sang bước sau', async () => {
  const a = await open();
  const seen = () => a.page.$$eval('#setup, #ban, #pick', l => l.filter(n => n.offsetParent).map(n => n.id));
  assert.deepEqual(await seen(), ['setup']);
  assert.ok(await a.high() <= 0, `thiết lập phải gọn một màn, đang dư ${await a.high()}`);
  await a.next();
  assert.deepEqual(await seen(), ['ban']);
  assert.equal((await a.worst()).length, 3);
  assert.ok(await a.high() <= 0, `phần cấm phải gọn một màn, đang dư ${await a.high()}`);
  await a.next();
  assert.deepEqual(await seen(), ['pick']);
  assert.match(await a.text('#turn'), /Lượt 1: bạn chọn/);
  const top = await a.page.locator('.card').nth(1).evaluate(n => n.getBoundingClientRect().bottom), bar = await a.page.locator('#tabs').evaluate(n => n.getBoundingClientRect().top);
  assert.ok(top <= bar, `ít nhất hai gợi ý phải thấy ngay, không cần kéo (${top} > ${bar})`);
  const lead = await a.text('#advice .lead');
  assert.equal((await a.text('#draft')).split(lead).length, 2, 'không nói một câu hai lần');
  await a.stage('setup');
  assert.deepEqual(await seen(), ['setup'], 'muốn sửa bước trước thì chạm vào tên bước');
  await a.done();
});

// Phần còn nhìn thấy trên điện thoại thật, đã trừ thanh địa chỉ và thanh điều hướng của trình duyệt.
const PHONES = [[393, 727], [390, 664], [360, 616]], SIDEWAYS = [[802, 293], [750, 342]];
const DRAFT = ['jinx', 'orianna', 'ezreal', 'leona', 'garen', 'thresh', 'ahri', 'darius', 'vi'];
/** Chạm vào giữa phần tử có trúng chính nó không: vừa kiểm tra còn trong màn hình, vừa kiểm tra không bị thứ khác che. */
const hit = (a, sel) => a.page.locator(sel).first().evaluate(n => { const r = n.getBoundingClientRect(); return [[.5, .5], [.1, .2], [.9, .8]].every(([x, y]) => n.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height * y))); });
const box = (a, sel) => a.page.locator(sel).first().evaluate(n => { const r = n.getBoundingClientRect(); return {top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height}; });

for (const [w, h] of PHONES) {
  test(`điện thoại ${w}×${h}: nút sang bước sau luôn trong tầm mắt, gợi ý cấm thấy trọn không phải cuộn`, async () => {
    const a = await open(w, h), bar = async () => (await box(a, '#tabs')).top, seen = async at => assert.ok(await hit(a, '#tabs .next'), `nút sang bước sau bị che: ${at}`);
    await seen('thiết lập');
    await a.next();
    await seen('cấm');
    assert.ok((await box(a, '#ban .banpick')).bottom <= await bar(), 'tướng nên cấm phải thấy trọn');
    await a.page.tap('#ban .banpick .go');
    await a.ban('zed', 'yasuo', 'yone');
    await seen('đã cấm');
    await a.next();
    assert.ok((await box(a, '.card')).bottom <= await bar(), 'phải thấy trọn gợi ý tốt nhất');
    await a.add('lee sin', ...DRAFT);
    for (const y of [0, 9999]) {
      await a.page.evaluate(y => { document.activeElement.blur(); scrollTo(0, y); }, y);
      await seen(`đủ mười tướng, cuộn ${y}`);
    }
    await a.done();
  });

  test(`điện thoại ${w}×${h}: bàn phím mở thì ô nhập và kết quả vẫn nằm phía trên bàn phím`, async () => {
    const a = await open(w, h);
    await a.add('lee sin', 'jinx');
    await a.page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
    await a.page.tap('#q');
    await a.page.fill('#q', 'a');
    await a.page.waitForFunction(() => document.querySelector('#q').getBoundingClientRect().top < 140);
    const top = (await box(a, '#turn')).top, stages = (await box(a, '#top')).bottom, last = await a.page.locator('#found button').last().evaluate(n => n.getBoundingClientRect().bottom);
    assert.ok(top >= stages - 1, 'vẫn phải thấy đang tới lượt ai');
    assert.ok(last <= h - 270, `kết quả cuối ở ${last}, bàn phím che từ ${h - 270}`);
    await a.done();
  });
}

test('chốt tướng là thấy ngay phép và ngọc để đặt; đủ mười tướng thì một chạm là tới tóm tắt trước trận', async () => {
  const a = await open(393, 727);
  await a.add('orianna');
  assert.match(await a.text('#kit'), /Phép và ngọc của Orianna[\s\S]*Tốc Biến/);
  assert.equal(await a.page.locator('#kit li').count(), 7);
  await a.add('jinx', 'ziggs', 'ezreal', 'leona', 'garen', 'thresh', 'ahri', 'darius', 'vi');
  assert.match(await a.text('#kit'), /Orianna hiếm khi đi vị trí Rừng/, 'quên đổi vị trí thì phải được nhắc');
  await a.page.tap('#kit [data-set=lane]');
  assert.equal((await a.lanes('us')).Orianna, 'mid');
  assert.doesNotMatch(await a.text('#kit'), /hiếm khi/);
  await a.next();
  assert.equal(await a.page.getAttribute('#tabs [data-page=brief]', 'aria-current'), 'page');
  const said = await a.text('#brief');
  assert.equal(await a.page.locator('.strip .ic').count(), 7);
  assert.ok((await box(a, '.brief section:last-child')).bottom <= (await box(a, '#tabs')).top, 'cả bốn phần phải thấy ngay, không cần kéo');
  assert.match(said, /Khởi đầu[\s\S]*Đấu đường[\s\S]*Giao tranh[\s\S]*Đề phòng[\s\S]*Hướng thắng/i);
  await a.done();
});

test('ba mươi đội hình ngẫu nhiên: nhiệm vụ và cả bốn phần của tóm tắt luôn nằm gọn trong một màn 393x727', async () => {
  const a = await open(393, 727), long = [];
  // Gồm cả những đội hình từng dài nhất khi đo trên 260 trận.
  for (const i of [18, 41, 49, 59, 66, 123, 124, 133, 202, 245, ...Array.from({length: 20}, (_, k) => 400 + k)]) {
    const d = randomDraft(i * 2 + 1000, {full: true}), all = {...d.allies, [d.lane]: d.me}, us = LANES.map(l => all[l]), them = LANES.map(l => d.enemies[l]);
    if (i % 6 === 0 && ![...us, ...them].includes('Master Yi')) us[LANES.indexOf(d.lane)] = 'Master Yi';
    const match = {v: 2, turns: true, first: true, lane: d.lane, slot: LANES.indexOf(d.lane), allies: us, enemies: them, fixed: Object.fromEntries([...us, ...them].map((n, k) => [n, LANES[k % 5]])), bans: [], foeBans: [], myBan: null, plan: null, at: Date.now()};
    await a.page.evaluate(m => { localStorage.setItem('rift-suite-tran', JSON.stringify(m)); history.replaceState({page: 'brief', stage: 'pick', step: {}, look: null}, ''); }, match);
    await a.page.reload();
    assert.equal(await a.text('#brief .eyebrow h1'), us[LANES.indexOf(d.lane)]);
    const over = (await box(a, '.brief section:last-child')).bottom - (await box(a, '#tabs')).top;
    if (over > 0 || await a.page.locator('.brief section').count() !== 4) long.push([i, d.me, Math.round(over)]);
  }
  assert.deepEqual(long, []);
  await a.done();
});

test('bốn mốc của đường mình hiện ở tóm tắt và kế hoạch, chữ không bị cắt, cả tóm tắt vẫn gọn một màn', async () => {
  for (const [w, h, all] of [[393, 727, true], [360, 616, false], [802, 293, false]]) {
    const a = await open(w, h);
    await a.set('lane', 'baron');
    await a.add('nasus', 'jinx', 'vi', 'ahri', 'leona', 'darius', 'ezreal', 'lee sin', 'zed', 'thresh');
    await a.next();
    const seen = () => a.page.evaluate(() => [...document.querySelectorAll('.page:not([hidden]) .beat span, main:not([hidden]) .beat span')].filter(x => x.offsetParent).map(x => ({text: x.innerText.replace(/\s+/g, ' ').trim(), cls: x.className, cut: x.scrollWidth > x.clientWidth})));
    const brief = await seen();
    assert.equal(brief.length, 4, `${w}x${h}`);
    assert.deepEqual(brief.map(x => x.text)[0], 'Cấp 1–2 Nhường');
    assert.ok(brief.every(x => !x.cut), `${w}x${h}: chữ bị cắt`);
    if (all) assert.ok((await box(a, '.brief section:last-child')).bottom <= (await box(a, '#tabs')).top, 'cả bốn phần phải thấy ngay, không cần kéo');
    await a.page.click('#tabs [data-page=plan]');
    assert.equal((await seen()).length, 4);
    await a.done();
  }
});

test('ngọc đổi theo đối thủ thì nói rõ vì ai, ngay trong lúc chọn', async () => {
  const a = await open(393, 727);
  await a.set('lane', 'mid');
  await a.stage('pick');
  await a.add('yone');
  assert.doesNotMatch(await a.text('#kit'), /vì /);
  await a.add('ziggs');
  assert.match(await a.text('#kit'), /Ngọn Gió Thứ Hai vì Ziggs cấu rỉa nhiều/);
  await a.done();
});

for (const [w, h] of SIDEWAYS) {
  test(`cầm ngang ${w}×${h}: thấy cùng lúc hai đội, ô nhập và gợi ý; trang nào cũng còn chỗ để đọc`, async () => {
    const a = await open(w, h);
    const fits = async at => assert.deepEqual(await a.page.evaluate(() => ({
      over: Math.max(0, document.documentElement.scrollWidth - innerWidth),
      small: [...document.querySelectorAll('button,summary,select,input:not([hidden])')].filter(x => x.offsetParent && (x.offsetHeight < 40 || x.offsetWidth < 40)).map(x => x.textContent || x.id),
    })), {over: 0, small: []}, at);
    await fits('thiết lập');
    assert.ok(await hit(a, '#tabs .next'));
    await a.next();
    await fits('cấm');
    assert.ok(await hit(a, '#tabs .next'));
    await a.next();
    await a.add('lee sin');
    await fits('chọn');
    for (const side of ['us', 'them']) assert.ok((await a.page.locator(`#${side} .tile`).last().evaluate(n => n.getBoundingClientRect().bottom)) <= h + 1, `thấy đủ năm ô ${side}`);
    assert.ok((await box(a, '#q')).bottom < h);
    await a.add(...DRAFT);
    await a.page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
    const next = await box(a, '#tabs .next');
    assert.ok(next.bottom <= h && next.left >= (await box(a, '#us')).right && next.right <= (await box(a, '#them')).left, 'nút không được đè lên bảng hai đội');
    await a.next();
    await fits('trước trận');
    for (const p of ['build', 'plan']) {
      await a.go(p);
      for (const b of await a.page.locator('#steps button').all()) {
        await b.click();
        await fits(await b.innerText());
        assert.ok((await box(a, `#${p} .hero`)).bottom <= h * 0.4, 'phần đầu trang không được chiếm hết màn');
      }
    }
    await a.done();
  });
}

test('thanh trên là bốn bước, thanh dưới là nút sang bước sau; tới Sẵn sàng thì thanh dưới là ba trang, tên bước không trùng tên trang', async () => {
  const a = await open(360, 616), names = sel => a.page.$$eval(`${sel} button`, l => l.filter(x => x.offsetParent).map(x => x.textContent.trim())), on = () => a.page.getAttribute('#stages [aria-current=step]', 'data-stage'), done = () => a.page.$$eval('#stages .done', l => l.map(x => x.dataset.stage));
  const stages = ['Thiết lập', 'Cấm', 'Chọn', 'Sẵn sàng'];
  assert.deepEqual((await names('#stages')).map(t => t.replace(/^\d\s*/, '')), stages);
  assert.deepEqual([await on(), await done()], ['setup', []]);
  await a.next();
  await a.next();
  assert.deepEqual([await on(), await done()], ['pick', ['setup', 'ban']]);
  await a.page.tap('#tabs .back');
  assert.equal(await on(), 'ban', 'mũi tên quay về bước trước');
  await a.stage('ready');
  assert.equal(await on(), 'ready');
  const pages = await names('#tabs');
  assert.deepEqual(pages, ['Tóm tắt', 'Trang bị', 'Kế hoạch']);
  for (const p of ['build', 'plan']) { await a.go(p); assert.equal(await on(), 'ready'); for (const t of await names('#steps')) assert.ok(![...pages, ...stages].includes(t), `bước ${t} trùng tên trang`); }
  await a.stage('setup');
  await a.page.tap('#turn [data-page=data]');
  assert.match(await a.text('#data h1'), /Cập nhật dữ liệu/);
  await a.page.tap('#data [data-do=close]');
  await a.page.waitForSelector('#setup', {state: 'visible'}); // đóng lại thì về đúng chỗ đã mở
  await a.done();
});

test('menu mở ở bước nào, cỡ màn nào cũng không bị thanh nào che; chạm ra ngoài hoặc bấm Esc thì đóng', async () => {
  for (const [w, h] of [...PHONES, ...SIDEWAYS, [402, 760], [1280, 800]]) {
    const a = await open(w, h);
    await a.add('lee sin', 'jinx');
    for (const go of [() => a.stage('setup'), () => a.stage('ban'), () => a.stage('pick'), () => a.go('brief'), () => a.go('build'), () => a.go('plan')]) {
      await go();
      await a.page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 200); });
      const at = `${w}x${h} ${await a.page.evaluate(() => document.body.dataset.at)}`;
      assert.ok(await hit(a, '#menu-open'), `${at}: nút menu bị che`);
      await a.page.click('#menu-open');
      for (const b of ['#menu [data-do=fresh]', '#menu [data-page=data]']) assert.ok(await hit(a, b), `${at}: menu bị che`);
      const r = await box(a, '#menu');
      assert.ok(r.left >= 0 && r.right <= w && r.top >= 0 && r.bottom <= h, `${at}: menu tràn khỏi màn hình`);
      await a.page.keyboard.press('Escape');
      assert.equal(await a.page.isVisible('#menu'), false);
    }
    await a.page.click('#menu-open');
    await a.page.mouse.click(w / 2, h - 90);
    assert.equal(await a.page.isVisible('#menu'), false);
    await a.done();
  }
});

test('không thanh nào đè lên nội dung: cuộn hết trang thì dòng cuối nằm trên thanh dưới, thông báo không che nút', async () => {
  for (const [w, h] of [...PHONES, ...SIDEWAYS, [1280, 800]]) {
    const a = await open(w, h);
    await a.set('lane', 'jungle');
    await a.add('lee sin', ...DRAFT);
    const last = async (sel, at) => { await a.page.evaluate(() => scrollTo(0, 99999)); assert.ok(await a.page.locator(sel).last().evaluate(n => { const r = n.getBoundingClientRect(); return n.contains(document.elementFromPoint(r.left + 8, r.bottom - 6)); }), `${w}x${h} ${at}: dòng cuối bị che`); };
    await last('#teams summary', 'chọn');
    await a.stage('setup');
    await last('#setup summary', 'thiết lập');
    await a.stage('ban');
    await last('#ban-body > *', 'cấm');
    await a.go('brief');
    await last('#brief .copy', 'tóm tắt');
    await a.go('build');
    await last('.items li', 'trang bị');
    await a.go('plan');
    await last('.phases li', 'kế hoạch');
    await a.fresh();
    assert.ok(await a.page.isVisible('#toast'));
    assert.ok(await hit(a, '#tabs .next'), `${w}x${h}: thông báo che nút`);
    await a.done();
  }
});

test('thiết lập: dãy mười lượt và câu báo đã thấy những ai đổi theo thứ tự chọn', async () => {
  const a = await open(360, 616), mine = () => a.page.$$eval('.rail .mine', l => l.map(x => x.textContent.trim()).join());
  assert.equal(await a.page.locator('.rail li').count(), 10);
  assert.equal(await mine(), '1');
  assert.match(await a.text('#outlook'), /đầu tiên.*5 lượt/);
  await a.set('slot', 2);
  assert.equal(await mine(), '5');
  assert.match(await a.text('#outlook'), /2 tướng địch và 2 đồng đội.*3 lượt/);
  await a.set('first', false);
  await a.set('slot', 4);
  assert.equal(await mine(), '10');
  assert.match(await a.text('#outlook'), /cuối cùng/);
  await a.done();
});

test('lưới tất cả tướng: mở bằng nút cạnh ô nhập hoặc chạm ô trống, nhập liền nhiều lượt, đủ lượt cấm thì tự đóng', async () => {
  const a = await open(360, 616);
  await a.stage('pick');
  await a.page.tap('[data-do=grid] >> visible=true');
  assert.match(await a.text('#grid-title'), /Tướng bạn chọn/i);
  await a.page.tap('#grid-list [data-put="Lee Sin"]');
  assert.match(await a.text('#grid-title'), /địch chọn ở lượt 2/i, 'chọn xong thì lưới sang lượt sau');
  assert.ok(await a.page.isDisabled('#grid-list [data-put="Lee Sin"]'));
  await a.page.tap('#grid-lanes [data-filter=support]');
  assert.ok(!(await a.page.$$eval('#grid-list button', l => l.map(x => x.dataset.put))).includes('Jinx'));
  await a.page.fill('#grid-q', 'jinx');
  await a.page.tap('#grid-list button');
  await a.page.tap('#grid [data-do=shut]');
  assert.deepEqual([(await a.row('us'))[0], (await a.row('them'))[0]], ['Lee Sin', 'Jinx']);
  await a.page.tap(tile('them', 4));
  assert.match(await a.text('#grid-title'), /địch chọn ở lượt/i);
  await a.page.tap('#grid-list [data-put="Ahri"]');
  await a.page.tap('#grid [data-do=shut]');
  assert.equal((await a.row('them'))[3], 'Ahri');
  await a.stage('ban');
  await a.page.tap('[data-do=grid] >> visible=true');
  await a.page.tap('#grid-list [data-putban="Lux"]');
  assert.equal(await a.page.isVisible('#grid'), false, 'bạn chỉ cấm một tướng nên cấm xong là đóng');
  assert.match(await a.text('#ban .yours'), /Lux/);
  await a.done();
});

test('khu thử thế trận: chọn tướng địch đang vượt trội thì nói cách đối phó và đổi món mua tiếp; chạm lại thì bỏ', async () => {
  const a = await open(393, 727);
  await a.set('lane', 'dragon');
  await a.add('jinx', 'zed', 'vladimir', 'malphite', 'vi', 'vayne', 'soraka', 'ahri', 'lulu', 'darius');
  await a.go('plan');
  await a.step('cases');
  const buys = () => a.page.$$eval('.buys', l => l.map(x => x.innerText.replace(/\s+/g, ' '))), was = await buys();
  assert.equal(await a.page.locator('[data-fed]').count(), 5);
  assert.equal(await a.page.locator('#fed').count(), 0);
  await a.page.tap('[data-fed=Vladimir]');
  assert.match(await a.text('#fed'), /Vladimir/);
  const vlad = await buys();
  assert.notDeepEqual(vlad, was);
  await a.page.tap('[data-fed=Zed]');
  assert.match(await a.text('#fed'), /Zed/);
  assert.notDeepEqual(await buys(), vlad);
  await a.page.tap('[data-fed=Zed]');
  assert.equal(await a.page.locator('#fed').count(), 0);
  assert.deepEqual(await buys(), was);
  await a.done();
});

test('xem thử tướng khác: có nút về tướng của mình; chuyển trang thì luôn là tướng của mình', async () => {
  const a = await open(393, 727), who = sel => a.text(`${sel} h1`), peek = async () => { await a.go('draft'); await a.page.tap(tile('them', 1)); await a.page.tap('[data-go=build]'); };
  await a.add('lee sin', ...DRAFT);
  await peek();
  assert.equal(await who('#build'), 'Jinx');
  assert.match(await a.text('#build .hero'), /Tướng của đội địch/);
  assert.ok((await box(a, '#build .hero')).height <= 120, 'đầu trang không được chiếm chỗ của trang bị');
  await a.step('runes');
  assert.equal(await who('#build'), 'Jinx', 'đổi bước thì vẫn xem tiếp tướng đó');
  await a.page.tap('#build [data-do=mine]');
  assert.equal(await who('#build'), 'Lee Sin');
  await peek();
  await a.go('draft');
  await a.next();
  assert.equal(await who('#brief'), 'Lee Sin');
  await peek();
  await a.go('plan');
  assert.equal(await who('#plan'), 'Lee Sin');
  await a.page.goBack();
  assert.equal(await who('#build'), 'Jinx', 'Quay lại thì về đúng cái vừa xem');
  await a.done();
});

test('vuốt ngang trên trang bị và kế hoạch để sang bước kế bên, vuốt dọc thì chỉ cuộn', async () => {
  const a = await open(393, 727), cdp = await a.page.context().newCDPSession(a.page), now = () => a.page.getAttribute('#steps [aria-current=step]', 'data-step');
  const swipe = async (x1, y1, x2, y2) => {
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: x1, y: y1}]});
    for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: x1 + (x2 - x1) * i / 6, y: y1 + (y2 - y1) * i / 6}]});
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  };
  // Máy bận thì trang xử lý cú chạm trễ vài mili giây sau khi lệnh chạm đã xong, nên phải chờ rồi mới đọc.
  const moved = async to => { await a.page.waitForSelector(`#steps [data-step=${to}][aria-current=step]`, {timeout: 2000}).catch(() => {}); assert.equal(await now(), to); };
  await a.add('lee sin', 'jinx');
  await a.go('plan');
  await swipe(300, 400, 120, 410);
  await moved('foes');
  await swipe(120, 400, 300, 410);
  await moved('phases');
  await swipe(120, 400, 300, 410);
  await a.page.waitForTimeout(400);
  assert.ok(await a.page.isVisible('#plan'), 'Chrome có thao tác vuốt để quay lại, không được để nó kéo sang trang khác');
  assert.equal(await now(), 'phases', 'bước đầu thì đứng yên');
  await swipe(200, 500, 180, 250);
  await a.page.waitForTimeout(200);
  assert.equal(await now(), 'phases');
  await swipe(5, 400, 200, 400);
  await a.page.waitForTimeout(200);
  assert.equal(await now(), 'phases', 'vuốt từ mép là thao tác quay lại của máy');
  await a.done();
});

test('nút Quay lại của máy về bước trước chứ không thoát; tải lại vẫn ở đúng trang', async () => {
  const a = await open(393, 727);
  await a.next();
  await a.next();
  await a.stage('ready');
  await a.page.tap('#tabs [data-page=build]');
  await a.step('runes');
  await a.page.reload();
  assert.match(await a.text('#steps [aria-current=step]'), /Ngọc/i, 'chuyển sang trò chơi rồi quay lại, trình duyệt có thể tải lại trang');
  const at = () => a.page.evaluate(() => [document.querySelector('#stages [aria-current=step]').dataset.stage, document.querySelector('#tabs [aria-current=page]')?.dataset.page, document.querySelector('#steps [aria-current=step]')?.dataset.step].filter(Boolean).join());
  await a.page.goBack();
  assert.equal(await at(), 'ready,build,items');
  await a.page.goBack();
  assert.equal(await at(), 'ready,brief');
  await a.page.goBack();
  assert.equal(await at(), 'pick');
  await a.page.goBack();
  assert.equal(await at(), 'ban');
  await a.done();
});

test('phần cấm: bạn chỉ cấm một tướng nên app chỉ nêu một tướng, kèm hai tướng dự phòng', async () => {
  const a = await open();
  await a.stage('ban');
  const old = await a.worst();
  assert.equal(old.length, 3);
  assert.equal(await a.page.locator('#ban .banpick').count(), 1);
  assert.match(await a.text('#ban'), /Bạn nên cấm[\s\S]*Nếu tướng này đã bị cấm/i);
  await a.page.tap('#ban .banpick .go');
  assert.match(await a.text('#ban .yours'), new RegExp(`Bạn cấm\\s+${old[0]}`));
  assert.deepEqual(await a.worst(), [], 'cấm xong thì không gợi ý cấm nữa');
  assert.equal(await a.page.isVisible('#qb'), false);
  await a.page.tap('#ban .yours button');
  assert.deepEqual(await a.worst(), old, 'đổi ý thì chọn lại được');
  await a.page.fill('#qb', 'zed');
  await a.page.keyboard.press('Enter');
  assert.match(await a.text('#ban .yours'), /Bạn cấm\s+Zed/);
  await a.add('lee sin');
  await a.page.reload();
  await a.stage('ban');
  assert.match(await a.text('#ban .yours'), /Bạn cấm\s+Zed/, 'mở lại vẫn nhớ');
  await a.done();
});

test('phần cấm: đồng đội và đội địch chỉ để ghi lại, không gợi ý; tướng đã ghi không còn được gợi ý cho bạn', async () => {
  const a = await open();
  await a.stage('ban');
  const old = await a.worst();
  for (const side of ['allies', 'enemies']) { await a.page.tap(`[data-banfor=${side}]`); assert.deepEqual(await a.worst(), []); assert.equal(await a.page.locator('#ban-body [data-ban]').count(), 0); }
  await a.ban(old[0], 'yasuo');
  assert.ok(await a.page.evaluate(() => document.activeElement.id === 'qb'), 'gõ tiếp được ngay');
  assert.match(await a.text('#ban-side'), /Đồng đội 0\/4[\s\S]*Đội địch 2\/5/, 'đang ở đội nào thì ghi cho đội đó');
  assert.ok(await a.high() <= 0, `đang nhập dở vẫn phải gọn một màn, đang dư ${await a.high()}`);
  await a.page.tap('[data-banfor=me]');
  const now = await a.worst();
  assert.ok(now.length === 3 && now[0] === old[1] && !now.includes(old[0]), 'tướng dự phòng lên thay');
  await a.page.tap('[data-banfor=enemies]');
  await a.page.tap('[data-unban=Yasuo]');
  assert.match(await a.text('#ban-side'), /Đội địch 1\/5/);
  await a.fresh();
  assert.ok(await a.page.isVisible('#setup'));
  await a.stage('ban');
  assert.deepEqual(await a.worst(), old, 'trận mới bắt đầu lại từ tướng bạn cấm');
  await a.done();
});

test('mỗi đội cấm tối đa năm: đủ bên này thì sang bên kia, đủ mười thì thôi; tướng đã chọn thì không cấm được', async () => {
  const a = await open();
  await a.ban('zed', 'yasuo', 'yone', 'vayne');
  assert.equal(await a.page.getAttribute('[data-banfor=enemies]', 'aria-pressed'), 'true');
  await a.ban('jinx', 'ahri', 'lux', 'ahri', 'garen', 'teemo');
  assert.match(await a.text('#ban-side'), /Đồng đội 4\/4[\s\S]*Đội địch 5\/5/);
  assert.equal(await a.page.locator('#qb').isVisible(), false);
  await a.page.tap('[data-banfor=allies]');
  await a.page.tap('[data-unban=Zed]');
  await a.add('vi');
  await a.ban('vi');
  assert.match(await a.text('#toast'), /Vi đã được chọn/);
  assert.equal((await a.row('us'))[0], 'Vi');
  await a.done();
});

test('cả trận theo lượt: mười lượt gõ là vào đúng ô, xong thì có lên đồ và kế hoạch', async () => {
  const a = await open();
  await a.stage('pick');
  await a.add('lee sin');
  assert.match(await a.text('#turn'), /Lượt 2: địch chọn/);
  await a.add('jinx', 'orianna', 'ezreal', 'leona', 'garen', 'thresh', 'ahri', 'darius', 'vi');
  assert.deepEqual(await a.row('us'), ['Lee Sin', 'Ezreal', 'Leona', 'Ahri', 'Darius']);
  assert.deepEqual(await a.row('them'), ['Jinx', 'Orianna', 'Garen', 'Thresh', 'Vi']);
  assert.deepEqual(await a.lanes('us'), {'Lee Sin': 'jungle', Ezreal: 'dragon', Leona: 'support', Ahri: 'mid', Darius: 'baron'});
  assert.match(await a.text('#turn'), /Đã đủ mười tướng/);
  await a.go('build');
  assert.equal(await a.page.locator('.items li').count(), 6);
  assert.match(await a.text('#build'), /Lee Sin[\s\S]*Khởi đầu: /);
  const over = {items: await a.high()}, step = async s => { await a.step(s); over[s] = await a.high(); };
  await step('runes');
  assert.match(await a.text('#build'), /Lee Sin[\s\S]*Phép và ngọc[\s\S]*Nâng chiêu/i);
  await step('swaps');
  assert.ok(await a.page.locator('.swaps li').count());
  await a.go('brief');
  over.brief = await a.high();
  await a.go('plan');
  await step('phases');
  assert.equal(await a.page.locator('.phases li').count(), 5);
  await step('map');
  assert.match(await a.text('#plan'), /6:00[\s\S]*Rồng và Sứ Giả[\s\S]*Cắm mắt[\s\S]*Địch đang lấy/);
  assert.ok(await a.page.locator('.clock li').count() >= 2);
  await step('cases');
  assert.equal(await a.page.locator('.when dt').count(), 3);
  assert.equal(await a.page.locator('.buys').count(), 2, 'thắng thế và thua thế đều nói mua gì tiếp');
  await step('foes');
  assert.equal(await a.page.locator('.threats li').count(), 5);
  await step('teams');
  assert.match(await a.text('#plan'), /Sát thương chính[\s\S]*Sức mạnh theo thời điểm/i);
  assert.equal(await a.page.locator('.edges li').count(), 4);
  assert.deepEqual(Object.entries(over).filter(([, v]) => v > 0), [], 'mỗi bước phải gọn một màn điện thoại');
  await a.done();
});

test('trang bị theo thế trận: từ kế hoạch chạm một lần là tới đúng bộ, ba bộ khác nhau, món đầu giữ nguyên', async () => {
  const a = await open();
  await a.set('lane', 'jungle');
  await a.add('jarvan', 'darius', 'lee sin', 'garen', 'orianna', 'ahri', "kai'sa", 'jinx', 'lulu', 'leona');
  await a.go('plan');
  await a.step('cases');
  const apart = await a.page.$$eval('.buys', l => l.flatMap(b => [...b.querySelectorAll('.ic')].map(i => { const n = i.parentElement.querySelector('span:not(.ic)').getBoundingClientRect(), r = i.getBoundingClientRect(); return n.left > r.right - 1 && n.top < r.bottom && n.bottom > r.top; })));
  assert.deepEqual(apart, [true, true, true, true], 'tên phải nằm cạnh đúng hình của nó');
  await a.page.tap('.buys >> nth=0');
  assert.equal(await a.page.getAttribute('[data-mode=behind]', 'aria-pressed'), 'true');
  const names = () => a.page.$$eval('.items li span:not(.ic)', l => l.map(x => x.textContent)), behind = await names();
  await a.page.tap('[data-mode=ahead]');
  const ahead = await names();
  await a.page.tap('[data-mode=match]');
  const match = await names();
  assert.equal(new Set([behind, ahead, match].map(String)).size, 3);
  assert.ok(behind[0] === ahead[0] && ahead[0] === match[0], `${behind[0]} ${ahead[0]} ${match[0]}`);
  await a.done();
});

test('chọn sau, bạn chọn thứ ba: lượt của địch, đồng đội và bạn đều có gợi ý riêng; bấm thẻ là vào đúng lượt', async () => {
  const a = await open();
  await a.set('lane', 'mid');
  await a.set('first', false);
  await a.set('slot', 2);
  await a.stage('pick');
  const verbs = [];
  for (let i = 1; i <= 10; i++) {
    verbs.push(await a.page.innerText('.card .go >> nth=0'));
    const [name] = await a.cards(), mine = /tới bạn/.test(await a.text('#turn'));
    if (mine) assert.match(await a.text('#advice h2'), /Gợi ý chọn/i);
    await a.page.click('.card .go >> nth=0');
    assert.ok([...await a.row('us'), ...await a.row('them')].includes(name), `lượt ${i}: ${name}`);
  }
  assert.deepEqual(verbs, ['Địch chọn', 'Chọn', 'Chọn', 'Địch chọn', 'Địch chọn', 'Chọn', 'Chọn', 'Địch chọn', 'Địch chọn', 'Chọn']);
  for (const side of ['us', 'them']) assert.equal(new Set(Object.values(await a.lanes(side))).size, 5);
  assert.equal(await a.page.getAttribute(tile('us', 3), 'data-at'), 'mid');
  await a.done();
});

test('gõ tắt, gõ hoa, gõ có dấu; chạm vào kết quả cũng thêm được và bàn phím vẫn mở', async () => {
  const a = await open();
  await a.add('MF', 'yi', "K'Santé");
  assert.deepEqual([...await a.row('us'), ...await a.row('them')].filter(Boolean).sort(), ["K'Santé", 'Master Yi', 'Miss Fortune']);
  await a.page.fill('#q', 'kha');
  await a.page.tap('#found button');
  assert.ok((await a.row('us')).includes("Kha'Zix"));
  assert.equal(await a.page.inputValue('#q'), '');
  assert.ok(await a.page.evaluate(() => document.activeElement.id === 'q'), 'bàn phím phải còn mở');
  await a.page.fill('#q', 'zzzz');
  assert.match(await a.text('#found'), /Không tìm thấy tướng/);
  await a.done();
});

test('nhập tự do: thấy ai gõ người đó, app tự xếp đường, đủ địch thì sang đội mình', async () => {
  const a = await open();
  await a.set('turns', false);
  await a.stage('pick');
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
  await a.add('lee sin', 'ahri', 'jinx');
  await a.page.tap(tile('them', 1));
  await a.page.tap('[data-lane-of=support]');
  assert.equal((await a.lanes('them')).Ahri, 'support');
  await a.page.tap(tile('them', 1));
  await a.page.tap('[data-do=replace]');
  assert.ok(await a.page.isVisible('#grid'), 'đổi tướng thì mở lưới để chọn tướng khác');
  await a.type('lux');
  assert.match(await a.text('#grid-title'), /lượt 4/i, 'đổi xong thì lưới trở lại lượt đang tới');
  await a.page.tap('#grid [data-do=shut]');
  assert.deepEqual((await a.row('them')).slice(0, 2), ['Lux', 'Jinx']);
  await a.page.tap(tile('them', 2));
  await a.page.tap('[data-do=drop]');
  assert.deepEqual((await a.row('them')).slice(0, 2), ['Lux', null]);
  assert.match(await a.text('#turn'), /Lượt 3/);
  await a.page.tap('[data-do=undo]');
  assert.deepEqual((await a.row('them')).slice(0, 2), ['Lux', 'Jinx']);
  await a.page.tap(tile('them', 5));
  await a.type('');
  assert.equal((await a.row('them'))[4], null, 'chưa gõ gì thì Enter không chọn ai');
  await a.type('lee sin');
  assert.equal((await a.row('them'))[4], null, 'tướng đã chọn thì không chọn lại được');
  await a.type('vi');
  await a.page.tap('#grid [data-do=shut]');
  assert.equal((await a.row('them'))[4], 'Vi');
  await a.done();
});

test('kéo tướng sang ô khác bằng chuột', async () => {
  const a = await open(1280, 800);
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
  await a.add('lee sin', 'yasuo');
  const old = await a.cards();
  await a.page.tap('.card [data-more]');
  await a.page.tap('.card [data-ban]');
  const now = await a.cards();
  assert.ok(!now.includes(old[0]) && now.length === 3);
  await a.page.tap('[data-do=undo]');
  assert.deepEqual(await a.cards(), old);
  await a.page.tap('[data-do=more]');
  assert.equal((await a.cards()).length, 6);
  await a.done();
});

test('tướng định chơi: ưu tiên cấm kẻ khắc, xem trước được đồ và kế hoạch', async () => {
  const a = await open();
  await a.grid('plan', 'Master Yi');
  assert.match(await a.text('#setup [data-do=plan]'), /Master Yi/);
  await a.stage('ban');
  assert.match(await a.text('#ban'), /Bạn nên cấm\s+Rammus[\s\S]*Khắc chế Master Yi:/i);
  await a.go('build');
  assert.match(await a.text('#build'), /Master Yi[\s\S]*Tướng dự định/);
  await a.done();
});

test('nhóm tướng của bạn nằm ở bước thiết lập: thêm, đổi mức, chỉ gợi ý tướng chơi được, đóng mở lại còn nhớ', async () => {
  const a = await open(), said = () => a.page.getAttribute('#setup [data-do=pool]', 'aria-label');
  await a.grid('pool', 'Vi', 'Amumu', 'Amumu');
  assert.match(await said(), /Vi, sở trường; Amumu, chơi được/);
  await a.page.tap('#setup summary');
  await a.page.tap('#setup [data-set=only][data-v=true]');
  await a.page.reload();
  await a.stage('pick');
  assert.deepEqual((await a.cards()).sort(), ['Amumu', 'Vi']);
  assert.match(await a.text('#advice'), /sở trường/);
  await a.page.tap('[data-do=grid] >> visible=true');
  assert.equal(await a.page.locator('#grid-list button').first().innerText(), 'Vi', 'tướng sở trường đứng đầu lưới');
  await a.page.tap('#grid [data-do=shut]');
  await a.stage('setup');
  await a.grid('pool', 'Amumu');
  assert.doesNotMatch(await said(), /Amumu/);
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
  assert.match(await a.text('#toast'), /Đã áp dụng bản 9\.1/);
  await a.page.reload();
  await a.set('lane', 'baron');
  await a.grid('pool', 'Garen');
  await a.stage('pick');
  const garen = a.page.locator('.card', {has: a.page.locator('h3', {hasText: 'Garen'})});
  await garen.locator('[data-more]').tap();
  assert.match(await garen.innerText(), /Được tăng sức mạnh ở bản 9\.1/);
  await a.go('data');
  await a.page.tap('[data-undo="patches|9.1"]');
  assert.doesNotMatch(await a.text('#data'), /9\.1/);
  await a.page.fill('#paste', 'hôm nay trời đẹp');
  assert.match(await a.text('#preview'), /Không đọc được/);
  await a.done();
});

test('dán bảng tỉ lệ thắng tự làm: thay số liệu đang dùng', async () => {
  const a = await open();
  await a.go('data');
  await a.page.fill('#paste', 'đường,tướng,thắng,chọn,cấm\nrừng,Amumu,60,12,5\nrừng,Vi,49,9,3');
  await a.page.tap('[data-do=apply]');
  await a.go('draft');
  await a.stage('pick');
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
  await a.add('tan binh');
  assert.equal((await a.row('us'))[0], 'Tân Binh <b>');
  await a.go('build');
  assert.doesNotMatch(await a.text('.items'), /Rìu Đen/);
  await a.step('swaps');
  await a.page.tap('summary:has-text("Tùy chỉnh trang bị")');
  await a.page.selectOption('[data-slot="0"]', 'Kiếm Thử');
  await a.page.tap('[data-do=save-build]');
  assert.match(await a.text('.items'), /Kiếm Thử/);
  assert.match(await a.text('#build'), /do bạn tùy chỉnh/);
  await a.go('data');
  await a.page.tap('[data-undo^="champions|"]');
  await a.go('draft');
  assert.doesNotMatch(await a.text('#draft'), /Tân Binh/);
  await a.done();
});

test('lưu ra file rồi mở lại trên máy khác: đủ trận, tướng tủ, cập nhật; file lạ thì báo', async () => {
  const a = await open();
  await a.grid('pool', 'Vi');
  await a.add('lee sin', 'jinx');
  await a.go('data');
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
  await b.page.waitForSelector('#toast:has-text("Đã khôi phục")');
  assert.match(await b.text('#data'), /Bản 9\.1: 2 tướng, 1 trang bị/);
  await b.go('draft');
  assert.deepEqual([(await b.row('us'))[0], (await b.row('them'))[0]], ['Lee Sin', 'Jinx']);
  await b.stage('setup');
  assert.match(await b.page.getAttribute('#setup [data-do=pool]', 'aria-label'), /Vi, sở trường/);
  await b.done();
});

test('chép kế hoạch gửi đồng đội', async () => {
  const a = await open(390, 844, {init: () => { Object.defineProperty(navigator, 'clipboard', {value: {writeText: async t => { window.copied = t; }}}); }});
  await a.add('rammus', 'jinx');
  await a.go('brief');
  await a.page.tap('[data-do=copy]');
  assert.match(await a.page.evaluate(() => window.copied), /^Rammus, rừng\nHướng thắng: /);
  await a.done();
});

test('mở app sau vài tiếng: tự vào trận mới, vẫn lùi lại được trận cũ', async () => {
  const a = await open();
  await a.add('lee sin', 'jinx');
  await a.page.evaluate(() => { const m = JSON.parse(localStorage.getItem('rift-suite-tran')); localStorage.setItem('rift-suite-tran', JSON.stringify({...m, at: Date.now() - 5 * 36e5})); });
  await a.page.reload();
  assert.match(await a.text('#turn'), /Trận mới/);
  await a.page.tap('[data-do=undo]');
  assert.equal((await a.row('them'))[0], 'Jinx');
  await a.done();
});

test('đóng mở lại còn nguyên trận và thiết lập; trận mới giữ thiết lập', async () => {
  const a = await open();
  await a.set('lane', 'support');
  await a.set('slot', 4);
  await a.add('jinx', 'zed');
  const was = [await a.row('us'), await a.row('them')];
  await a.page.reload();
  assert.deepEqual([await a.row('us'), await a.row('them')], was);
  await a.fresh();
  assert.match(await a.text('#turn'), /Trận mới/);
  assert.equal(await a.page.getAttribute('[data-set=lane][data-v=support]', 'aria-pressed'), 'true');
  assert.equal(await a.page.getAttribute('[data-set=slot][data-v="4"]', 'aria-pressed'), 'true');
  await a.done();
});

test('dữ liệu lưu bị hỏng, của bản cũ, hoặc trình duyệt cấm lưu: vẫn mở được', async () => {
  for (const saved of ['{', '{"v":0,"x":1}', '{"v":1,"lane":"mid","enemies":{"names":["Jinx"]}}', '{"v":2,"allies":["<img src=x>",null,7]}']) {
    const a = await open(390, 844, {saved});
    assert.match(await a.text('#turn'), /Trận mới/);
    await a.done();
  }
  const a = await open(390, 844, {init: () => { Object.defineProperty(window, 'localStorage', {get() { throw new Error('cấm'); }}); }});
  await a.add('lee sin');
  assert.equal((await a.row('us'))[0], 'Lee Sin');
  await a.done();
});

test('file dựng ra tự chứa đủ mọi thứ, không gọi ra ngoài, nhẹ hơn 2,5 MB', () => {
  const page = fs.readFileSync(new URL(url), 'utf8');
  assert.ok(Buffer.byteLength(page) < 2_500_000);
  assert.doesNotMatch(page, /var\(--(faces|posters|icons)\)|--\w+:url\(data:/, 'ảnh lớn đặt trong biến CSS làm mỗi lần chạm chậm hẳn');
  assert.match(page, /default-src 'none'/);
  assert.doesNotMatch(page, /src="https?:|url\(https?:|fetch\(|XMLHttpRequest|WebSocket/);
});
});

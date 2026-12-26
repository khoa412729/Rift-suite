// Thử bản dùng với AI bằng trình duyệt thật, Claude là bản giả: NODE_PATH=$(npm root -g) node --test app/tests/ai.browser.mjs
import test, {before, after, describe} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {buildPage} from '../build.mjs';
import {fakeClaude} from './fake-claude.mjs';

const require = createRequire(import.meta.url);
const {chromium} = (() => { try { return require('playwright'); } catch { return require('playwright-core'); } })();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rift-ai-')), file = path.join(dir, 'index.html');
let browser;
before(async () => { fs.writeFileSync(file, buildPage({ai: true})); browser = await chromium.launch(process.env.BROWSER_CHANNEL ? {channel: process.env.BROWSER_CHANNEL} : {}); });
after(async () => { await browser.close(); fs.rmSync(dir, {recursive: true, force: true}); });

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const shot = {name: 'cam-chon.png', mimeType: 'image/png', buffer: PNG};
async function open(opt = {}, width = 390, height = 844) {
  const context = await browser.newContext({viewport: {width, height}, hasTouch: width < 700});
  await context.addInitScript(fakeClaude, opt);
  const page = await context.newPage(), bad = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => bad.push(e.message));
  page.on('console', m => m.type() === 'error' && bad.push(m.text()));
  page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) bad.push(`gọi mạng ${r.url()}`); });
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => { window.pad = x => x.closest('#tabs,#stages,.strip') ? -1 : 4; });
  const a = {
    page, text: s => page.innerText(s), calls: () => page.evaluate(() => calls),
    row: side => page.$$eval(`#${side} .tile`, l => l.map(x => x.dataset.name ?? null)),
    read: async () => { await page.setInputFiles('#shot', shot); await page.waitForSelector('#us .tile.full'); },
    stage: s => page.click(`#stages [data-stage=${s}]`), step: s => page.click(`#steps [data-step=${s}]`), next: () => page.click('#tabs .next'), grid: () => page.click('[data-do=grid] >> visible=true'), shut: () => page.click('#grid [data-do=shut]'),
    go: async p => { if (!await page.isVisible(`#tabs [data-page=${p}]`)) await a.stage('ready'); await page.click(`#tabs [data-page=${p}]`); },
    pick: name => page.click(`#grid-list [data-put="${name}"]`),
    fits: () => page.evaluate(() => ({
      over: Math.max(0, document.documentElement.scrollWidth - innerWidth),
      small: [...document.querySelectorAll('dialog[open] button,dialog[open] input,body:not(:has(dialog[open])) button,.btn')].filter(x => x.offsetParent && (x.offsetHeight < 40 || x.offsetWidth < 40)).map(x => x.textContent || x.id),
      cut: [...document.querySelectorAll('main *')].filter(x => x.offsetParent && !x.classList.contains('vh') && !x.closest('.wide') && x.getBoundingClientRect().right > innerWidth + 1).map(x => x.className || x.tagName),
      spill: [...document.querySelectorAll('button,.btn')].filter(x => x.offsetParent && !x.closest('.tile,#grid-list') && !x.classList.contains('tile') && [...x.childNodes].some(n => { const r = document.createRange(); r.selectNodeContents(n); const a = r.getBoundingClientRect(), b = x.getBoundingClientRect(); return n.textContent.trim() && a.width && (a.right > b.right - pad(x) || a.left < b.left + pad(x)); })).map(x => x.textContent),
    })),
    done: async () => { assert.deepEqual(bad, []); await context.close(); },
  };
  return a;
}
const FITS = {over: 0, small: [], cut: [], spill: []};

describe('bản dùng với AI', {concurrency: 4}, () => {
test('ô gõ luôn có sẵn ở bước cấm và bước chọn: nhập được tướng không nằm trong gợi ý, gõ liên tiếp không phải chạm lại', async () => {
  for (const [w, h] of [[360, 616], [1280, 800]]) {
    const a = await open({}, w, h), focus = () => a.page.evaluate(() => document.activeElement.id);
    await a.stage('ban');
    assert.equal(await a.page.isVisible('#qb'), true);
    const top = () => a.page.$eval('#ban-side', x => Math.round(x.getBoundingClientRect().top)), was = await top();
    await a.page.click('#qb');
    await a.page.keyboard.type('blitz');
    assert.equal(await a.text('#found-ban button'), 'Blitzcrank');
    assert.ok(await a.page.$$eval('#ban-side button', l => l.every(x => { const r = document.createRange(); r.selectNodeContents(x); return new Set([...r.getClientRects()].map(q => Math.round(q.top))).size === 1; })), 'tên từng bên nằm gọn một dòng');
    await a.page.click('#found-ban button');
    assert.match(await a.text('#ban .yours'), /Bạn cấm\s+Blitzcrank/);
    assert.equal(await top(), was, 'cấm xong thì hàng nút chọn bên không nhảy chỗ');
    await a.page.click('[data-banfor=enemies]');
    assert.equal(await focus(), 'qb');
    for (const n of ['zed', 'yone']) { await a.page.keyboard.type(n); await a.page.keyboard.press('Enter'); }
    assert.match(await a.text('#ban-side'), /Đội địch 2\/5/);
    await a.stage('pick');
    assert.equal(await a.page.isVisible('#q'), true);
    await a.page.click('#q');
    await a.page.keyboard.type('singed');
    await a.page.click('#found button');
    assert.equal((await a.row('us'))[0], 'Singed');
    assert.equal(await focus(), 'q', 'gõ tiếp được ngay');
    await a.page.keyboard.type('ahri');
    await a.page.keyboard.press('Enter');
    assert.equal((await a.row('them'))[0], 'Ahri');
    const at = await a.page.evaluate(() => ['#q', '#find [data-do=grid]', '#find #shot-label'].map(s => document.querySelector(s).getBoundingClientRect()).map(r => ({top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width})));
    if (w < 700) assert.ok(at[0].width >= w - 32 && at[1].top >= at[0].bottom && at[1].top - at[0].bottom <= 12 && at[2].bottom <= h, 'ô gõ dài hết hàng, hai cách nhập còn lại nằm ngay dưới');
    else assert.ok(at[0].width >= 320 && at[1].left > at[0].right && at[2].left > at[1].right && at[2].top < at[0].bottom, 'màn rộng thì ba cách nhập nằm trên một hàng');
    assert.deepEqual([await a.text('#find [data-do=grid]'), await a.text('#shot-label')], ['Tất cả tướng', 'Đọc ảnh'], 'nút phải nói rõ bấm vào sẽ thấy gì');
    await a.done();
  }
});

test('chạm là đủ: chọn mười tướng bằng lưới, không phải gõ, lưới tự sang lượt kế tiếp rồi đóng khi đủ', async () => {
  const a = await open();
  await a.stage('pick');
  await a.grid();
  assert.match(await a.text('#grid-title'), /Tướng bạn chọn/i);
  assert.notEqual(await a.page.evaluate(() => document.activeElement.tagName), 'INPUT', 'không tự bật bàn phím');
  const all = ['Rammus', 'Ahri', 'Ziggs', 'Garen', 'Orianna', "Kha'Zix", 'Thresh', 'Jinx', 'Lulu', 'Mordekaiser'];
  await a.pick(all[0]);
  assert.match(await a.text('#grid-title'), /địch chọn ở lượt 2/i);
  assert.equal(await a.page.isDisabled('#grid-list [data-put="Rammus"]'), true);
  for (const n of all.slice(1)) await a.pick(n);
  assert.equal(await a.page.isVisible('#grid'), false);
  assert.deepEqual((await a.row('us')).filter(Boolean).sort(), ['Garen', 'Jinx', 'Lulu', 'Orianna', 'Rammus']);
  assert.equal((await a.calls()).length, 0, 'chưa bấm thì chưa gọi Claude');
  await a.done();
});

test('chạm vào ô thì mở lưới cho đúng ô đó, lọc theo vị trí và tìm theo tên được', async () => {
  const a = await open();
  await a.stage('pick');
  await a.page.click('#them .tile:nth-child(3)');
  assert.match(await a.text('#grid-title'), /địch chọn ở lượt/i);
  const many = await a.page.$$eval('#grid-list button', l => l.length);
  assert.ok(many > 140);
  await a.page.click('#grid-lanes [data-filter=support]');
  assert.ok(await a.page.$$eval('#grid-list button', l => l.length) < many);
  await a.page.fill('#grid-q', 'mf');
  await a.page.click('#grid-list button');
  assert.equal((await a.row('them'))[2], 'Miss Fortune');
  await a.shut();
  await a.done();
});

test('cấm bằng lưới: bạn chọn một tướng là xong; ghi cho đồng đội đủ bốn thì tự sang đội địch', async () => {
  const a = await open();
  await a.stage('ban');
  await a.grid();
  assert.match(await a.text('#grid-title'), /Bạn cấm/i);
  await a.page.click('#grid-list [data-putban="Lux"]');
  assert.equal(await a.page.isVisible('#grid'), false);
  assert.match(await a.text('#ban .yours'), /Bạn cấm\s+Lux/);
  await a.page.click('[data-banfor=allies]');
  assert.equal(await a.page.locator('#ban [data-ai=ban]').count(), 0, 'phần ghi lại không có gợi ý');
  await a.grid();
  for (const n of ['Zed', 'Yasuo', 'Yone', 'Vayne']) await a.page.click(`#grid-list [data-putban="${n}"]`);
  assert.match(await a.text('#grid-title'), /Đội địch cấm/i);
  await a.shut();
  assert.match(await a.text('#ban-side'), /Đồng đội 4\/4/);
  await a.done();
});

test('gửi ảnh: điền đủ hai đội, đánh dấu tướng chưa chắc chắn, chuyển sang bước chọn', async () => {
  const a = await open();
  await a.read();
  assert.deepEqual(await a.row('us'), ['Garen', 'Rammus', 'Orianna', 'Jinx', 'Lulu']);
  assert.deepEqual(await a.row('them'), ['Mordekaiser', "Kha'Zix", 'Ahri', 'Ziggs', 'Thresh']);
  assert.match(await a.text('#ai-note'), /Đã điền 12 tướng.*Chưa chắc chắn: Ziggs/s);
  assert.equal(await a.page.$$eval('#ai-note .bad', l => l.length), 0, 'đọc được ảnh thì không báo như lỗi');
  assert.deepEqual(await a.page.$$eval('.tile.unsure', l => l.map(x => x.dataset.name)), ['Ziggs']);
  await a.page.click('#them .tile:nth-child(4)');
  await a.page.click('#chosen [data-do=replace]');
  await a.pick('Ezreal');
  assert.equal(await a.text('#ai-note'), '', 'sửa xong tướng chưa chắc chắn thì hết nhắc');
  const [call] = await a.calls();
  assert.deepEqual([call.kind, call.images, call.cache, call.tier], ['read', 1, false, null]);
  await a.done();
});

test('phân tích: một chạm ra đủ ba trang, nội dung của AI thay bản tính sẵn', async () => {
  const a = await open();
  await a.read();
  assert.match(await a.text('#tabs .next'), /^Phân tích bằng AI$/i);
  await a.next();
  await a.page.waitForSelector('#brief .ai-foot');
  const brief = await a.text('#brief');
  assert.match(brief, /Giữ Jinx sống sót/);
  assert.match(brief, /Đề phòng/i);
  await a.go('build');
  assert.deepEqual(await a.page.$$eval('#build .items span', l => l.map(x => x.textContent)), ['Áo Choàng Hắc Quang', 'Giày Thủy Ngân', 'Giáp Thiên Nhiên', 'Giáp Gai', 'Vòng Sắt Cổ Tự', 'Chiến Giáp Rực Đỏ']);
  assert.equal(await a.page.isVisible('#build .issue'), false);
  await a.step('swaps');
  assert.match(await a.text('#build .swaps'), /Khiên Băng Randuin thay Chiến Giáp Rực Đỏ/);
  await a.step('runes');
  assert.match(await a.text('#build'), /Trừng Phạt/);
  await a.go('plan');
  assert.match(await a.text('#plan .phases'), /Dọn đủ sáu bãi/);
  await a.step('foes');
  assert.equal(await a.page.$$eval('#plan .threats li', l => l.length), 5);
  await a.step('map');
  assert.match(await a.text('#plan .when'), /Phút 6[\s\S]*Tranh Rồng cùng Jinx[\s\S]*Cắm mắt[\s\S]*phía Rồng/);
  await a.step('cases');
  assert.match(await a.text('#plan'), /Xâm nhập rừng Kha'Zix cùng Lulu[\s\S]*Trái Tim Khổng Thần/);
  assert.equal((await a.calls()).filter(c => c.kind === 'analysis').length, 1, 'một lần gọi cho cả ba trang');
  await a.page.reload();
  await a.go('brief');
  assert.match(await a.text('#brief'), /Giữ Jinx sống sót/);
  await a.done();
});

test('trong lúc AI viết: vẫn có bản tính sẵn, phần nào xong hiện phần đó, dừng được', async () => {
  const a = await open({slow: 25});
  await a.read();
  await a.page.evaluate(() => { hold.stuck = true; });
  await a.next();
  await a.page.waitForSelector('#brief .aibar.on');
  assert.match(await a.text('#brief .brief'), /Đi rừng/i);
  await a.page.evaluate(() => { hold.stuck = false; hold.slow = 60; });
  await a.page.waitForFunction(() => document.querySelector('#brief')?.innerText.includes('Giữ Jinx sống sót'));
  assert.equal(await a.page.isVisible('#brief .aibar.on'), true);
  await a.page.click('#brief [data-ai=stop]');
  await a.page.waitForSelector('#brief [data-ai=analyse]');
  assert.doesNotMatch(await a.text('#brief'), /Giữ Jinx sống sót/);
  await a.done();
});

test('đội hình đổi thì không dùng phân tích cũ', async () => {
  const a = await open();
  await a.read();
  await a.next();
  await a.page.waitForSelector('#brief .ai-foot');
  await a.stage('pick');
  await a.page.click('#them .tile:nth-child(3)');
  await a.page.click('#chosen [data-do=replace]');
  await a.pick('Lux');
  await a.go('brief');
  assert.doesNotMatch(await a.text('#brief'), /Giữ Jinx sống sót/);
  assert.match(await a.text('#brief .aibar'), /Đội hình đã thay đổi/);
  await a.done();
});

test('hỏi AI nên chọn và nên cấm ai: thẻ chạm được, tướng không có thật bị loại', async () => {
  const a = await open();
  await a.stage('ban');
  await a.page.click('#ban [data-ai=ban]');
  await a.page.waitForSelector('#ban .aiby');
  assert.deepEqual(await a.page.$$eval('#ban .banpick h3, #ban .worst p:first-child b', l => l.map(x => x.textContent)), ['Zed', 'Nocturne', 'Master Yi']);
  assert.match((await a.calls())[0].input, /chỉ được cấm một tướng/);
  await a.page.click('#ban .banpick .go');
  await a.page.waitForSelector('#ban .yours');
  assert.equal(await a.page.locator('#ban-body [data-ai]').count(), 0);
  await a.stage('pick');
  await a.page.click('#advice [data-ai=pick]');
  await a.page.waitForSelector('#advice .aiby');
  assert.deepEqual(await a.page.$$eval('.card h3', l => l.map(x => x.textContent)), ['Rammus', 'Vi', 'Amumu']);
  assert.match(await a.text('#advice .avoid'), /Không nên chọn Evelynn/);
  assert.ok((await a.calls()).at(-1).input.includes('Đã cấm: Zed'));
  await a.page.click('.card [data-take=Vi].go');
  assert.equal((await a.row('us'))[0], 'Vi');
  await a.done();
});

test('hỏi thêm: chạm câu có sẵn, giữ lại câu trả lời, câu sau nhớ câu trước; gõ và kèm ảnh cũng được', async () => {
  const a = await open();
  await a.read();
  await a.go('ask');
  const first = await a.text('#ask-chips button:first-child');
  await a.page.click('#ask-chips button:first-child');
  await a.page.waitForSelector('#ask-top .qa');
  assert.equal(await a.text('#ask-top .qa h2'), first);
  assert.match(await a.text('#ask-top .qa'), /Dây Chuyền Iron Solari/);
  assert.equal(await a.page.$$eval('#ask-top .thing .ic', l => l.length), 1);
  assert.doesNotMatch(await a.text('#ask-chips'), new RegExp(first.replace('?', '\\?')));
  await a.page.setInputFiles('#ask-shot', shot);
  await a.page.fill('#ask-q', '<b>Mua</b> gì bây giờ?');
  await a.page.click('#ask-form .go');
  await a.page.waitForSelector('#ask-list .qa');
  assert.equal(await a.text('#ask-top .qa h2'), '<b>Mua</b> gì bây giờ?');
  assert.equal(await a.text('#ask-list .qa h2'), first, 'câu trước còn ở dưới');
  const last = (await a.calls()).at(-1);
  assert.equal(last.images, 1);
  assert.ok(last.input.includes(first), 'gửi kèm câu trước');
  await a.done();
});

test('Claude hỏng hoặc hết hạn mức: báo rõ, vẫn dùng được bản tính sẵn, bấm thử lại được', async () => {
  const a = await open({fail: {analysis: {code: 'rate_limited', reason: 'usage_limit'}, read: null}});
  await a.read();
  await a.next();
  await a.page.waitForSelector('#brief .aibar.bad');
  assert.match(await a.text('#brief .aibar'), /hết hạn mức/);
  assert.match(await a.text('#brief .brief'), /Giao tranh/i);
  assert.equal((await a.calls()).filter(c => c.kind === 'analysis').length, 1, 'không tự gọi lại');
  await a.page.evaluate(() => { hold.fail = {}; });
  await a.page.click('#brief .aibar button');
  await a.page.waitForSelector('#brief .ai-foot');
  await a.done();
});

test('không được phép hoặc không có Claude: tắt phần AI, phần còn lại của Strat vẫn chạy', async () => {
  for (const opt of [{missing: true}, {fail: {pick: {code: 'not_granted'}}}]) {
    const a = await open(opt);
    await a.stage('pick');
    if (!opt.missing) await a.page.click('#advice [data-ai=pick]');
    await a.page.waitForSelector('#advice .ai-off');
    assert.equal(await a.page.$$eval('.ai-off', l => l.filter(x => x.offsetParent).length), 1, 'chỉ báo một lần');
    assert.equal(await a.page.isVisible('#shot-label'), false);
    assert.ok(await a.page.$$eval('.card', l => l.length) >= 3);
    await a.page.click('.card .go');
    await a.go('build');
    assert.equal(await a.page.$$eval('#build .items li', l => l.length), 6);
    await a.go('ask');
    assert.equal(await a.page.isVisible('#ask-form'), false);
    await a.done();
  }
});

test('ảnh không có tướng nào hoặc câu trả lời sai dạng: giữ nguyên trận và báo lại', async () => {
  const a = await open({reading: {allies: [], enemies: []}});
  await a.page.setInputFiles('#shot', shot);
  await a.page.waitForSelector('#ai-note .bad');
  assert.match(await a.text('#ai-note'), /Không nhận ra đội hình/);
  assert.equal(await a.page.isVisible('#setup'), true);
  await a.done();
});

for (const [w, h] of [[360, 616], [393, 727], [720, 900], [1280, 800], [802, 293]]) test(`rộng ${w}: trang nào cũng vừa màn hình, nút đủ to`, async () => {
  const a = await open({}, w, h), check = async at => assert.deepEqual({at, ...await a.fits()}, {at, ...FITS});
  await check('thiết lập');
  await a.stage('ban');
  await check('cấm');
  await a.stage('pick');
  await check('chọn, chưa có tướng');
  await a.read();
  await check('chọn');
  await a.next();
  await a.page.waitForSelector('#brief .ai-foot');
  await check('trước trận');
  for (const [p, steps] of [['build', ['items', 'runes', 'swaps']], ['plan', ['phases', 'foes', 'teams', 'map', 'cases']]]) { await a.go(p); for (const s of steps) { await a.step(s); await check(`${p} ${s}`); } }
  await a.go('ask');
  await a.page.click('#ask-chips button:first-child');
  await a.page.waitForSelector('#ask-top .qa');
  await check('hỏi');
  assert.equal(await a.page.evaluate(() => { const r = document.querySelector('#ask-top .a').getBoundingClientRect(); return r.top >= 0 && r.top + 40 <= innerHeight - (innerWidth < 1000 && innerHeight > 500 ? 64 : 0); }), true, 'thấy câu trả lời mà không phải cuộn');
  await a.stage('pick');
  await a.page.click('#them .tile:nth-child(1)');
  await a.page.click('#chosen [data-do=replace]');
  await check('lưới');
  await a.done();
});

test('chữ của AI luôn là chữ, không thành mã trang', async () => {
  const a = await open({reading: {allies: [{name: '<img src=x onerror=alert(1)>'}, {name: 'Rammus'}], enemies: ['Ahri'], bans: {}}});
  await a.page.setInputFiles('#shot', shot);
  await a.page.waitForSelector('#us .tile.full');
  assert.equal(await a.page.$$eval('#ai-note img', l => l.length), 0);
  assert.match(await a.text('#ai-note'), /<img/);
  await a.done();
});
});

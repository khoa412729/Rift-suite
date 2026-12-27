// Thử bản dùng với AI bằng trình duyệt thật, Claude là bản giả: NODE_PATH=$(npm root -g) node --test app/tests/ai.browser.mjs
import test, {before, after, describe} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildPage} from '../build.mjs';
import {fakeClaude} from './fake-claude.mjs';
import {launch, openPage} from './browser.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rift-ai-')), file = path.join(dir, 'index.html');
let browser;
before(async () => { fs.writeFileSync(file, buildPage({ai: true})); browser = await launch(); });
after(async () => { await browser.close(); fs.rmSync(dir, {recursive: true, force: true}); });

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const shot = {name: 'cam-chon.png', mimeType: 'image/png', buffer: PNG};
/** Trang mở trong claude.ai giả. `read` gửi ảnh đội hình mười tướng, bạn là Rammus ở lượt B2. */
async function open(opt = {}, width = 390, height = 844) {
  const a = await openPage(browser, pathToFileURL(file).href, {width, height, init: fakeClaude, arg: opt}), {page} = a;
  return Object.assign(a, {
    calls: kind => page.evaluate(k => calls.filter(c => !k || c.kind === k), kind),
    read: async () => { await a.setup(); await page.setInputFiles('#shot', shot); await page.waitForSelector('#ai-note'); },
    analyse: async () => { await a.read(); await a.next(); await page.waitForSelector('#deep-read .ai-text'); },
    side: async x => Object.entries(await a.slots()).filter(([id]) => id[0] === x).sort().map(([, n]) => n),
  });
}

describe('bản dùng với AI', {concurrency: 4}, () => {
test('gõ tên, xem lưới tướng và đọc ảnh nằm cạnh nhau ở bước cấm và bước chọn; chưa bấm thì chưa gọi Claude', async () => {
  for (const [w, h] of [[360, 616], [1280, 800]]) {
    const a = await open({}, w, h);
    await a.setup(); await a.next();
    assert.deepEqual([await a.text('#find'), await a.text('.shot')], ['Tìm tướng', 'Đọc ảnh']);
    assert.ok(Math.abs((await a.box('#find')).top - (await a.box('.shot')).top) < 4, 'cùng một hàng');
    await a.page.click('#find');
    assert.equal(await a.text('dialog[open] h2'), 'Lượt cấm của bạn');
    assert.equal(await a.has('#champion-search'), true);
    assert.ok(await a.page.locator('[data-champion]').count() > 140, 'bên dưới ô gõ là đủ mọi tướng');
    await a.type('blitz');
    assert.equal(await a.text('#my-ban'), 'Blitzcrank');
    await a.next();
    await a.page.click('#find');
    await a.type('singed');
    assert.equal((await a.slots()).B1, 'Singed', 'ghi vào lượt kế tiếp');
    assert.equal((await a.calls()).length, 0);
    await a.done();
  }
});

test('gửi ảnh: ghi đủ hai đội, đánh dấu tướng chưa chắc chắn, chuyển sang bước chọn', async () => {
  const a = await open();
  await a.read();
  assert.equal(await a.page.getAttribute('.stages .on', 'data-stage'), 'pick');
  assert.deepEqual([await a.side('B'), await a.side('R')], [['Garen', 'Rammus', 'Orianna', 'Jinx', 'Lulu'], ['Mordekaiser', "Kha'Zix", 'Ahri', 'Ziggs', 'Thresh']]);
  assert.match(await a.text('#ai-note'), /Đã ghi 12 tướng từ ảnh.*Chưa chắc chắn: Ziggs/);
  assert.equal(await a.has('#ai-note.bad'), false, 'đọc được ảnh thì không báo như lỗi');
  assert.deepEqual(await a.page.$$eval('.unsure strong', l => l.map(x => x.textContent)), ['Ziggs']);
  await a.pick('R4', 'ezreal');
  assert.equal(await a.page.locator('.unsure').count(), 0, 'sửa xong thì hết đánh dấu');
  const [call] = await a.calls();
  assert.deepEqual([call.kind, call.images, call.cache, call.tier], ['read', 1, false, null]);
  await a.done();
});

// Màn hình tải trận: đủ mười tướng, không ghi vị trí của ai.
const LOADING = {me: 'Jarvan IV', allies: ['Sion', 'Jarvan IV', 'Twisted Fate', "Kai'Sa", 'Swain'].map(name => ({name, lane: null})), enemies: ['Dr. Mundo', 'Viego', 'Yasuo', 'Jinx', 'Morgana'].map(name => ({name, lane: null}))};
test('gửi ảnh màn hình tải trận ngay ở trang đầu, chưa chọn gì: ra thẳng kế hoạch; tải lại trang vẫn còn', async () => {
  const a = await open({reading: LOADING}, 393, 727);
  await a.page.setInputFiles('#shot', shot);
  await a.page.waitForSelector('#ai-note');
  assert.equal(await a.page.getAttribute('.stages .on', 'data-stage'), 'ready');
  assert.match(await a.text('#ai-note'), /Đã ghi 10 tướng từ ảnh\. Tạm tính Jarvan IV của bạn đi Rừng; nếu sai, đổi vị trí ở bước Thiết lập\./);
  assert.match(await a.text('#map-side'), /Chưa rõ đội nào chọn trước/);
  await a.fits('mở thẳng kế hoạch');
  await a.stage('setup');
  assert.equal(await a.page.locator('.side-card.on').count(), 0, 'chưa biết bên thì không tô bên nào');
  await a.page.click('[data-side=second]');
  await a.stage('ready');
  assert.match(await a.text('#map-side'), /Bùa Đỏ của đội ta ở phía Baron/);
  await a.done();
});

test('ảnh không cho biết ai là bạn: hỏi một chạm rồi ra kế hoạch, không gọi AI lần nữa', async () => {
  for (const [w, h] of [[360, 616], [802, 293]]) {
    const a = await open({reading: {...LOADING, me: null}}, w, h);
    await a.page.setInputFiles('#shot', shot);
    await a.page.waitForSelector('.ai-who');
    assert.match(await a.text('#ai-note'), /Tướng nào là của bạn\?/);
    assert.deepEqual(await a.page.$$eval('.ai-who button', l => l.map(x => x.dataset.me)), LOADING.allies.map(x => x.name));
    await a.fits('hỏi tướng của bạn');
    await a.page.click('[data-me="Twisted Fate"]');
    await a.page.waitForSelector('.stages .on[data-stage=ready]');
    assert.match(await a.text('#ai-note'), /Twisted Fate của bạn đi Giữa/);
    assert.equal((await a.calls('read')).length, 1);
    await a.done();
  }
});

test('ảnh không có tướng nào: giữ nguyên trận và báo lại', async () => {
  const a = await open({reading: {allies: [], enemies: []}});
  await a.setup();
  await a.page.setInputFiles('#shot', shot);
  await a.page.waitForSelector('#ai-note.bad');
  assert.match(await a.text('#ai-note'), /Không nhận ra đội hình/);
  assert.equal(await a.page.getAttribute('.stages .on', 'data-stage'), 'setup');
  await a.done();
});

test('phân tích: một chạm ra đủ bốn phần, chiêu ghi theo bản tiếng Việt, mở lại vẫn còn', async () => {
  const a = await open();
  await a.read();
  assert.equal(await a.text('#stage-confirm'), 'Phân tích bằng AI');
  await a.next();
  await a.page.waitForSelector('#deep-read .ai-text');
  await a.page.waitForSelector('#analyse');
  assert.match(await a.text('#deep-read'), /Giữ Jinx sống sót.*Đi rừng.*Giữ chiêu 3 cho Kha'Zix/i);
  await a.page.click('#tab-ai-foes');
  assert.equal(await a.page.locator('#deep-read .pairs li').count(), 5);
  await a.page.click('#tab-ai-buy');
  assert.deepEqual(await a.page.$$eval('.ai-items strong', l => l.map(x => x.textContent)), ['Áo Choàng Hắc Quang', 'Giày Thủy Ngân', 'Giáp Thiên Nhiên', 'Giáp Gai', 'Vòng Sắt Cổ Tự', 'Chiến Giáp Rực Đỏ']);
  assert.equal(await a.has('#deep-read .note.bad'), false, 'bộ trang bị hợp lệ thì không cảnh báo');
  assert.match(await a.text('#deep-read .swaps'), /Khiên Băng Randuin thay Chiến Giáp Rực Đỏ/);
  await a.page.click('#tab-ai-map');
  assert.match(await a.text('#deep-read'), /Phút 6 Tranh Rồng cùng Jinx.*Cắm mắt/);
  assert.equal((await a.calls('analysis')).length, 1);
  assert.equal((await a.calls('analysis'))[0].cache, false);
  assert.ok(await a.has('#strategic-verdict'), 'kết quả tính từ dữ liệu vẫn đứng đầu');
  await a.page.reload();
  await a.page.waitForSelector('#deep-read .ai-text');
  assert.equal((await a.calls()).length, 0, 'mở lại thì không gọi lại');
  await a.done();
});

test('trong lúc AI viết: kế hoạch tính sẵn vẫn dùng được, phần nào xong hiện phần đó, dừng được', async () => {
  const a = await open({slow: 5});
  await a.read();
  await a.page.evaluate(() => { hold.stuck = true; });
  await a.next();
  await a.page.waitForSelector('#deep-read .spin');
  assert.equal(await a.page.locator('#adaptive-loadout [data-item]').count(), 6);
  await a.page.evaluate(() => { hold.stuck = false; hold.slow = 60; });
  await a.page.waitForFunction(() => document.querySelector('#deep-read').innerText.includes('Giữ Jinx sống sót'));
  assert.equal(await a.has('#deep-read .spin'), true);
  await a.page.click('#deep-read button:has-text("Dừng")');
  await a.page.waitForSelector('#analyse');
  assert.doesNotMatch(await a.text('#deep-read'), /Giữ Jinx sống sót/);
  await a.done();
});

test('đội hình đổi thì không dùng phân tích cũ', async () => {
  const a = await open();
  await a.analyse();
  await a.page.waitForSelector('#analyse');
  await a.stage('pick');
  await a.pick('R3', 'lux');
  assert.equal(await a.text('#stage-confirm'), 'Phân tích bằng AI');
  await a.stage('ready');
  assert.doesNotMatch(await a.text('#deep-read'), /Giữ Jinx sống sót/);
  assert.match(await a.text('#deep-read'), /Đội hình hoặc bên chọn đã thay đổi/);
  assert.equal((await a.calls('analysis')).length, 1, 'không tự phân tích lại');
  await a.done();
});

test('sửa bên chọn sau khi đọc ảnh: hai đội không đổi chỗ, phân tích cũ không còn dùng vì bản đồ đổi hướng', async () => {
  const a = await open();
  await a.analyse();
  await a.page.waitForSelector('#analyse');
  await a.stage('pick');
  const ours = await a.side('B'), theirs = await a.side('R');
  await a.stage('setup'); await a.page.click('[data-side="second"]');
  await a.stage('pick');
  assert.deepEqual([await a.side('R'), await a.side('B')], [ours, theirs]);
  await a.stage('ready');
  assert.match(await a.text('#deep-read'), /Đội hình hoặc bên chọn đã thay đổi/);
  await a.done();
});

test('hỏi AI nên cấm và nên chọn ai: chạm để dùng, tướng không có thật bị loại', async () => {
  const a = await open(), names = id => a.page.$$eval(`${id} .alts strong`, l => l.map(x => x.textContent));
  await a.setup(); await a.next();
  assert.ok(await a.has('#recommended-ban'), 'gợi ý tính từ dữ liệu có sẵn trước');
  await a.page.click('#ai-ban button');
  await a.page.waitForSelector('#ai-ban button:has-text("Hỏi lại AI")');
  assert.deepEqual(await names('#ai-ban'), ['Zed', 'Nocturne', 'Master Yi']);
  assert.match((await a.calls())[0].input, /chỉ được cấm một tướng/);
  await a.page.click('#ai-ban .alts button');
  assert.equal(await a.text('#my-ban'), 'Zed');
  assert.equal(await a.has('#ai-ban'), false, 'đã cấm thì thôi gợi ý');
  await a.next();
  await a.page.click('#ai-pick button:has-text("Hỏi AI")');
  await a.page.waitForSelector('#ai-pick button:has-text("Hỏi lại AI")');
  assert.deepEqual(await names('#ai-pick'), ['Rammus', 'Vi', 'Amumu']);
  assert.match(await a.text('#ai-pick'), /Không nên chọn Evelynn/);
  assert.ok((await a.calls('pick'))[0].input.includes('Đã cấm: Zed'));
  await a.page.click('#ai-pick [aria-label^="Chọn Vi"]');
  assert.equal((await a.slots()).B1, 'Vi');
  await a.done();
});

test('hỏi thêm: chạm câu có sẵn, giữ lại câu trả lời, câu sau nhớ câu trước; gõ và kèm ảnh cũng được', async () => {
  const a = await open();
  await a.read();
  await a.page.click('#ask-open');
  const first = await a.text('#ask-chips button:first-child');
  await a.page.click('#ask-chips button:first-child');
  await a.page.waitForSelector('#ask-last .qa');
  assert.equal(await a.text('#ask-last h3'), first);
  assert.match(await a.text('#ask-last'), /Dây Chuyền Iron Solari/);
  assert.equal(await a.page.locator('#ask-last .thing').count(), 1);
  assert.ok(!(await a.text('#ask-chips')).includes(first), 'câu đã hỏi không nằm trong danh sách nữa');
  await a.page.setInputFiles('#ask-shot', shot);
  await a.page.fill('#ask-q', '<b>Mua</b> gì bây giờ?');
  await a.page.click('#ask-form button[type=submit]');
  await a.page.waitForFunction(() => document.querySelector('#ask-last h3')?.textContent.startsWith('<b>'));
  assert.ok((await a.page.$$eval('#ask .qa h3', l => l.map(x => x.textContent))).includes(first), 'câu trước còn ở dưới');
  const last = (await a.calls()).at(-1);
  assert.equal(last.images, 1);
  assert.ok(last.input.includes(first), 'gửi kèm câu trước');
  await a.done();
});

test('hỏi AI ngay trong trận: gửi kèm tình hình vừa ghi, chưa chạm thì không gọi', async () => {
  const a = await open();
  await a.read(); await a.stage('live');
  const foe = await a.page.getAttribute('#now-do .foes:last-child [data-mark]', 'data-mark');
  await a.page.click(`#now-do [data-mark="${foe}"]`); await a.page.click(`#now-fight [data-mark="${foe}"]`);
  await a.fits('trong trận');
  assert.equal((await a.calls('ask')).length, 0);
  await a.page.click('#ask-live');
  await a.page.click('#ask-chips button:first-child');
  await a.page.waitForSelector('#ask-last .qa');
  const sent = (await a.calls('ask')).at(-1).input;
  assert.ok(sent.includes(`Đang mạnh nhất đội địch: ${foe}`) && sent.includes(`Vắng mặt: ${foe}`));
  await a.shut(); await a.stage('ready');
  await a.page.click('#ask-open');
  assert.doesNotMatch(await a.text('#ask-chips'), /Lúc này/, 'trước trận thì hỏi về kế hoạch');
  await a.done();
});

test('Claude hỏng hoặc hết hạn mức: báo rõ, kế hoạch tính sẵn vẫn dùng được, chạm để thử lại', async () => {
  const a = await open({fail: {analysis: {code: 'rate_limited', reason: 'usage_limit'}}});
  await a.read();
  await a.next();
  await a.page.waitForSelector('#deep-read .ai-bar.bad');
  assert.match(await a.text('#deep-read .ai-bar'), /hết hạn mức/);
  assert.ok(await a.has('#strategic-verdict'));
  assert.equal((await a.calls('analysis')).length, 1, 'không tự gọi lại');
  await a.page.evaluate(() => { hold.fail = {}; });
  await a.page.click('#deep-read .ai-bar button');
  await a.page.waitForSelector('#deep-read .ai-text');
  await a.done();
});

test('không được phép hoặc không có Claude: tắt phần AI, phần còn lại vẫn chạy', async () => {
  for (const opt of [{missing: true}, {fail: {pick: {code: 'not_granted'}}}]) {
    const a = await open(opt);
    if (opt.missing) { await a.page.waitForSelector('.ai-off'); assert.equal(await a.page.locator('.ai-off').count(), 1); }
    await a.setup(); await a.next(); await a.next();
    if (!opt.missing) await a.page.click('#ai-pick button');
    await a.page.waitForSelector('#shot', {state: 'detached'});
    assert.equal(await a.page.locator('.ai-ways, .ai-advice').count(), 0);
    await a.page.click('#pick-now');
    await a.pick('R1', 'jinx');
    assert.equal(await a.text('#stage-confirm'), 'Xem trước kế hoạch');
    await a.next();
    assert.equal(await a.page.locator('#adaptive-loadout [data-item]').count(), 6);
    assert.equal(await a.page.locator('.ai-off').count(), 1);
    assert.equal(await a.has('#analyse'), false);
    await a.done();
  }
});

for (const [w, h] of [[360, 616], [393, 727], [820, 1000], [1280, 800], [802, 293]]) test(`${w}×${h}: phần của AI ở bước nào cũng vừa màn hình, nút đủ to`, async () => {
  const a = await open({}, w, h);
  await a.setup(); await a.next();
  await a.fits('cấm');
  await a.page.click('#ai-ban button'); await a.page.waitForSelector('#ai-ban .alts');
  await a.fits('AI gợi ý cấm');
  await a.next();
  await a.page.click('#ai-pick button'); await a.page.waitForSelector('#ai-pick .alts');
  await a.fits('AI gợi ý chọn');
  await a.page.setInputFiles('#shot', shot); await a.page.waitForSelector('#ai-note');
  await a.fits('đã đọc ảnh');
  await a.next(); await a.page.waitForSelector('#deep-read .ai-text');
  for (const t of ['play', 'foes', 'buy', 'map']) { await a.page.click(`#tab-ai-${t}`); await a.fits(`phân tích ${t}`); }
  await a.page.click('#ask-open'); await a.page.waitForSelector('#ask');
  await a.fits('hỏi AI');
  await a.page.click('#ask-chips button:first-child'); await a.page.waitForSelector('#ask-last .qa');
  await a.fits('đã hỏi');
  const x = await a.box('#ask-last p');
  assert.ok(x.top >= 0 && x.top + 30 <= h, 'thấy câu trả lời mà không phải cuộn');
  await a.done();
});

test('chữ của AI luôn là chữ, không thành mã trang', async () => {
  const a = await open({reading: {allies: [{name: '<img src=x onerror=alert(1)>'}, {name: 'Rammus'}], enemies: ['Ahri'], bans: {}}});
  await a.read();
  assert.equal(await a.page.locator('#ai-note img').count(), 0);
  assert.match(await a.text('#ai-note'), /<img/);
  await a.done();
});
});

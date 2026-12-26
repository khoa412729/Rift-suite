// Phần dùng chung của hai bộ thử bằng trình duyệt: mở trang, thao tác như người chơi, đo bố cục.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const {chromium} = (() => { try { return require('playwright'); } catch { return require('playwright-core'); } })();
const CHANNEL = process.env.BROWSER_CHANNEL ? {channel: process.env.BROWSER_CHANNEL} : {};
export const launch = () => chromium.launch(CHANNEL);

// Phần còn nhìn thấy trên điện thoại thật, đã trừ thanh địa chỉ và thanh điều hướng của trình duyệt.
export const PHONES = [[393, 727], [390, 664], [360, 616]], SIDEWAYS = [[802, 293], [750, 342]];
/** Dò mọi thứ có thể làm người chơi khó đọc hoặc khó chạm trên màn đang mở. */
const measure = () => {
  const top = document.querySelector('dialog[open]') ?? document.body, shown = x => x.offsetParent !== null || x.closest('dialog[open]') === top && x.getClientRects().length > 0, name = x => (x.getAttribute('aria-label') || x.textContent || x.id || x.tagName).trim().slice(0, 40);
  // Dải vuốt ngang có chủ đích thì phần tử nằm ngoài mép là bình thường.
  const slides = x => { for (let p = x.parentElement; p && p !== top; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && !p.matches('.sheet-list, .box-in, .sheet-in')) return true; return false; };
  const tap = [...top.querySelectorAll('button, select, input:not(.sr), label.btn, textarea')].filter(shown);
  return {
    over: Math.max(0, document.documentElement.scrollWidth - innerWidth),
    cut: [...top.querySelectorAll('main *, .sheet-in *, .box-in *')].filter(x => shown(x) && !x.closest('.sr, svg, .pic') && !slides(x) && x.getBoundingClientRect().right > innerWidth + 1).map(x => x.className || x.tagName),
    small: tap.filter(x => !x.closest('.chip') && (x.offsetHeight < 36 || x.offsetWidth < 36)).map(name),
    noname: tap.filter(x => x.tagName === 'BUTTON' && !(x.getAttribute('aria-label') || x.textContent).trim()).length,
    // Chữ tràn ra ngoài nút của nó.
    spill: [...top.querySelectorAll('button, .btn')].filter(x => shown(x) && x.scrollWidth > x.clientWidth + 2).map(name),
  };
};
export const FITS = {over: 0, cut: [], small: [], noname: 0, spill: []};

/** `keep`: bài tự ghi đè bộ nhớ rồi tải lại trang nhiều lần thì chạy trong một hồ sơ riêng. Nhiều hồ sơ tạm mở cùng lúc trong một trình duyệt thì
 *  tệp HTML tải lại đôi khi gặp bộ nhớ trống (khoảng một phần năm số lần), khi đó bài sẽ thử nhầm trận trước. */
export async function openPage(browser, url, {width = 390, height = 844, state = null, store = {}, init = null, arg, motion = false, keep = false} = {}) {
  const look = {viewport: {width, height}, hasTouch: width < 900, permissions: [], reducedMotion: motion ? 'no-preference' : 'reduce'}, context = keep ? await chromium.launchPersistentContext('', {...CHANNEL, ...look}) : await browser.newContext(look);
  // Bài hỏng giữa chừng thì hồ sơ riêng vẫn phải đóng cùng trình duyệt chung, nếu không tiến trình không kết thúc.
  if (keep) browser.once('disconnected', () => context.close().catch(() => {}));
  const saved = {...store, ...state ? {'rift-suite-tran': JSON.stringify({at: Date.now(), ...state})} : {}};
  if (init) await context.addInitScript(init, arg);
  const page = await context.newPage(), bad = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => bad.push(e.message));
  page.on('console', m => m.type() === 'error' && bad.push(m.text()));
  page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) bad.push(`gọi mạng ${r.url()}`); });
  // Gieo dữ liệu đúng một lần rồi gỡ script, để lần tải lại chỉ thấy những gì app đã lưu.
  const cdp = await context.newCDPSession(page); await cdp.send('Page.enable');
  const {identifier} = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {source: `try { for (const [k, x] of Object.entries(${JSON.stringify(saved)})) localStorage.setItem(k, x); } catch { /* trình duyệt chặn lưu */ }`});
  await page.goto(url);
  await cdp.send('Page.removeScriptToEvaluateOnNewDocument', {identifier}); await cdp.detach();
  await page.waitForSelector('#main .stage');
  const a = {
    page, context,
    text: async sel => (await page.innerText(sel)).replace(/\s+/g, ' ').trim(),
    has: sel => page.locator(sel).first().isVisible(),
    stage: async s => { await page.click(`[data-stage=${s}]`); await page.waitForSelector(`.stages .on[data-stage=${s}]`); await a.still(); },
    /** Chờ trang vẽ xong và ngừng cuộn. */
    still: () => page.evaluate(() => new Promise(done => { let y = -1, n = 0; const look = () => { n = scrollY === y ? n + 1 : 0; y = scrollY; n > 5 ? done() : requestAnimationFrame(look); }; look(); })),
    next: () => page.click('#stage-confirm'),
    menu: async id => { await page.click('#menu-button'); await page.click(`[data-menu=${id}]`); await page.waitForSelector(id === 'new' || id === 'reset' ? '.toast' : 'dialog[open]'); },
    setup: async ({side = 'first', order = 1, role = 'jungle'} = {}) => { await page.click(`[data-side=${side}]`); await page.click(`[data-order="${order}"]`); await page.click(`[data-role=${role}]`); },
    // Gõ tên vào bảng chọn đang mở rồi bấm Enter.
    type: async name => { await page.fill('#champion-search', name); await page.press('#champion-search', 'Enter'); },
    shut: async () => { if (await page.isVisible('dialog[open]')) { await page.click('dialog[open] [aria-label="Đóng"]'); await page.waitForSelector('dialog[open]', {state: 'detached'}); } },
    ban: async (side, ...names) => { const i = await page.$$eval(`[data-ban^=${side}]`, l => l.findIndex(x => !x.classList.contains('filled'))); await page.click(`[data-ban=${side}-${i}]`); for (const n of names) await a.type(n); await a.shut(); },
    pick: async (slot, name) => { await page.click(`[data-slot=${slot}] .slot-main`); await a.type(name); await a.shut(); },
    slots: () => page.$$eval('[data-slot]', l => Object.fromEntries(l.map(x => [x.dataset.slot, x.classList.contains('filled') ? x.querySelector('strong').textContent : null]))),
    /** Mở hết các phần đang gập ở bước này. */
    unfold: () => page.evaluate(() => new Promise(done => { document.querySelectorAll('#main button[aria-expanded=false]:not([aria-haspopup], [data-item])').forEach(x => x.click()); setTimeout(done, 50); })),
    fits: async at => assert.deepEqual({at, ...await page.evaluate(measure)}, {at, ...FITS}),
    box: sel => page.locator(sel).first().evaluate(n => { const r = n.getBoundingClientRect(); return {top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height}; }),
    /** Chạm vào phần tử có trúng chính nó không: vừa kiểm tra còn trong màn hình, vừa kiểm tra không bị thứ khác che. */
    hit: sel => page.locator(sel).first().evaluate(n => { const r = n.getBoundingClientRect(); return [[.5, .5], [.1, .25], [.9, .75]].every(([x, y]) => n.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height * y))); }),
    /** Mép trên của thanh dưới cùng đang hiện, hoặc đáy màn hình. */
    floor: () => page.evaluate(() => { const b = [...document.querySelectorAll('.bar, .jump')].find(x => x.getClientRects().length && getComputedStyle(x).position === 'fixed'); return b ? b.getBoundingClientRect().top : innerHeight; }),
    done: async () => { assert.deepEqual(bad, []); await context.close(); },
  };
  return a;
}

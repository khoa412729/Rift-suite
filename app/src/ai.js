// Phần dùng với AI, chỉ có trong bản mở trên claude.ai: gọi Claude rồi đưa câu trả lời vào đúng các trang của Strategist.
// Chữ gửi đi và cách đọc câu trả lời nằm ở ask.js. AI chưa viết xong hoặc không dùng được thì trang vẫn hiện bản tính từ dữ liệu.
import {LANES} from './base.js';
import {MAX_BANS, bansOf, banFull, isEmpty, search} from './draft.js';
import {makeBuild} from './build.js';
import {makePlan} from './play.js';
import {LANE, esc, edge, hero, readyBox, beatBar} from './view.js';
import {analysisPrompt, picksPrompt, askTurns, readPrompt, parse, goodOf, nameOf, itemsOf, readBuild, readPicks, applyReading, matchKey, questions, failure, tidy} from './ask.js';

const KEY = 'rift-suite-ai', WAIT = 'Đang suy nghĩ…';
const WHO = {me: 'Bạn', allies: 'Đồng đội', enemies: 'Đội địch'};
const btn = (attrs, text, cls = 'quiet') => `<button type="button" class="${cls}" ${attrs}>${text}</button>`;
const CAMERA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>', GRID = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>';

export function mount(app) {
  const {$, art, store, say, draw, now} = app, el = (html, where, how = 'beforeend') => where.insertAdjacentHTML(how, html);
  // Chỗ riêng của bản này: đọc ảnh, lưới tướng, lời báo, trang hỏi thêm.
  el(`<div class="tools" id="tools"><button type="button" class="quiet" id="grid-open" data-ai="grid">${GRID}<span>Tất cả tướng</span></button><label class="btn quiet" id="shot-label">${CAMERA}<span>Đọc ảnh màn hình</span><input type="file" id="shot" class="vh" accept="image/*"></label></div><div id="ai-note" role="status"></div>`, $('turn'), 'afterend');
  el('<button type="button" data-page="ask"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11h-8l-5 4v-4H4zM8 9h8M8 12h5"/></svg>Hỏi AI</button>', $('tabs').querySelector('[data-page=data]'), 'beforebegin');
  el(`<main id="ask" class="page ask" hidden><h1>Hỏi thêm về trận này</h1><p id="ask-off" class="ai-off" hidden></p><div id="ask-body"><p class="lead" id="ask-lead"></p><article id="ask-now" class="qa" hidden><div class="top"><h2></h2>${btn('data-ai="stop" data-kind="ask"', 'Dừng')}</div><div class="a" aria-live="polite"></div></article><div id="ask-top"></div><div class="asks" id="ask-chips" role="group" aria-label="Câu hỏi có sẵn"></div>
    <form id="ask-form"><label class="btn quiet" id="ask-shot-label" aria-label="Kèm ảnh">${CAMERA}<input type="file" id="ask-shot" class="vh" accept="image/*"></label><input id="ask-q" type="text" placeholder="Câu hỏi khác" aria-label="Câu hỏi khác" autocomplete="off" enterkeyhint="send" maxlength="500"><button type="submit" class="go">Hỏi</button></form><p id="ask-file" class="file" hidden></p><div id="ask-list"></div></div></main>`, $('plan'), 'afterend');
  el(`<dialog id="grid" aria-labelledby="grid-title"><div class="gridhead"><h2 id="grid-title" tabindex="-1"></h2>${btn('data-ai="close"', 'Xong')}</div><div id="grid-side" class="chips strong" role="group" aria-label="Thêm vào"></div>
    <div class="gridfind"><input id="grid-q" type="text" placeholder="Tìm theo tên" aria-label="Tìm theo tên" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><div id="grid-lanes" class="chips" role="group" aria-label="Lọc theo vị trí"></div></div><div id="grid-list" role="group" aria-label="Tướng"></div></dialog>`, document.body);
  const onward = $('onward').textContent, dlg = $('grid');

  let sample, off = null, canShow = false, note = null, unsure = new Set(), file = null, kind = 'pick', filter = null, aimed = null;
  const jobs = {}, mem = remember(store.get(KEY));
  function remember(text) {
    let o; try { o = JSON.parse(text); } catch { o = null; }
    const part = x => x && typeof x.key === 'string' && typeof x.text === 'string' ? {key: x.key, text: x.text} : null;
    return {analysis: part(o?.analysis), pick: part(o?.pick), ban: part(o?.ban), asked: (Array.isArray(o?.asked) ? o.asked : []).filter(x => x && [x.key, x.q, x.a].every(s => typeof s === 'string')).slice(-20)};
  }
  const save = () => store.set(KEY, mem);

  const link = (async () => {
    let s = null;
    try { s = await globalThis.claude?.use?.('sample') ?? null; } catch { s = null; }
    sample = s;
    if (!s) off = 'AI chỉ hoạt động khi mở trang này trong Claude. Các gợi ý bên dưới vẫn được tính từ dữ liệu.';
    else { const {images} = await s.limits().catch(() => null) ?? {}; canShow = Boolean(images); for (const id of ['shot', 'ask-shot']) if (images?.mediaTypes?.length) $(id).accept = images.mediaTypes.join(','); }
    draw();
  })();

  /** Gọi Claude một lần. Mỗi loại việc chỉ có một lượt đang chạy; lượt mới thay lượt cũ. Không tự gọi lại khi hỏng. */
  async function run(what, key, input, {json = false, images, ...more} = {}) {
    jobs[what]?.ctl.abort();
    const job = jobs[what] = {key, ctl: new AbortController(), text: '', error: null, ...more}, mine = () => jobs[what] === job;
    draw();
    try {
      await link;
      if (!mine()) return null;
      if (!sample) throw {code: 'capability_disabled'};
      const opt = {cache: false, signal: job.ctl.signal, onText: ({text}) => { if (mine()) { job.text = text; paint(); } }, ...images ? {images} : {}};
      const got = json ? await sample.json(input, opt) : await sample(input, opt);
      if (!mine()) return null;
      delete jobs[what];
      return {got, cut: !json && got.truncated};
    } catch (e) {
      if (!mine()) return null;
      const why = failure(e);
      if (!why) delete jobs[what]; else if (why.off) { off = why.text; for (const k of Object.keys(jobs)) delete jobs[k]; } else { job.error = why.text; job.text = ''; }
      draw();
      return null;
    }
  }
  const stop = what => { const job = jobs[what]; if (!job) return; delete jobs[what]; job.ctl.abort(); draw(); };
  const busy = what => Boolean(jobs[what]) && !jobs[what].error;

  // ---- Chữ của AI thành hình
  const good = (data, name) => { const g = goodOf(data, name); return g ? `<b class="thing">${art.icon(g.key)}${esc(g.vn)}</b>` : `<b>${esc(name)}</b>`; };
  const rich = (data, s) => s.split(/(\[\[[^\]]+\]\])/).map(x => { const n = x.match(/^\[\[(.+)\]\]$/)?.[1]; return n ? good(data, n) : esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }).join('');
  const lines = (data, rows) => (rows ?? []).map(c => `<p>${rich(data, c.join(': '))}</p>`).join('');
  function answer(data, text) {
    let html = '', inList = false;
    for (const raw of text.split('\n')) {
      const line = raw.trim().replace(/^#{1,4}\s+/, ''), item = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/)?.[1];
      if (Boolean(item) !== inList && (item || line)) { html += item ? '<ul>' : '</ul>'; inList = Boolean(item); }
      if (line) html += item ? `<li>${rich(data, item)}</li>` : `<p>${rich(data, line)}</p>`;
    }
    return html + (inList ? '</ul>' : '');
  }
  const foot = `<div class="ai-foot"><p>Nội dung do AI viết dựa trên dữ liệu của Rift Suite, có thể chưa chính xác.</p><div class="row">${btn('data-ai="analyse"', 'Phân tích lại')}${btn('data-ai="copy"', 'Sao chép')}</div></div>`;

  /** Nội dung AI viết cho một bước của một trang; chưa viết tới phần đó thì trả về null. */
  function part(page, step, {data, opt}, s, p) {
    const {draft, name, lane} = s, plan = () => makePlan(data, draft, {red: opt.red}), foes = (p['doi-thu'] ?? []).map(([n, ...why]) => ({name: nameOf(data, n), why})).filter(f => f.name && f.why.length);
    const buys = key => { const l = itemsOf(data, (p[key]?.[0] ?? []).join(' ')); return l.length ? `<p class="buyrow"><small>Mua tiếp</small>${l.slice(0, 3).map(n => `<span class="buy">${art.icon(n)}<span>${esc(data.items[n].vn)}</span></span>`).join('')}</p>` : ''; };
    const rest = key => { const rows = p[key] ?? []; return lines(data, rows.length && !tidy(rows[0].join(' ').replace(/\[\[[^\]]+\]\]/g, '')).replace(/[,.\s]|và|rồi/g, '') ? rows.slice(1) : rows); };
    if (page === 'brief') {
      if (!p.thang) return null;
      const near = LANES.filter(l => l === lane || ['dragon', 'support'].includes(l) && ['dragon', 'support'].includes(lane)).map(l => draft.enemies[l]).filter(Boolean), at = plan().lanes.find(l => l.them.some(n => near.includes(n))), e = at?.edge ?? null;
      const items = p['trang-bi'] ? readBuild(data, p['trang-bi'], {done: false}).items : [];
      const sec = (title, body, extra = '') => body ? `<section><h2>${title}${extra}</h2>${body}</section>` : '';
      return `${readyBox(art, data, makeBuild(data, draft))}<div class="brief">${sec('Hướng thắng', lines(data, p.thang))}${sec(lane === 'jungle' ? 'Đi rừng' : 'Đấu đường', p.duong ? beatBar(at?.marks) + lines(data, p.duong) : '', `${near.length ? `<span class="faces">${near.map(art.face).join('')}</span><span class="names">${near.map(esc).join(', ')}</span>` : ''}${e === null ? '' : edge(e)}`)}
        ${sec('Giao tranh', lines(data, p['giao-tranh']))}${sec('Đề phòng', foes.slice(0, 2).map(f => `<p class="foe">${art.face(f.name)}<span><b>${esc(f.name)}.</b> ${rich(data, f.why.join(' '))}</span></p>`).join(''))}</div>
        ${items.length ? `<button type="button" class="strip order" data-page="build" data-step="items" aria-label="${esc(`Thứ tự mua: ${items.map(i => data.items[i.name].vn).join(', ')}`)}"><small>Thứ tự mua</small>${items.map(i => art.icon(i.name)).join('')}</button>` : ''}`;
    }
    if (page === 'build' && step === 'items' && p['trang-bi']) {
      const b = readBuild(data, p['trang-bi'], {done: !busy('analysis')}), base = makeBuild(data, draft);
      if (!b.items.length || !busy('analysis') && b.items.length < 5) return null;
      return `<p class="start">${art.icon(base.start)}<span>Khởi đầu: <b>${esc(data.items[base.start]?.vn ?? base.start)}</b></span></p><ol class="items">${b.items.map((i, k) => `<li>${art.icon(i.name)}<b>${k + 1}</b><span>${esc(data.items[i.name].vn)}</span>${i.note ? `<small>${esc(tidy(i.note))}</small>` : ''}</li>`).join('')}</ol>
        ${b.issues.length ? `<p class="issue"><b>Cần kiểm tra lại.</b> ${esc(b.issues.join(' '))}</p>` : ''}${p['loi-the'] ? `<h2>Khi lợi thế</h2>${buys('loi-the')}` : ''}${p['bat-loi'] ? `<h2>Khi bất lợi</h2>${buys('bat-loi')}` : ''}`;
    }
    if (page === 'build' && step === 'swaps' && p['doi-do']) {
      const rows = p['doi-do'].map(c => ({add: itemsOf(data, c[0] ?? '')[0], out: itemsOf(data, c[1] ?? '')[0], when: c.slice(2).join(' ')})).filter(r => r.add && r.out && r.when), it = n => esc(data.items[n].vn);
      return rows.length ? `<ul class="swaps">${rows.map(r => `<li>${art.icon(r.out)}<span class="to" aria-label="đổi thành">→</span>${art.icon(r.add)}<p><b>${rich(data, r.when)}</b> Mua ${it(r.add)} thay ${it(r.out)}.</p></li>`).join('')}</ul>` : null;
    }
    if (page === 'plan' && step === 'phases' && p['dau-tran']) return `<ol class="phases">${[['Đầu trận', 'dau-tran'], ['Giữa trận', 'giua-tran'], ['Giao tranh', 'giao-tranh'], ['Cuối trận', 'cuoi-tran']].filter(([, k]) => p[k]).map(([t, k]) => `<li><h3>${t}</h3>${k === 'dau-tran' ? beatBar(plan().beat?.marks) : ''}${lines(data, p[k])}</li>`).join('')}</ol>`;
    if (page === 'plan' && step === 'foes' && foes.length) return `<ul class="threats">${foes.map((f, i) => `<li${i ? '' : ' class="high"'}>${art.face(f.name)}<div><p class="tip">${esc(f.name)}</p><p>${rich(data, f.why.join(' '))}</p></div></li>`).join('')}</ul>`;
    if (page === 'plan' && step === 'map' && p['muc-tieu']) return `<dl class="when">${p['muc-tieu'].map(([t, ...x]) => x.length ? `<div><dt>${esc(tidy(t))}</dt><dd>${rich(data, x.join(' '))}</dd></div>` : `<div><dd>${rich(data, t)}</dd></div>`).join('')}</dl>`;
    if (page === 'plan' && step === 'cases' && (p['loi-the'] || p['bat-loi'])) return `<div class="cols">${[['Bất lợi', 'bat-loi'], ['Lợi thế', 'loi-the']].filter(([, k]) => p[k]).map(([t, k]) => `<div><h2>${t}</h2>${rest(k)}${buys(k)}</div>`).join('')}</div>`;
    return null;
  }

  /** AI viết cho tướng của người chơi, khi đã biết ít nhất một tướng địch. */
  const own = (at, s) => s.name === (at.draft.me ?? at.draft.plan) && !(s.back && at.look);
  const enough = s => Object.keys(s.draft.enemies).length > 0;
  function written(s) {
    const key = matchKey(s.draft), job = jobs.analysis;
    if (job?.key === key && !job.error) return {parts: parse(job.text, {done: false}), live: true};
    return mem.analysis?.key === key ? {parts: parse(mem.analysis.text), live: false} : null;
  }
  const state = (what, idle) => off ? `<p class="ai-off">${esc(off)}</p>` : busy(what) ? `<div class="aibar on"><p><i class="spin" aria-hidden="true"></i>${jobs[what].text ? 'AI đang viết…' : WAIT}</p>${btn(`data-ai="stop" data-kind="${what}"`, 'Dừng')}</div>`
    : jobs[what]?.error ? `<div class="aibar bad"><p>${esc(jobs[what].error)}</p>${btn(`data-ai="${what === 'analysis' ? 'analyse' : what}"`, 'Thử lại')}</div>` : idle;
  let shown = '';
  /** `html`: dựng bản tính từ dữ liệu của chính trang này. */
  function page(id, step, s, html) {
    const at = now();
    if (!own(at, s)) return html(s);
    const w = written(s), mine = w && part(id, step, at, s, w.parts), old = mem.analysis && !w;
    const bar = w && !w.live ? '' : state('analysis', enough(s) ? `<div class="aibar"><p>${old ? 'Đội hình đã thay đổi so với lần phân tích trước.' : 'Nội dung bên dưới tính từ dữ liệu.'}</p>${btn('data-ai="analyse"', old ? 'Phân tích lại' : 'Phân tích bằng AI', 'go')}</div>` : '<p class="ai-off">Thêm ít nhất một tướng địch để AI phân tích trận này.</p>');
    if (!mine) { shown = ''; return html(s).replace('</header>', `</header>${bar}`); }
    shown = mine;
    return `${hero(art, s.name, `${at.data.champions[s.name].role}, ${LANE[s.lane].toLowerCase()}`, s.note ? `<p class="note">${esc(s.note)}</p>` : '')}${bar}<div data-live>${mine}</div>${w.live ? '' : foot}`;
  }

  /** Gợi ý chọn và gợi ý cấm. `act` là nút cạnh tiêu đề, `bar` là tình trạng; `list` là null khi AI chưa viết xong dòng nào, trang giữ gợi ý tính từ dữ liệu. */
  const adviceKey = d => JSON.stringify([matchKey(d), d.bans, d.plan ?? null, d.pool ?? {}, d.onlyPool ?? false]);
  function suggest(what, d) {
    const {data} = now(), key = adviceKey(d), job = jobs[what], live = job?.key === key && !job.error, text = live ? job.text : mem[what]?.key === key ? mem[what].text : '';
    const r = text ? readPicks(data, d, parse(text, {done: !live}), what) : null, list = r?.list.length ? r.list : null;
    const ready = list && !live, bar = ready ? '<p class="aiby">Gợi ý do AI viết cho trận này.</p>' : state(what, ''), act = ready || !bar ? btn(`data-ai="${what}"`, ready ? 'Hỏi lại' : 'Hỏi AI', ready ? 'quiet' : 'ask-ai') : '';
    return {bar, act, list, avoid: r?.avoid ?? null};
  }

  async function advise(what) {
    const {data, draft} = now(), key = adviceKey(draft), r = await run(what, key, picksPrompt(data, draft, what));
    if (!r) return;
    if (!readPicks(data, draft, parse(r.got.text), what).list.length) { jobs[what] = {key, ctl: new AbortController(), text: '', error: 'AI chưa đưa ra được gợi ý phù hợp. Thử lại.'}; return draw(); }
    mem[what] = {key, text: r.got.text}; save(); draw();
  }
  async function analyse() {
    const at = now(), {data, opt, subject: s} = at;
    if (!own(at, s) || !enough(s)) return;
    const key = matchKey(s.draft), r = await run('analysis', key, analysisPrompt(data, s.draft, {red: opt.red}));
    if (!r) return;
    if (!parse(r.got.text).thang) { jobs.analysis = {key, ctl: new AbortController(), text: '', error: 'AI chưa viết được phân tích đúng dạng. Thử lại.'}; return draw(); }
    mem.analysis = {key, text: r.got.text}; save(); draw();
    if (r.cut) say('Phân tích bị dừng giữa chừng, một số phần có thể thiếu.');
  }

  // ---- Đọc ảnh màn hình
  async function read(shot) {
    note = null;
    const r = await run('read', 'read', readPrompt(now().data, now().match), {json: true, images: [shot]});
    if (!r) return;
    const a = applyReading(now().data, now().match, r.got);
    if (!a.count) { note = {bad: true, text: failure({code: 'invalid_json'}).text}; return draw(); }
    unsure = new Set(a.unsure);
    const me = a.match.allies[a.match.slot], more = [];
    if (a.unsure.length) more.push(`Chưa chắc chắn: ${a.unsure.join(', ')}.`);
    if (a.unknown.length) more.push(`Không có trong dữ liệu: ${a.unknown.join(', ')}.`);
    if (a.guessed) more.push(`Tạm xem ${me} là tướng của bạn theo vị trí ${LANE[a.match.lane]}.`);
    note = {text: `Đã điền ${a.count} tướng từ ảnh. ${more.join(' ')} Chạm vào tướng để sửa.`.replace(/ {2,}/g, ' ')};
    app.load(a.match);
  }
  const image = list => [...list ?? []].find(f => f.type?.startsWith('image/')) ?? null;

  // ---- Hỏi thêm
  const askKey = d => matchKey(d);
  async function ask(q) {
    q = q.trim();
    if (!q || off) return;
    const {data, draft, opt} = now(), key = askKey(draft), images = file ? [file] : undefined, past = mem.asked.filter(x => x.key === key), analysis = mem.analysis?.key === key ? mem.analysis.text : '';
    $('ask-q').value = '';
    file = null;
    scrollTo(0, 0);
    const r = await run('ask', key, askTurns(data, draft, {analysis, past, question: q, image: Boolean(images), red: opt.red}), {images, q});
    if (!r) return;
    mem.asked = [...mem.asked, {key, q, a: r.got.text}].slice(-20); save(); draw();
  }
  function drawAsk() {
    const {data, draft} = now(), key = askKey(draft), job = jobs.ask, mine = mem.asked.filter(x => x.key === key), old = mem.asked.filter(x => x.key !== key);
    $('ask-off').hidden = !off; $('ask-off').textContent = off ?? '';
    $('ask-body').hidden = Boolean(off) && !mem.asked.length;
    $('ask-lead').textContent = draft.me ? `AI trả lời theo đội hình đang có: ${draft.me}, ${LANE[draft.lane].toLowerCase()}${Object.keys(draft.enemies).length ? ` gặp ${LANES.map(l => draft.enemies[l]).filter(Boolean).join(', ')}` : ''}.` : 'Chưa chọn tướng, AI trả lời theo vị trí và những tướng đã có.';
    $('ask-chips').innerHTML = questions(data, draft, mine.map(x => x.q)).map(q => btn(`data-ai="ask" data-q="${esc(q)}"${off ? ' disabled' : ''}`, esc(q))).join('');
    $('ask-form').hidden = Boolean(off);
    $('ask-shot-label').hidden = !canShow;
    $('ask-file').hidden = !file;
    $('ask-file').innerHTML = file ? `<span>Kèm ảnh: ${esc(file.name || 'ảnh đã dán')}</span>${btn('data-ai="unfile"', 'Bỏ ảnh')}` : '';
    $('ask-now').hidden = !job;
    if (job) { $('ask-now').querySelector('h2').textContent = job.q; $('ask-now').querySelector('button').textContent = job.error ? 'Đóng' : 'Dừng'; live(); }
    const row = x => `<article class="qa"><h2>${esc(x.q)}</h2><div class="a">${answer(data, x.a)}</div></article>`;
    // Câu vừa hỏi đứng đầu trang để thấy ngay câu trả lời, các câu trước nằm dưới cùng.
    const [last, ...before] = [...mine].reverse(), top = job ? null : last;
    $('ask-top').innerHTML = top ? row(top) : '';
    $('ask-list').innerHTML = (top ? before : [last, ...before].filter(Boolean)).map(row).join('') + (old.length ? `<details class="setup"><summary>Câu hỏi với đội hình trước đó</summary><div>${[...old].reverse().map(row).join('')}</div></details>` : '');
  }
  function live() {
    const job = jobs.ask;
    if (job) $('ask-now').querySelector('.a').innerHTML = job.error ? `<p class="bad">${esc(job.error)}</p><p class="row">${btn(`data-ai="ask" data-q="${esc(job.q)}"`, 'Thử lại')}</p>` : job.text ? answer(now().data, job.text.replace(/\[\[[^\]]*$/, '')) : `<p class="soft"><i class="spin" aria-hidden="true"></i>${WAIT}</p>`;
  }

  /** Chữ vừa về thì chỉ vẽ lại phần đang viết, để nút bấm không bị thay giữa lúc chạm. */
  let due = false;
  function paint() {
    if (due) return;
    due = true;
    requestAnimationFrame(() => {
      due = false;
      const at = now();
      if (at.page === 'ask') return live();
      if (at.page === 'draft') { const what = at.stage === 'ban' ? 'ban' : 'pick', n = suggest(what, at.draft).list?.length ?? 0; if (jobs[what] && jobs[what].drawn !== n) { jobs[what].drawn = n; draw(); } return; }
      if (!['brief', 'build', 'plan'].includes(at.page) || !jobs.analysis) return;
      const box = $(at.page).querySelector('[data-live]'), w = written(at.subject), mine = w && own(at, at.subject) ? part(at.page, at.step[at.page], at, at.subject, w.parts) : null;
      if (!mine || mine === shown) return;
      if (box) { shown = mine; box.innerHTML = mine; } else draw();
    });
  }

  // ---- Lưới tướng
  const wanted = at => kind === 'ban' ? null : at.to;
  function open(what) { kind = what; $('grid-q').value = ''; aimed = null; drawGrid(); if (!dlg.open) { dlg.showModal(); $('grid-title').focus(); } $('grid-list').scrollTop = 0; }
  function drawGrid() {
    const at = now(), {data, match, to} = at;
    if (kind === 'ban' ? banFull(match, at.banFor) : !to) { if (dlg.open) dlg.close(); return; }
    const spot = kind === 'ban' ? `ban ${at.banFor}` : JSON.stringify(to), place = kind === 'ban' ? null : app.placeOf(to);
    if (spot !== aimed) { aimed = spot; filter = kind === 'ban' ? null : place.self ? match.lane : to.lane ?? null; $('grid-q').value = ''; }
    $('grid-title').textContent = kind === 'ban' ? `${WHO[at.banFor]} cấm` : place.place[0].toUpperCase() + place.place.slice(1);
    const side = (attrs, text, on) => `<button type="button" ${attrs} aria-pressed="${on}">${text}</button>`;
    $('grid-side').innerHTML = kind === 'ban' ? Object.entries(WHO).filter(([k]) => !banFull(match, k)).map(([k, t]) => side(`data-banfor="${k}"`, k === 'me' ? t : `${t} ${bansOf(match, k).length}/${MAX_BANS[k]}`, k === at.banFor)).join('')
      : match.turns ? '' : side('data-aim="enemies"', 'Đội địch', to.side === 'enemies') + side('data-aim="allies"', 'Đội ta', to.side === 'allies' && !place.self) + side('data-aim="me"', 'Bạn', place.self);
    $('grid-side').hidden = !$('grid-side').innerHTML;
    $('grid-lanes').innerHTML = [[null, 'Tất cả'], ...LANES.map(l => [l, LANE[l]])].map(([l, t]) => side(`data-ai="lane" data-v="${l ?? ''}"`, t, l === filter)).join('');
    drawFaces(at);
  }
  function drawFaces({data, match} = now()) {
    const q = $('grid-q').value, used = new Set([...match.allies, ...match.enemies, ...match.bans]);
    const names = q.trim() ? search(data, q, 40) : Object.keys(data.champions).filter(n => !filter || data.meta.lanes[filter][n] || data.builds[n]?.[filter]).sort((a, b) => a.localeCompare(b));
    $('grid-list').innerHTML = names.map(n => `<button type="button" data-${kind === 'ban' ? 'putban' : 'put'}="${esc(n)}"${used.has(n) ? ' disabled' : ''}>${art.face(n)}<span>${esc(n)}</span></button>`).join('') || '<p>Không tìm thấy tướng.</p>';
  }

  /** Sau mỗi lần vẽ: bỏ việc đã lỗi thời, cập nhật những chỗ riêng của bản này. */
  function after() {
    const at = now(), {match, page: p, stage, draft, subject: s, to} = at;
    for (const [what, key] of [['analysis', matchKey(s.draft)], ['pick', adviceKey(draft)], ['ban', adviceKey(draft)], ['ask', askKey(draft)]]) if (jobs[what] && jobs[what].key !== key && !(what === 'analysis' && at.look)) { const {ctl} = jobs[what]; delete jobs[what]; ctl.abort(); if (p !== 'draft') return draw(); }
    if (isEmpty(match) && mem.asked.length) { mem.asked = []; save(); }
    const main = matchKey(s.draft) === mem.analysis?.key, able = !off && own(at, s) && enough(s) && !main;
    $('onward').textContent = able ? 'Phân tích trận này bằng AI' : onward;
    if (able) $('onward').dataset.ai = 'analyse'; else delete $('onward').dataset.ai;
    $('grid-open').hidden = stage === 'setup' || (stage === 'ban' ? banFull(match, at.banFor) : !to);
    $('shot-label').hidden = !canShow || Boolean(off);
    $('tools').hidden = $('grid-open').hidden && $('shot-label').hidden;
    // Ba cách nhập đứng cạnh nhau: gõ tên, xem tất cả tướng, đọc ảnh. Không có ô gõ thì nút đọc ảnh đứng thế chỗ ô gõ, hoặc dưới tiêu đề.
    const box = stage === 'ban' ? 'ban-find' : stage === 'pick' ? 'find' : null, by = box && !$(box).hidden ? $(box).lastElementChild === $('tools') ? null : $(box).lastElementChild : stage === 'ban' ? $('ban-find') : $('turn');
    if (by && by.nextElementSibling !== $('tools')) by.after($('tools'));
    $('shot-label').querySelector('span').textContent = $('grid-open').hidden ? 'Đọc ảnh màn hình' : 'Đọc ảnh';
    if (unsure.size && ![...match.allies, ...match.enemies, ...match.bans].some(n => unsure.has(n))) { unsure = new Set(); note = null; }
    if (note && isEmpty(match) && !note.bad) note = null;
    $('ai-note').innerHTML = busy('read') ? `<div class="aibar on"><p><i class="spin" aria-hidden="true"></i>AI đang đọc ảnh…</p>${btn('data-ai="stop" data-kind="read"', 'Dừng')}</div>` : jobs.read?.error ? `<div class="aibar bad"><p>${esc(jobs.read.error)}</p>${btn('data-ai="stop" data-kind="read"', 'Đóng')}</div>`
      : note ? `<div class="aibar${note.bad ? ' bad' : ' done'}"><p>${esc(note.text)}</p>${btn('data-ai="seen"', 'Đóng')}</div>` : off && p === 'draft' && stage === 'setup' ? `<p class="ai-off">${esc(off)}</p>` : '';
    for (const t of document.querySelectorAll('.tile.full')) t.classList.toggle('unsure', unsure.has(t.dataset.name));
    if (dlg.open) drawGrid();
  }

  const DO = {
    grid: () => open(now().stage === 'ban' ? 'ban' : 'pick'), close: () => dlg.close(), analyse, pick: () => advise('pick'), ban: () => advise('ban'), ask: d => ask(d.q), stop: d => stop(d.kind), seen() { note = null; unsure = new Set(); draw(); }, unfile() { file = null; draw(); },
    lane(d) { filter = d.v || null; $('grid-q').value = ''; drawGrid(); $('grid-list').scrollTop = 0; },
    copy() { const {data, draft, subject: s} = now(), title = {thang: 'Hướng thắng', duong: draft.lane === 'jungle' ? 'Đi rừng' : 'Đấu đường', 'giao-tranh': 'Giao tranh', 'doi-thu': 'Đối thủ', 'trang-bi': 'Trang bị', 'dau-tran': 'Đầu trận', 'giua-tran': 'Giữa trận', 'cuoi-tran': 'Cuối trận', 'muc-tieu': 'Rồng và Baron'}, p = written(s)?.parts ?? {};
      app.copy([`${s.name}, ${LANE[s.lane].toLowerCase()}`, ...Object.entries(title).filter(([k]) => p[k]).map(([k, t]) => `${t}\n${p[k].map(c => `- ${tidy(c.join(' | '))}`).join('\n')}`)].join('\n\n'), data); },
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ai]');
    if (b) DO[b.dataset.ai]?.(b.dataset);
    else if (e.target === dlg) dlg.close();
  });
  document.addEventListener('change', e => {
    if (e.target.id !== 'shot' && e.target.id !== 'ask-shot') return;
    const shot = image(e.target.files), id = e.target.id;
    e.target.value = '';
    if (!shot) return;
    if (id === 'shot') read(shot); else { file = shot; draw(); }
  });
  /** Dán hoặc thả ảnh: ở trang hỏi thêm thì kèm vào câu hỏi, ở các trang khác thì đọc đội hình. */
  const take = (e, list) => { const shot = image(list); if (!shot || !canShow || off) return; e.preventDefault(); if (now().page === 'ask') { file = shot; draw(); } else read(shot); };
  document.addEventListener('paste', e => take(e, e.clipboardData?.files));
  document.addEventListener('dragover', e => { if ([...e.dataTransfer?.types ?? []].includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', e => take(e, e.dataTransfer?.files));
  document.addEventListener('submit', e => { if (e.target.id === 'ask-form') ask($('ask-q').value); });
  $('grid-q').addEventListener('input', () => drawFaces());
  $('grid-q').addEventListener('keydown', e => { if (e.key === 'Enter') $('grid-list').querySelector('button:not([disabled])')?.click(); });

  // Trang được đăng bản mới thì tải lại: giữ câu đang gõ. Trận và câu trả lời đã lưu sẵn trên máy.
  const hot = globalThis.claude?.hot;
  hot?.snapshot?.(() => ({q: $('ask-q').value}));
  hot?.ready?.(d => { if (typeof d?.q === 'string') $('ask-q').value = d.q; });

  return {page, suggest, ask: drawAsk, open, after};
}

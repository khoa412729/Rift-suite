// Phần dùng với AI, chỉ có trong bản mở trên claude.ai: gọi Claude rồi đặt câu trả lời cạnh kết quả tính từ dữ liệu.
// Chữ gửi đi và cách đọc câu trả lời nằm ở src/ask.js. AI chưa viết xong hoặc không dùng được thì ứng dụng vẫn dùng như bản offline.
import {html, Module, Icon, Face, Glyph, Btn, Tabs, copy, cx, useApp, useEffect, useMemo, useReducer, useState, LANE_NAME} from './kit.js';
import {start as open} from './main.js';
import {Dialog} from './shell.js';
import {KEY, readJson, write} from './store.js';
import {LANES} from '../src/base.js';
import {isEmpty, mineOf, nextSlot, redSide} from '../src/state.js';
import {view} from '../src/advise.js';
import {runMatch} from '../src/match.js';
import {speak} from '../src/speak.js';
import {analysisPrompt, picksPrompt, askTurns, readPrompt, parse, goodOf, nameOf, itemsOf, readBuild, readPicks, applyReading, matchKey, questions, failure, tidy, proof} from '../src/ask.js';

const WAIT = 'Đang suy nghĩ…', NOBODY = new Set();
/** Mọi thứ của phần AI: kết nối, việc đang chạy, câu trả lời đã có. `app` là trạng thái ứng dụng ở lần vẽ gần nhất. */
const ai = {sample: undefined, off: null, canShow: false, types: 'image/*', note: null, unsure: NOBODY, file: null, typed: '', jobs: {}, mem: remember(readJson(KEY.ai)), app: null, redraw: null};
const watchers = new Set();
let due = false;
/** Chữ về từng chút một, nên mỗi khung hình chỉ vẽ lại một lần và chỉ vẽ phần của AI. */
function tell() {
  if (due) return;
  due = true;
  requestAnimationFrame(() => { due = false; for (const f of watchers) f(); });
}
function useAi() {
  const [, hit] = useReducer(n => n + 1, 0);
  useEffect(() => { watchers.add(hit); return () => watchers.delete(hit); }, []);
  return ai;
}
function remember(o) {
  const part = x => x && typeof x.key === 'string' && typeof x.text === 'string' ? {key: x.key, text: x.text} : null;
  return {analysis: part(o?.analysis), pick: part(o?.pick), ban: part(o?.ban), asked: (Array.isArray(o?.asked) ? o.asked : []).filter(x => x && [x.key, x.q, x.a].every(s => typeof s === 'string')).slice(-20)};
}
const save = () => write(KEY.ai, ai.mem);
const doubt = names => { ai.unsure = names.length ? new Set(names) : NOBODY; ai.redraw?.(); };

const link = (async () => {
  let s = null;
  try { s = await globalThis.claude?.use?.('sample') ?? null; } catch { s = null; }
  ai.sample = s;
  if (!s) ai.off = 'AI chỉ hoạt động khi mở trang này trong Claude. Các gợi ý vẫn được tính từ dữ liệu.';
  else { const {images} = await s.limits().catch(() => null) ?? {}; ai.canShow = Boolean(images); if (images?.mediaTypes?.length) ai.types = images.mediaTypes.join(','); }
  ai.redraw?.();
  tell();
})();

/** Gọi Claude một lần. Mỗi loại việc chỉ có một lượt đang chạy; lượt mới thay lượt cũ. Không tự gọi lại khi hỏng. */
async function run(what, key, input, {json = false, images, ...more} = {}) {
  ai.jobs[what]?.ctl.abort();
  const job = ai.jobs[what] = {key, ctl: new AbortController(), text: '', error: null, ...more}, mine = () => ai.jobs[what] === job;
  tell();
  try {
    await link;
    if (!mine()) return null;
    if (!ai.sample) throw {code: 'capability_disabled'};
    const opt = {cache: false, signal: job.ctl.signal, onText: ({text}) => { if (mine()) { job.text = text; tell(); } }, ...images ? {images} : {}};
    const got = json ? await ai.sample.json(input, opt) : await ai.sample(input, opt);
    if (!mine()) return null;
    delete ai.jobs[what];
    return {got, cut: !json && got.truncated};
  } catch (e) {
    if (!mine()) return null;
    const why = failure(e);
    if (!why) delete ai.jobs[what]; else if (why.off) { ai.off = why.text; ai.jobs = {}; ai.redraw?.(); } else { job.error = why.text; job.text = ''; }
    tell();
    return null;
  }
}
function stop(what) { const job = ai.jobs[what]; if (!job) return; delete ai.jobs[what]; job.ctl.abort(); tell(); }
const fail = (what, key, error) => { ai.jobs[what] = {key, ctl: new AbortController(), text: '', error}; tell(); };

const wide = (data, s) => view(data, s, 'full').draft;
const adviceKey = d => JSON.stringify([matchKey(d), d.bans, d.plan ?? null, d.pool ?? {}]);
const matchOf = (data, s) => runMatch(data, s)?.draft ?? wide(data, s);

async function advise(what) {
  const {data, s} = ai.app, d = wide(data, s), key = adviceKey(d), r = await run(what, key, picksPrompt(data, d, what));
  if (!r) return;
  if (!readPicks(data, d, parse(r.got.text), what).list.length) return fail(what, key, 'AI chưa đưa ra được gợi ý phù hợp. Thử lại.');
  ai.mem[what] = {key, text: r.got.text}; save(); tell();
}
async function analyse() {
  const {data, s, say} = ai.app, m = runMatch(data, s);
  if (!m?.them.length) return;
  const key = matchKey(m.draft, redSide(s)), r = await run('analysis', key, analysisPrompt(data, m.draft, {red: redSide(s)}));
  if (!r) return;
  if (!parse(r.got.text).thang) return fail('analysis', key, 'AI chưa viết được phân tích đúng dạng. Thử lại.');
  ai.mem.analysis = {key, text: r.got.text}; save(); tell();
  if (r.cut) say('Phân tích bị dừng giữa chừng, một số phần có thể thiếu.');
}
async function readShot(shot) {
  ai.note = null;
  const r = await run('read', 'read', readPrompt(ai.app.data, ai.app.s), {json: true, images: [shot]});
  if (!r) return;
  fill(r.got);
}
/** Ghi đội hình đọc được vào trận. Ảnh không cho biết ai là bạn thì hỏi một chạm, không gọi AI lần nữa. */
function fill(got) {
  const {data, s, act} = ai.app, x = applyReading(data, s, got), more = [], ready = x.state.stage === 'ready';
  if (!x.count) { ai.note = {bad: true, text: failure({code: 'invalid_json'}).text}; return tell(); }
  if (x.unsure.length) more.push(`Chưa chắc chắn: ${x.unsure.join(', ')}.`);
  if (x.unknown.length) more.push(`Không có trong dữ liệu: ${x.unknown.join(', ')}.`);
  if (x.guessed) more.push(`Tạm xem ${runMatch(data, x.state)?.me} là tướng của bạn theo vị trí ${LANE_NAME[x.state.playerRole]}.`);
  if (x.lane) more.push(`Tạm tính ${mineOf(x.state)} của bạn đi ${LANE_NAME[x.state.playerRole]}; nếu sai, đổi vị trí ở bước Thiết lập.`);
  if (x.who.length) more.push('Tướng nào là của bạn?');
  else if (x.side && !ready) more.push('Chưa rõ bên nào chọn trước, tạm ghi đội ta chọn trước; nếu sai, sửa ở bước Thiết lập.');
  if (x.state.stage === 'setup' && !x.who.length) more.push('Chọn vị trí và lượt của bạn để tiếp tục.');
  ai.note = {who: x.who, got, text: `Đã ghi ${x.count} tướng từ ảnh. ${more.join(' ')}`.trim()};
  doubt(x.unsure);
  act({type: 'LOAD', state: x.state});
  tell();
}
/** Chỉ hỏi từ bước trong trận thì mới gửi kèm tình hình đang ghi ở đó. */
const nowOf = s => s.stage === 'live' ? s.live : null;
async function ask(q) {
  q = q.trim();
  if (!q || ai.off) return;
  const {data, s} = ai.app, d = matchOf(data, s), key = matchKey(d, redSide(s)), images = ai.file ? [ai.file] : undefined, past = ai.mem.asked.filter(x => x.key === key), analysis = ai.mem.analysis?.key === key ? ai.mem.analysis.text : '';
  ai.typed = ''; ai.file = null;
  const r = await run('ask', key, askTurns(data, d, {analysis, past, question: q, image: Boolean(images), red: redSide(s), live: nowOf(s)}), {images, q});
  if (!r) return;
  ai.mem.asked = [...ai.mem.asked, {key, q, a: r.got.text}].slice(-20); save(); tell();
}

// ---- Chữ của AI thành hình. Preact tự đổi ký tự đặc biệt thành chữ thường, nên nội dung AI không bao giờ thành mã trang.
function Rich({text}) {
  const {data} = useApp();
  return speak(text).split(/(\[\[[^\]]+\]\]|\*\*.+?\*\*)/).map((x, i) => {
    const name = x.match(/^\[\[(.+)\]\]$/)?.[1], good = name && goodOf(data, name);
    return good ? html`<b key=${i} class="thing"><${Glyph} name=${good.key} size=${20} />${good.vn}</b>` : name ? html`<b key=${i}>${name}</b>` : x.startsWith('**') && x.length > 4 ? html`<b key=${i}>${x.slice(2, -2)}</b>` : x;
  });
}
/** Ý ngắn của AI thường bắt đầu bằng chữ thường. */
const upper = s => s.replace(/^[\p{Ll}]/u, c => c.toUpperCase());
const Lines = ({rows = []}) => rows.map((c, i) => html`<p key=${i}><${Rich} text=${c.join(': ')} /></p>`);
/** Câu trả lời tự do: đoạn thường và gạch đầu dòng. */
function Answer({text}) {
  const out = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim().replace(/^#{1,4}\s+/, ''), item = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/)?.[1];
    if (item) { if (!Array.isArray(out.at(-1))) out.push([]); out.at(-1).push(item); } else if (line) out.push(line);
  }
  return out.map((x, i) => Array.isArray(x) ? html`<ul key=${i} class="bullets">${x.map((l, k) => html`<li key=${k}><${Rich} text=${l} /></li>`)}</ul>` : html`<p key=${i}><${Rich} text=${x} /></p>`);
}
/** Việc đang chạy, vừa hỏng, hay chưa bắt đầu. */
function Status({what, again, wait = WAIT}) {
  const job = useAi().jobs[what];
  if (!job) return null;
  return job.error ? html`<div class="ai-bar bad" role="status"><p>${job.error}</p><${Btn} onClick=${again ?? (() => stop(what))}>${again ? 'Thử lại' : 'Đóng'}<//></div>` : html`<div class="ai-bar" role="status"><p><i class="spin" aria-hidden="true" />${job.text ? 'AI đang viết…' : wait}</p><${Btn} onClick=${() => stop(what)}>Dừng<//></div>`;
}
const Shot = ({id, children, label}) => html`<label class="btn ghost shot" aria-label=${label}><${Icon} name="image-plus" size=${17} />${children && html`<span>${children}</span>`}<input id=${id} type="file" class="sr" accept=${ai.types} onChange=${e => { take(e.target.files, id === 'ask-shot'); e.target.value = ''; }} /></label>`;
/** Ảnh dán, thả hoặc chọn: ở bảng hỏi thì kèm vào câu hỏi, ở nơi khác thì đọc đội hình. */
function take(list, attach) {
  const shot = [...list ?? []].find(f => f.type?.startsWith('image/'));
  if (!shot || !ai.canShow || ai.off) return false;
  if (attach) { ai.file = shot; tell(); } else readShot(shot);
  return true;
}

/** Đầu ba bước đầu: đọc ảnh màn hình, hỏi AI, và lời báo về lần đọc gần nhất. */
function Top() {
  const app = useApp(), {s, data, show, pick} = app, ready = s.stage === 'ready';
  useAi();
  ai.app = app;
  useEffect(() => {
    const d = wide(data, s), full = matchKey(matchOf(data, s), redSide(s)), now = {analysis: full, ask: full, pick: adviceKey(d), ban: adviceKey(d)};
    for (const [what, key] of Object.entries(now)) if (ai.jobs[what] && ai.jobs[what].key !== key) stop(what);
    if (isEmpty(s) && ai.mem.asked.length) { ai.mem.asked = []; save(); }
    const here = JSON.stringify([s.draft, s.allyBans, s.enemyBans]);
    if (ai.unsure.size && ![...ai.unsure].some(n => here.includes(JSON.stringify(n)))) doubt([]);
    if (isEmpty(s) && ai.note && !ai.note.bad) { ai.note = null; tell(); }
  }, [s, data]);
  useEffect(() => {
    const got = (e, list) => { if (take(list, Boolean(document.querySelector('#ask')))) e.preventDefault(); }, paste = e => got(e, e.clipboardData?.files), drop = e => got(e, e.dataTransfer?.files), over = e => { if ([...e.dataTransfer?.types ?? []].includes('Files')) e.preventDefault(); };
    document.addEventListener('paste', paste); document.addEventListener('drop', drop); document.addEventListener('dragover', over);
    return () => { document.removeEventListener('paste', paste); document.removeEventListener('drop', drop); document.removeEventListener('dragover', over); };
  }, []);
  if (ai.off) return s.stage === 'setup' ? html`<p class="note ai-off">${ai.off}</p>` : null;
  // Ba cách ghi đội hình đứng cạnh nhau: gõ tên, xem lưới tướng (cùng một bảng), đọc ảnh.
  const target = s.stage === 'ban' ? {kind: 'ban', side: 'ally', i: s.allyBans.indexOf(null), mine: !s.myBan} : s.stage === 'pick' && nextSlot(s) ? {kind: 'slot', id: nextSlot(s)} : null;
  return html`<div class="ai-top">${!ready && html`<div class="ai-ways">${target && target.i !== -1 && html`<${Btn} icon="search" id="find" onClick=${() => pick(target)}>Tìm tướng<//>`}${ai.canShow && html`<${Shot} id="shot">Đọc ảnh<//>`}${s.playerRole && html`<${Btn} icon="sparkles" id="ask-open" onClick=${() => show({kind: 'extra'})}>Hỏi AI<//>`}</div>`}
    <${Status} what="read" wait="AI đang đọc ảnh…" />${ai.note && html`<div class=${cx('ai-bar', ai.note.bad ? 'bad' : 'done')} id="ai-note" role="status"><p>${ai.note.text}</p><${Btn} onClick=${() => { ai.note = null; doubt([]); tell(); }}>Đóng<//>${ai.note.who?.length > 0 && html`<div class="foes ai-who" role="group" aria-label="Tướng của bạn">${ai.note.who.map(n => html`<button key=${n} type="button" class="foe-btn ally" data-me=${n} onClick=${() => fill({...ai.note.got, me: n})}><${Face} name=${n} size=${44} tone="ally" /><small>${n}</small></button>`)}</div>`}</div>`}</div>`;
}

/** Gợi ý của AI đặt dưới gợi ý tính từ dữ liệu. AI chưa viết xong dòng nào thì chỉ có thanh trạng thái. */
function Advice({what}) {
  const {data, s, act} = useApp(), {jobs, mem, off} = useAi(), ban = what === 'ban', d = useMemo(() => wide(data, s), [data, s]), key = adviceKey(d), job = jobs[what], live = job?.key === key && !job.error, text = live ? job.text : mem[what]?.key === key ? mem[what].text : '';
  const r = useMemo(() => text ? readPicks(data, d, parse(text, {done: !live}), what) : null, [text, live, d]), list = r?.list ?? [], mine = `${s.draftSide === 'second' ? 'R' : 'B'}${s.pickOrder}`;
  if (off || ban && s.myBan) return null;
  return html`<div class="ai-advice" id=${`ai-${what}`}>${list.length > 0 && html`<h3 class="label">Gợi ý của AI</h3><ul class="alts">${list.map(x => html`<li key=${x.name}><${Face} name=${x.name} size=${40} tone=${ban ? 'enemy' : null} /><div><strong>${x.name}</strong>${x.reasons.map((w, i) => html`<small key=${i} class=${w.score < 0 ? 'risk' : undefined}><${Rich} text=${upper(w.text)} /></small>`)}</div><button type="button" class="icon-btn" aria-label=${ban ? `Cấm ${x.name}` : `Chọn ${x.name} ở ${mine}`} onClick=${() => act(ban ? {type: 'BAN', side: 'ally', name: x.name, mine: true} : {type: 'PICK', id: mine, name: x.name})}><${Icon} name=${ban ? 'ban' : 'plus'} /></button></li>`)}</ul>${r.avoid && html`<p class="note">Không nên chọn ${r.avoid.name}. <${Rich} text=${r.avoid.reasons[0].text} /></p>`}`}
    ${job ? html`<${Status} what=${what} again=${() => advise(what)} />` : html`<${Btn} icon="sparkles" onClick=${() => advise(what)}>${list.length ? 'Hỏi lại AI' : ban ? 'Hỏi AI nên cấm ai' : 'Hỏi AI nên chọn ai'}<//>`}</div>`;
}
const BanAdvice = () => html`<${Advice} what="ban" />`, PickAdvice = () => html`<${Advice} what="pick" />`;

// ---- Phân tích cả trận
const TABS = [{id: 'ai-play', name: 'Cách đánh'}, {id: 'ai-foes', name: 'Đối thủ'}, {id: 'ai-buy', name: 'Thứ tự mua'}, {id: 'ai-map', name: 'Mục tiêu'}];
const Sec = ({title, rows}) => rows?.length ? html`<section><h3 class="label">${title}</h3><${Lines} rows=${rows} /></section>` : null;
function Buys({title, rows}) {
  const {data} = useApp(), l = itemsOf(data, (rows?.[0] ?? []).join(' ')).slice(0, 3), rest = rows ? tidy(rows[0].join(' ').replace(/\[\[[^\]]+\]\]/g, '')).replace(/[,.\s]|và|rồi/g, '') ? rows : rows.slice(1) : [];
  return rows ? html`<section><h3 class="label">${title}</h3>${l.length > 0 && html`<p class="buys">${l.map(n => html`<span key=${n}><${Glyph} name=${n} size=${28} />${data.items[n].vn}</span>`)}</p>`}<${Lines} rows=${rest} /></section>` : null;
}
function Shopping({p, live}) {
  const {data} = useApp(), b = readBuild(data, p['trang-bi'] ?? [], {done: !live}), swaps = (p['doi-do'] ?? []).map(c => ({add: itemsOf(data, c[0] ?? '')[0], out: itemsOf(data, c[1] ?? '')[0], when: c.slice(2).join(' ')})).filter(r => r.add && r.out && r.when);
  return html`${b.items.length > 0 && html`<ol class="ai-items">${b.items.map((i, k) => html`<li key=${i.name}><b>${k + 1}</b><${Glyph} name=${i.name} size=${40} /><span><strong>${data.items[i.name].vn}</strong>${i.note && html`<small><${Rich} text=${upper(tidy(i.note))} /></small>`}</span></li>`)}</ol>`}
    ${!live && b.issues.length > 0 && html`<p class="note bad"><strong>Cần kiểm tra lại.</strong> ${b.issues.join(' ')}</p>`}<${Buys} title="Mua tiếp khi có lợi thế" rows=${p['loi-the']} /><${Buys} title="Mua tiếp khi bất lợi" rows=${p['bat-loi']} />
    ${swaps.length > 0 && html`<h3 class="label">Đổi trang bị</h3><ul class="swaps">${swaps.map((x, i) => html`<li key=${i}><${Glyph} name=${x.out} size=${34} /><${Icon} name="arrow-right" size=${15} /><${Glyph} name=${x.add} size=${34} /><span><${Rich} text=${x.when} /><small>${data.items[x.add].vn} thay ${data.items[x.out].vn}</small></span></li>`)}</ul>`}`;
}
const TITLES = {thang: 'Hướng thắng', duong: 'Đi đường', 'giao-tranh': 'Giao tranh', 'doi-thu': 'Đối thủ', 'trang-bi': 'Trang bị', 'dau-tran': 'Đầu trận', 'giua-tran': 'Giữa trận', 'cuoi-tran': 'Cuối trận', 'muc-tieu': 'Mục tiêu'};
function Analysis({m}) {
  const {data, s, show, say} = useApp(), {jobs, mem, off} = useAi(), [tab, setTab] = useState('ai-play'), key = matchKey(m.draft, redSide(s)), job = jobs.analysis, live = job?.key === key && !job.error, text = live ? job.text : mem.analysis?.key === key ? mem.analysis.text : '';
  const fix = useMemo(() => proof(data, m.loadout.spells), [data, m]), p = useMemo(() => parse(text, {done: !live, fix}), [text, live, fix]), foes = (p['doi-thu'] ?? []).map(([n, ...why]) => ({name: nameOf(data, n), why: why.join(' ')})).filter(f => f.name && f.why), road = m.draft.lane === 'jungle' ? 'Đi rừng' : 'Đi đường';
  if (off) return html`<${Module} title="Phân tích của AI" icon="sparkles" id="deep-read"><p class="note ai-off">${off}</p><//>`;
  const out = () => [`${m.me}, ${LANE_NAME[m.draft.lane]}`, ...Object.entries(TITLES).filter(([k]) => p[k]).map(([k, t]) => `${k === 'duong' ? road : t}\n${p[k].map(c => `- ${tidy(c.join(' | '))}`).join('\n')}`)].join('\n\n');
  return html`<${Module} title="Phân tích của AI" icon="sparkles" id="deep-read">
    ${job ? html`<${Status} what="analysis" again=${analyse} />` : !p.thang && html`<p class="note">${mem.analysis ? 'Đội hình hoặc bên chọn đã thay đổi so với lần phân tích trước.' : 'AI đọc cả mười tướng rồi viết kế hoạch riêng cho trận này.'}</p>`}
    ${p.thang && html`<${Tabs} label="Phân tích của AI" tabs=${TABS} value=${tab} onChange=${setTab} /><div role="tabpanel" id=${`panel-${tab}`} aria-labelledby=${`tab-${tab}`} class="panel ai-text">
      ${tab === 'ai-play' ? html`<${Sec} title="Hướng thắng" rows=${p.thang} /><${Sec} title=${road} rows=${p.duong} /><${Sec} title="Giao tranh" rows=${p['giao-tranh']} /><${Sec} title="Đầu trận" rows=${p['dau-tran']} /><${Sec} title="Giữa trận" rows=${p['giua-tran']} /><${Sec} title="Cuối trận" rows=${p['cuoi-tran']} />`
      : tab === 'ai-foes' ? html`<ul class="pairs">${foes.map(f => html`<li key=${f.name}><${Face} name=${f.name} size=${40} tone="enemy" /><span><strong>${f.name}.</strong> <${Rich} text=${upper(f.why)} /></span></li>`)}</ul>`
      : tab === 'ai-buy' ? html`<${Shopping} p=${p} live=${live} />` : html`<${Rows} rows=${p['muc-tieu']} />`}</div>`}
    <div class="row acts">${!job && m.them.length > 0 && html`<${Btn} kind=${p.thang ? 'ghost' : 'gold'} icon=${p.thang ? null : 'sparkles'} id="analyse" onClick=${analyse}>${p.thang || mem.analysis ? 'Phân tích lại' : 'Phân tích bằng AI'}<//>`}<${Btn} id="ask-open" onClick=${() => show({kind: 'extra'})}>Hỏi thêm<//>${p.thang && !live && html`<${Btn} onClick=${async () => say(await copy(out()) ? 'Đã sao chép phân tích.' : 'Trình duyệt chặn sao chép.')}>Sao chép<//>`}</div>
    ${!m.them.length && html`<p class="note">Thêm ít nhất một tướng địch để AI phân tích trận này.</p>`}${p.thang && !live && html`<p class="note">Nội dung do AI viết dựa trên dữ liệu của Rift Suite, có thể chưa chính xác.</p>`}
  <//>`;
}
const Rows = ({rows = []}) => html`<dl class="answers">${rows.map(([t, ...x], i) => html`<div key=${i} class=${x.length ? undefined : 'more'}>${x.length > 0 && html`<dt>${tidy(t)}</dt>`}<dd><${Rich} text=${x.length ? x.join(' ') : t} /></dd></div>`)}</dl>`;

/** Hỏi AI giữa trận: chỉ là một nút, câu hỏi nằm trong bảng hỏi thêm. */
function AskLive() {
  const {show} = useApp(), {off} = useAi();
  return html`<${Module} title="Hỏi AI về tình hình này" icon="sparkles" id="ai-live">${off ? html`<p class="note ai-off">${off}</p>` : html`<p class="note">AI trả lời theo mười tướng, thế trận, người vắng mặt và trang bị đang ghi ở đây.</p><${Btn} kind="gold" icon="sparkles" id="ask-live" onClick=${() => show({kind: 'extra'})}>Đặt câu hỏi<//>`}<//>`;
}
/** Bảng hỏi thêm: câu có sẵn đúng với người đang có trong trận, hoặc tự gõ. Câu vừa hỏi luôn đứng đầu. */
function AskBox({onClose}) {
  const {data, s} = useApp(), {jobs, mem, off, file} = useAi(), d = useMemo(() => matchOf(data, s), [data, s]), key = matchKey(d, redSide(s)), job = jobs.ask, mine = mem.asked.filter(x => x.key === key), old = mem.asked.filter(x => x.key !== key), [q, setQ] = useState(ai.typed);
  const fix = useMemo(() => proof(data, runMatch(data, s)?.loadout.spells), [data, s]), foes = LANES.map(l => d.enemies[l]).filter(Boolean), send = text => { setQ(''); document.querySelector('.box')?.scrollTo(0, 0); ask(text); }, qa = (x, i) => html`<article key=${i} class="qa"><h3>${x.q}</h3><${Answer} text=${fix(x.a)} /></article>`;
  return html`<${Dialog} title="Hỏi AI" onClose=${onClose}><div id="ask"><p class="note">${d.me ? `Trả lời theo đội hình đang có: ${d.me}, ${LANE_NAME[d.lane]}${foes.length ? ` gặp ${foes.join(', ')}` : ''}.` : 'Chưa chọn tướng, AI trả lời theo vị trí và các tướng đã ghi.'}</p>
    ${off ? html`<p class="note ai-off">${off}</p>` : html`
    ${job && html`<article class="qa" id="ask-now" aria-live="polite"><h3>${job.q}</h3>${job.text && html`<${Answer} text=${fix(job.text.replace(/\[\[[^\]]*$/, ''))} />`}<${Status} what="ask" again=${() => send(job.q)} /></article>`}
    ${!job && mine.length > 0 && html`<div id="ask-last">${qa(mine.at(-1), 'last')}</div>`}
    <div class="asks" id="ask-chips" role="group" aria-label="Câu hỏi có sẵn">${questions(data, d, mine.map(x => x.q), nowOf(s)).map(x => html`<button key=${x} type="button" onClick=${() => send(x)}>${x}</button>`)}</div>
    <form id="ask-form" onSubmit=${e => { e.preventDefault(); send(q); }}>${ai.canShow && html`<${Shot} id="ask-shot" label="Kèm ảnh" />`}<input id="ask-q" type="text" value=${q} onInput=${e => { ai.typed = e.target.value; setQ(e.target.value); }} placeholder="Câu hỏi khác" aria-label="Câu hỏi khác" autocomplete="off" enterkeyhint="send" maxlength="500" /><button type="submit" class="btn gold"><span>Hỏi</span></button></form>
    ${file && html`<p class="ask-file"><span>Kèm ảnh: ${file.name || 'ảnh đã dán'}</span><${Btn} onClick=${() => { ai.file = null; tell(); }}>Bỏ ảnh<//></p>`}`}
    ${[...mine].reverse().slice(job ? 0 : 1).map(qa)}${old.length > 0 && html`<h3 class="label">Câu hỏi với đội hình trước đó</h3>${[...old].reverse().map(qa)}`}</div><//>`;
}

/** Trang được đăng bản mới thì tải lại: giữ câu đang gõ. Trận và câu trả lời đã lưu sẵn trên máy. */
function keepTyping() {
  const hot = globalThis.claude?.hot;
  hot?.snapshot?.(() => ({q: ai.typed}));
  hot?.ready?.(d => { if (typeof d?.q === 'string') ai.typed = d.q; });
}
export function start(base, pictures) {
  /** Đủ mười tướng mà chưa có phân tích cho đúng đội hình này thì nút sang bước sau gọi AI luôn. */
  const next = s => !ai.off && ai.app && matchKey(matchOf(ai.app.data, s), redSide(s)) !== ai.mem.analysis?.key;
  const parts = () => ({name: 'Rift Strat AI', Top, Ban: BanAdvice, Pick: PickAdvice, Ready: Analysis, Live: AskLive, Layer: AskBox, next, analyse, unsure: ai.unsure});
  keepTyping();
  const draw = open(base, pictures, parts());
  ai.redraw = () => draw(parts());
}

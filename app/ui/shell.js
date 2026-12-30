// Khung ứng dụng: thanh trên, năm bước, thanh hành động, các bảng mở lên và phần lưu trận.
import {html, App, Icon, Btn, copy, cx, scrollBelowTop, useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState} from './kit.js';
import {Picker} from './picker.js';
import {Setup, missingSetup} from './setup.js';
import {Ban} from './ban.js';
import {Pick} from './pick.js';
import {Ready, Look} from './ready.js';
import {Live} from './live.js';
import {UpdateBox} from './update.js';
import {KEY, readJson, write, oldPool} from './store.js';
import {VERSION, STAGES, ORDER, banNames, canEnter, draftDone, history as step, isEmpty, isStale, mineOf, newState, nextSlot, readState, reduce, setupReady, slotOf} from '../src/state.js';
import {applyUpdates, restoreUpdates, noUpdates} from '../src/patch.js';
import {chores} from '../src/pick.js';

const NAMES = {setup: 'Thiết lập', ban: 'Cấm', pick: 'Chọn', ready: 'Sẵn sàng', live: 'Trong trận'}, VIEW = {setup: Setup, ban: Ban, pick: Pick, ready: Ready, live: Live};

function Stages({s, act}) {
  return html`<nav class="stages" aria-label="Năm bước"><ol>${STAGES.map((id, i) => { const done = s.confirmed[id] && id !== s.stage; return html`<li key=${id}><button type="button" class=${cx(id === s.stage && 'on', done && 'done')} disabled=${!canEnter(s, id)} aria-current=${id === s.stage ? 'step' : undefined} data-stage=${id} onClick=${() => act({type: 'GOTO', stage: id})}><b>${done ? html`<${Icon} name="check" size=${13} />` : i + 1}</b>${NAMES[id]}</button></li>`; })}</ol></nav>`;
}
/** Chưa chọn tướng thì nút chính đưa tới gợi ý, vì trên điện thoại khối đó nằm dưới mười lượt chọn. */
const toEngine = () => scrollBelowTop(document.getElementById('pick-engine'));
/** Hành động chính của từng bước, luôn nằm trong tầm ngón tay. Chưa đủ mười tướng thì vẫn xem trước được kế hoạch. */
function Bar({s, act, extra}) {
  const back = STAGES[STAGES.indexOf(s.stage) - 1], n = ORDER.filter(id => s.draft[id].champion).length, bans = banNames(s).length, full = draftDone(s), own = mineOf(s), smart = full && s.stage === 'pick' && extra?.next(s), peek = s.stage === 'pick' && !full;
  const main = {
    setup: {name: 'Sang bước cấm', ok: setupReady(s), text: setupReady(s) ? `Lượt ${slotOf(s)}, ${s.intendedPrimary ?? 'chưa chọn tướng dự định'}` : `Còn thiếu ${missingSetup(s).join(', ')}`},
    ban: {name: 'Sang bước chọn', ok: true, text: bans ? `${bans} tướng đã bị cấm` : 'Chưa ghi lượt cấm, vẫn tiếp tục được'},
    pick: {name: smart ? 'Phân tích bằng AI' : full ? 'Xem kế hoạch trận' : own ? 'Xem trước kế hoạch' : 'Xem gợi ý chọn', ok: true, text: full ? 'Đủ mười tướng' : `${n}/10 tướng, kế tiếp ${nextSlot(s)}`},
  }[s.stage];
  if (!main) return null;
  return html`<div class="bar"><div class="bar-in">${back && html`<button type="button" class="icon-btn" aria-label=${`Quay lại bước ${NAMES[back].toLowerCase()}`} onClick=${() => act({type: 'GOTO', stage: back})}><${Icon} name="arrow-left" size=${20} /></button>`}<p aria-live="polite">${main.text}</p><${Btn} kind=${peek ? 'peek cta' : 'gold cta'} id="stage-confirm" disabled=${!main.ok} onClick=${() => { if (peek && !own) return toEngine(); act(peek ? {type: 'GOTO', stage: 'ready'} : {type: 'CONFIRM', stage: s.stage}); if (smart) extra.analyse(); }}>${main.name}<//></div></div>`;
}
const MENU = [['new', 'rotate-ccw', 'Trận mới', 'Giữ vị trí và tướng thường dùng'], ['reset', 'undo-2', 'Đặt lại', 'Xóa trận, vị trí và tướng thường dùng'], ['save', 'download', 'Lưu ra tệp', 'Trận này và dữ liệu đã chỉnh'], ['open', 'upload', 'Mở tệp đã lưu', 'Khôi phục từ tệp'], ['data', 'database', 'Cập nhật dữ liệu', 'Bản mới, tỉ lệ thắng, tướng mới']];
function Menu({onAct}) {
  const [open, setOpen] = useState(false), box = useRef(null), btn = useRef(null);
  useEffect(() => { if (!open) return; const off = e => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) { setOpen(false); if (e.type === 'keydown') btn.current?.focus(); } }; document.addEventListener('pointerdown', off); document.addEventListener('keydown', off); return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', off); }; }, [open]);
  return html`<div class="menu" ref=${box}><button ref=${btn} type="button" class="icon-btn" id="menu-button" aria-label="Mở menu" aria-expanded=${open} aria-haspopup="true" onClick=${() => setOpen(!open)}><${Icon} name="ellipsis-vertical" size=${20} /></button>${open && html`<div class="menu-list">${MENU.map(([id, icon, name, text]) => html`<button key=${id} type="button" data-menu=${id} onClick=${() => { setOpen(false); onAct(id); }}><${Icon} name=${icon} /><span>${name}<small>${text}</small></span></button>`)}</div>`}</div>`;
}
export function Dialog({title, onClose, children}) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; d.showModal(); d.querySelector('.sheet-head button').focus(); return () => { if (d.open) d.close(); }; }, []);
  return html`<dialog ref=${ref} class="box" aria-label=${title} onCancel=${e => { e.preventDefault(); onClose(); }} onClick=${e => { if (e.target === ref.current) onClose(); }}><div class="box-in"><div class="sheet-head"><h2>${title}</h2><button type="button" class="icon-btn" aria-label="Đóng" onClick=${onClose}><${Icon} name="x" size=${20} /></button></div>${children}</div></dialog>`;
}
/** Tệp lưu gồm trận đang mở và phần dữ liệu người chơi đã chỉnh. Kết quả phân tích được tính lại khi mở. */
export const saveText = (s, updates) => JSON.stringify({app: 'rift-suite', v: 2, match: s, updates}, null, 1);
function SaveBox({text, file, onClose}) {
  const [msg, setMsg] = useState('');
  const down = () => { const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(new Blob([text], {type: 'application/json'})), download: 'rift-strat-sao-luu.json'}); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); setMsg('Đã lưu tệp.'); };
  return html`<${Dialog} title="Lưu ra tệp" onClose=${onClose}><p class="note">Trình duyệt có thể xóa dữ liệu của tệp mở trực tiếp trên máy. Giữ một bản để khôi phục hoặc chuyển sang máy khác.</p><textarea id="export-text" readonly rows="7" aria-label="Nội dung đã lưu" value=${text} onFocus=${e => e.target.select()} /><div class="row">${file && html`<${Btn} kind="gold" icon="download" id="save-file" onClick=${down}>Tải tệp<//>`}<${Btn} kind=${file ? 'ghost' : 'gold'} icon="copy" onClick=${async () => setMsg(await copy(text) ? 'Đã sao chép.' : 'Trình duyệt chặn sao chép. Hãy chọn đoạn chữ và sao chép.')}>Sao chép<//></div>${msg && html`<p class="note" role="status">${msg}</p>`}<//>`;
}
function OpenBox({onLoad, onClose}) {
  const [text, setText] = useState(''), [err, setErr] = useState(''), file = useRef(null), load = raw => { let j; try { j = JSON.parse(raw); } catch { return setErr('Nội dung này không phải tệp của Rift Strat.'); } setErr(onLoad(j) ?? ''); };
  return html`<${Dialog} title="Mở tệp đã lưu" onClose=${onClose}><p class="note">Trận đang mở sẽ được thay thế, có thể hoàn tác.</p><input ref=${file} id="import-file" type="file" accept=".json,application/json" class="sr" tabindex="-1" aria-hidden="true" onChange=${async e => { const f = e.target.files[0]; if (f) load(await f.text()); e.target.value = ''; }} /><${Btn} kind="gold" icon="file-json" onClick=${() => file.current.click()}>Chọn tệp<//><textarea id="import-text" rows="5" value=${text} onInput=${e => setText(e.target.value)} placeholder="Hoặc dán nội dung đã sao chép" aria-label="Nội dung đã lưu" />${err && html`<p class="note bad" role="alert">${err}</p>`}<${Btn} icon="upload" id="import-confirm" disabled=${!text.trim()} onClick=${() => load(text)}>Mở nội dung đã dán<//><//>`;
}

/** Trận lần trước để quá lâu thì mở trận mới, vẫn hoàn tác được. */
function restore(base) {
  const raw = readJson(KEY.updates), saved = readJson(KEY.match);
  // Mở tệp HTML cũ sau khi đã chơi trên bản mới. Giữ nguyên cả hai khóa vì trận và dữ liệu đi cùng nhau.
  if (raw?.v > noUpdates().v || saved?.v > VERSION) return {now: newState(), updates: noUpdates(), past: [], newer: true};
  const updates = restoreUpdates(base, raw), data = applyUpdates(base, updates);
  const {state} = readState(saved, data, {pool: oldPool(readJson(KEY.pool))?.filter(n => data.champions[n])}), blank = newState();
  if (!state) return {now: blank, updates, past: []};
  return isStale(saved, Date.now()) && !isEmpty(state) ? {now: reduce(state, {type: 'NEW_MATCH'}), updates, past: [{now: state, updates}]} : {now: state, updates, past: []};
}
/** Ghi một mốc vào lịch sử trình duyệt để nút quay lại và vuốt quay lại đi đúng bước. Nơi mở tệp không cho ghi thì bỏ qua. */
const mark = (way, state) => { try { history[way](state, ''); } catch { /* bỏ qua */ } };
/** Bước nào cũng mở từ đầu trang; để trình duyệt tự nhớ chỗ cuộn thì nó nhảy vào giữa màn khác. */
const fromTop = () => { try { history.scrollRestoration = 'manual'; } catch { /* bỏ qua */ } };
const marked = () => { try { return history.state; } catch { return null; } };

export function Root({base, pictures, extra = null}) {
  const [h, dispatch] = useReducer(step, base, restore), {now: s, updates} = h, data = useMemo(() => applyUpdates(base, updates), [base, updates]);
  const act = useCallback(a => dispatch({...a, items: data.items}), [data.items]);
  const now = useRef(s), [layer, setLayer] = useState(null), [toast, setToast] = useState(null), main = useRef(null), seen = useRef(s.stage), popped = useRef(null), leaving = useRef(false);
  const newer = useRef(h.newer).current;
  const [matchSaved, setMatchSaved] = useState(true), [updatesSaved, setUpdatesSaved] = useState(true);
  now.current = s;
  const say = useCallback((text, undo = false) => setToast({text, undo}), []);
  const show = useCallback(x => { setLayer(x); mark(marked()?.layer ? 'replaceState' : 'pushState', {stage: now.current.stage, layer: true}); }, []);
  const close = useCallback(() => { setLayer(null); if (marked()?.layer) { leaving.current = true; mark('back'); } }, []);
  const pick = useCallback(target => show({kind: 'pick', target}), []);
  const setUpdates = useCallback(next => {
    const clean = restoreUpdates(base, next);
    dispatch({type: 'DATA', updates: clean, data: applyUpdates(base, clean)});
  }, [base]);
  // Ghi ngay trong lượt chạm, để đóng trang liền sau đó không mất lượt vừa ghi.
  useLayoutEffect(() => { if (!newer) setUpdatesSaved(write(KEY.updates, updates)); }, [updates]);
  useLayoutEffect(() => { if (!newer) setMatchSaved(write(KEY.match, {...s, at: Date.now()})); }, [s]);
  useEffect(() => {
    fromTop(); mark('replaceState', {stage: now.current.stage});
    const back = e => {
      if (leaving.current) { leaving.current = false; return; }
      setLayer(null);
      const to = e.state?.stage;
      if (to && to !== now.current.stage && canEnter(now.current, to)) { popped.current = to; act({type: 'GOTO', stage: to}); }
    };
    addEventListener('popstate', back);
    return () => removeEventListener('popstate', back);
  }, []);
  useEffect(() => {
    if (seen.current === s.stage) return;
    seen.current = s.stage;
    if (popped.current === s.stage) popped.current = null; else mark('pushState', {stage: s.stage});
    scrollTo(0, 0); main.current?.focus({preventScroll: true});
  }, [s.stage]);
  // Lab tính dần cho từng tướng trong lúc người chơi còn ở bước đầu, để lượt chọn đầu tiên không bị chậm.
  useEffect(() => {
    const jobs = chores(data), ask = window.requestIdleCallback ?? (f => setTimeout(f, 40)), stop = window.cancelIdleCallback ?? clearTimeout;
    const work = left => { do jobs.shift()?.(); while (jobs.length && left?.timeRemaining() > 8); if (jobs.length) id = ask(work); };
    let id = ask(work);
    return () => stop(id);
  }, [data]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.undo ? 8000 : 4000); return () => clearTimeout(t); }, [toast]);
  const restart = useCallback(kind => { act({type: kind === 'new' ? 'NEW_MATCH' : 'RESET'}); say(kind === 'new' ? 'Đã mở trận mới.' : 'Đã đặt lại trận và tướng thường dùng.', true); }, []);
  const load = json => {
    if (json?.app && (json.app !== 'rift-suite' || ![1, 2].includes(json.v) || json.updates != null && json.updates.v !== noUpdates().v)) return 'Không nhận ra phiên bản tệp đã lưu.';
    const issues = [], ours = json?.app === 'rift-suite', next = ours ? restoreUpdates(base, json.updates, issues) : updates, r = readState(ours ? json.match : json, applyUpdates(base, next), {pool: ours ? oldPool(json.pool) : null});
    if (!r.state) return r.issues[0];
    const issue = r.issues[0] ?? issues[0];
    close(); act({type: 'LOAD', state: r.state, updates: next}); say(issue ? `Đã mở tệp. ${issue}` : 'Đã mở tệp.', true);
    return null;
  };
  const menu = id => id === 'new' || id === 'reset' ? restart(id) : show({kind: id});
  const ctx = useMemo(() => ({data, base, pictures, s, act, pick, show, close, say, restart, updates, setUpdates, extra}), [data, s, updates, extra]), View = VIEW[s.stage], Top = extra?.Top;
  return html`<${App.Provider} value=${ctx}><a class="skip" href="#main">Tới nội dung chính</a>
    <header class="top"><div class="top-in"><div class="brand"><svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2 29 9.5v13L16 30 3 22.5v-13Z" fill="#1C2632" stroke="#D9B66F" stroke-width="1.6" /><path d="M10.5 22.5h3.700v-2.200a5.600 5.600 0 1 1 3.600 0v2.200h3.700" fill="none" stroke="#D9B66F" stroke-width="2" stroke-linejoin="round" /></svg><h1>Rift Strat Ω<small>Trợ lý trước trận</small></h1></div>
      <button type="button" class="patch" id="patch" aria-label="Cập nhật dữ liệu" onClick=${() => show({kind: 'data'})}>Bản ${data.patches[0]?.v ?? '?'}</button><button type="button" class="icon-btn" id="undo" aria-label="Hoàn tác" disabled=${!h.past.length} onClick=${() => { setToast(null); act({type: 'UNDO'}); }}><${Icon} name="undo-2" size=${19} /></button><${Menu} onAct=${menu} /></div><${Stages} s=${s} act=${act} /></header>
    <main id="main" ref=${main} tabindex="-1">${newer && html`<p role="alert" class="note bad">Dữ liệu trên máy thuộc phiên bản mới hơn. Không ghi đè. Hãy lưu trận này ra tệp trước khi đóng.</p>`}${(!matchSaved || !updatesSaved) && html`<p role="alert" class="note bad">Trình duyệt này không cho lưu. Hãy lưu ra tệp trước khi đóng trang.</p>`}${Top && html`<${Top} />`}<${View} key=${`${s.matchId}-${s.stage}`} /></main>
    <${Bar} s=${s} act=${act} extra=${extra} />
    ${layer?.kind === 'pick' && html`<${Picker} key=${JSON.stringify(layer.target)} target=${layer.target} onClose=${close} />`}
    ${layer?.kind === 'look' && html`<${Dialog} title=${layer.name} onClose=${close}><${Look} name=${layer.name} /><//>`}
    ${layer?.kind === 'data' && html`<${Dialog} title="Cập nhật dữ liệu" onClose=${close}><${UpdateBox} /><//>`}
    ${layer?.kind === 'save' && html`<${SaveBox} text=${saveText(s, updates)} file=${!extra} onClose=${close} />`}${layer?.kind === 'open' && html`<${OpenBox} onLoad=${load} onClose=${close} />`}
    ${layer?.kind === 'extra' && html`<${extra.Layer} layer=${layer} onClose=${close} />`}
    ${toast && html`<${Toast} toast=${toast} deep=${Boolean(layer)} onUndo=${() => { act({type: 'UNDO'}); setToast(null); }} onClose=${() => setToast(null)} />`}
  <//>`;
}
/** Bảng đang mở nằm trên cùng, nên thông báo phải nằm trong lớp trên cùng của trình duyệt mới thấy được. */
function Toast({toast, deep, onUndo, onClose}) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; try { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } catch { /* trình duyệt cũ: hiện như một khối thường */ } }, [toast, deep]);
  return html`<div ref=${ref} popover="manual" class=${cx('toast', !deep && 'up')} role="status"><span>${toast.text}</span>${toast.undo && html`<button type="button" class="linkish" id="toast-undo" onClick=${onUndo}>Hoàn tác</button>`}<button type="button" class="icon-btn small" aria-label="Đóng thông báo" onClick=${onClose}><${Icon} name="x" size=${16} /></button></div>`;
}

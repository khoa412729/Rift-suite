// Các mảnh giao diện dùng chung, lấy từ Rift Strat Ω. Preact và htm được nhúng sẵn trong trang nên file này chạy thẳng, không cần bước dịch.
import {ICONS} from './icons.js';
import {LANE_NAME, pct, date} from '../src/base.js';
export {LANE_NAME, pct, date};

const {preact, preactHooks, htm} = globalThis;
export const {createContext, render, Component} = preact;
export const {useState, useEffect, useLayoutEffect, useMemo, useRef, useReducer, useCallback, useId, useContext} = preactHooks;
export const html = htm.bind(preact.h);
export const cx = (...l) => l.filter(Boolean).join(' ');
/** Dữ liệu, trạng thái trận và các hành động chung. */
export const App = createContext(null);
export const useApp = () => useContext(App);

export const Icon = ({name, size = 18, class: c}) => html`<svg class=${cx('ico', c)} width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML=${{__html: ICONS[name] ?? ''}} />`;
export const LANE_ICON = {baron: 'axe', jungle: 'trees', mid: 'flame', dragon: 'crosshair', support: 'hand-heart'};

const initials = n => n.replace(/[^\p{L}\s]/gu, '').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';
/** Một ô trong ảnh ghép. Tướng hay trang bị tự thêm chưa có ảnh thì hiện chữ viết tắt. */
function Sprite({sheet, name, cls, title, style}) {
  const {data, pictures} = useApp(), book = pictures[sheet], from = data.items[name]?.like ?? name, at = book.order.indexOf(from), {cols} = book, rows = Math.ceil(book.order.length / cols);
  const pos = at >= 0 && {backgroundSize: `${cols * 100}% ${rows * 100}%`, backgroundPosition: `${cols > 1 ? at % cols / (cols - 1) * 100 : 0}% ${rows > 1 ? Math.floor(at / cols) / (rows - 1) * 100 : 0}%`};
  return html`<span class=${cx('pic', cls)} style=${style} title=${title} role=${title ? 'img' : undefined} aria-label=${title} aria-hidden=${title ? undefined : 'true'}>${pos ? html`<i class=${`sheet-${sheet}`} style=${pos} />` : html`<b>${initials(name)}</b>`}</span>`;
}
export const Face = ({name, size = 40, tone, dead, title}) => name ? html`<${Sprite} sheet="faces" name=${name} title=${title} cls=${cx('face', tone && `tone-${tone}`, dead && 'dead')} style=${{width: size, height: size}} />` : html`<span class=${cx('pic face void', tone && `tone-${tone}`)} style=${{width: size, height: size}} aria-hidden="true"><${Icon} name="plus" size=${Math.round(size * 0.42)} /></span>`;
export const Poster = ({name}) => html`<${Sprite} sheet="posters" name=${name} cls="poster" />`;
export const Glyph = ({name, size = 44, round}) => html`<${Sprite} sheet="icons" name=${name} cls=${cx('glyph', round && 'round')} style=${{width: size, height: size}} />`;

/** Khối nội dung. `fold` cho phép thu gọn. */
export function Module({title, icon, aside, note, fold, open: start = true, children, id, class: c}) {
  const [open, setOpen] = useState(start), key = useId(), head = html`${icon && html`<${Icon} name=${icon} class="mod-ico" />`}<span class="mod-title">${title}</span>${aside && html`<span class="mod-aside">${aside}</span>`}`;
  return html`<section class=${cx('module', c)} id=${id} aria-labelledby=${`${key}t`}>
    ${fold ? html`<h2 id=${`${key}t`} class="mod-h"><button type="button" class="mod-head fold" aria-expanded=${open} aria-controls=${`${key}b`} onClick=${() => setOpen(!open)}>${head}<${Icon} name="chevron-down" class=${cx('chev', open && 'up')} /></button></h2>` : html`<h2 id=${`${key}t`} class="mod-head">${head}</h2>`}
    ${(!fold || open) && html`<div class="mod-body" id=${`${key}b`}>${note && html`<p class="note">${note}</p>`}${children}</div>`}
  </section>`;
}
/** Phần mở rộng nhỏ nằm trong một khối. */
export function Fold({label, count, children, open: start = false}) {
  const [open, setOpen] = useState(start), key = useId();
  return html`<div class="foldbox"><button type="button" class="fold-btn" aria-expanded=${open} aria-controls=${key} onClick=${() => setOpen(!open)}><span>${label}</span>${count != null && html`<em>${count}</em>`}<${Icon} name="chevron-down" size=${16} class=${cx('chev', open && 'up')} /></button>${open && html`<div class="fold-body" id=${key}>${children}</div>`}</div>`;
}
export function Segmented({label, options, value, onChange, class: c}) {
  return html`<div class=${cx('seg', c)} role="group" aria-label=${label}>${options.map(o => html`<button key=${o.id} type="button" aria-pressed=${value === o.id} class=${cx(value === o.id && 'on', o.tone)} onClick=${() => onChange(o.id)}><span>${o.name}</span></button>`)}</div>`;
}
/** Bộ thẻ đi được bằng phím mũi tên. */
export function Tabs({label, tabs, value, onChange}) {
  const refs = useRef({}), move = (e, d) => { e.preventDefault(); const i = tabs.findIndex(t => t.id === value), next = tabs[(i + d + tabs.length) % tabs.length]; onChange(next.id); refs.current[next.id]?.focus(); };
  return html`<div class="tabs" role="tablist" aria-label=${label} onKeyDown=${e => e.key === 'ArrowRight' ? move(e, 1) : e.key === 'ArrowLeft' ? move(e, -1) : null}>${tabs.map(t => html`<button key=${t.id} ref=${el => { refs.current[t.id] = el; }} id=${`tab-${t.id}`} role="tab" type="button" aria-selected=${value === t.id} aria-controls=${`panel-${t.id}`} tabIndex=${value === t.id ? 0 : -1} class=${cx(value === t.id && 'on')} onClick=${() => onChange(t.id)}>${t.name}</button>`)}</div>`;
}
export const Btn = ({icon, children, kind = 'ghost', class: c, ...rest}) => html`<button type="button" class=${cx('btn', kind, c)} ...${rest}>${icon && html`<${Icon} name=${icon} size=${17} />`}${children && html`<span>${children}</span>`}</button>`;
export const Tag = ({tone, icon, children}) => html`<span class=${cx('tag', tone)}>${icon && html`<${Icon} name=${icon} size=${13} />`}${children}</span>`;
export const Lane = ({lane, guess}) => lane ? html`<span class=${cx('lane', guess && 'guess')}><${Icon} name=${LANE_ICON[lane]} size=${14} />${LANE_NAME[lane]}${guess && html`<em aria-label="tạm xếp">?</em>`}</span>` : html`<span class="lane guess">Chưa rõ vị trí</span>`;

const SRC = {stat: 'Số liệu', counter: 'Khắc chế', pair: 'Phối hợp', team: 'Đội hình', kit: 'Bộ chiêu', turn: 'Lượt chọn', own: 'Sở trường'};
/** Nhận định này nói về điều gì. */
export const Src = ({src}) => html`<span class=${cx('src', `src-${src}`)}>${SRC[src]}</span>`;
export const Level = ({value, max = 3, tone}) => html`<span class=${cx('level', tone)} aria-hidden="true">${Array.from({length: max}, (_, i) => html`<i key=${i} class=${i < value ? 'on' : ''} />`)}</span>`;
export const Empty = ({icon = 'info', children}) => html`<p class="empty"><${Icon} name=${icon} size=${17} /><span>${children}</span></p>`;
export const vnOf = data => n => data.items[n]?.vn ?? data.runes[n]?.vn ?? data.spells[n] ?? n;

/** Dòng lượt chọn B1 tới R5: dấu nhận diện của ứng dụng, dùng ở bước thiết lập và bước chọn. */
export function Rail({rounds, side, mine, current, filled}) {
  return html`<ol class="rail" aria-label="Thứ tự chọn tướng">${rounds.map((ids, r) => html`<li key=${r} class="rail-round">${ids.map(id => { const s = side(id), own = id === mine;
    return html`<span key=${id} class=${cx('rail-pick', s, own && 'own', current === id && 'now', filled?.(id) && 'done')}><b>${id}</b><span class="sr">${own ? 'lượt của bạn' : s === 'ally' ? 'đội ta' : s === 'enemy' ? 'đội địch' : 'chưa chọn bên'}</span></span>`; })}</li>`)}</ol>`;
}
/** Cuộn tới một khối mà không để thanh trên che mất tiêu đề của nó. */
export const scrollBelowTop = el => scrollTo({top: el.getBoundingClientRect().top + scrollY - document.querySelector('.top').offsetHeight - 12, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* mở từ tệp thì một số trình duyệt chặn, thử cách cũ */ }
  const box = Object.assign(document.createElement('textarea'), {value: text, readOnly: true});
  box.className = 'sr'; (document.querySelector('dialog[open]') ?? document.body).append(box); box.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  box.remove();
  return ok;
}

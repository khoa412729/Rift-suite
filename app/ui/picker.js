// Bảng chọn tướng dùng chung: tướng dự định, tướng thường dùng, lượt cấm và lượt chọn đều mở cùng một bảng.
import {html, Icon, Face, LANE_ICON, LANE_NAME, useApp, useEffect, useMemo, useRef, useState, cx} from './kit.js';
import {search} from '../src/search.js';
import {roster, playsRole, mainLane, quickPicks} from '../src/advise.js';
import {backupPool, banNames, following, sideOf, slotHolding, slotOf, UNKNOWN} from '../src/state.js';

const OUT = 'Đã bị cấm';
/** Mỗi loại bảng chọn: tiêu đề, giá trị đang có, tướng nào không chọn được và vì sao. */
function setup(target, s, act) {
  const banned = banNames(s);
  if (target.kind === 'primary') return {title: 'Tướng dự định', value: s.intendedPrimary, extra: {id: null, name: 'Chưa chọn tướng', text: 'Vẫn sang được bước cấm'}, pick: n => act({type: 'SETUP', change: {intendedPrimary: n}}), block: () => null, filter: true};
  if (target.kind === 'pool') return {title: 'Tướng thường dùng', multi: true, has: n => s.championPool.includes(n), pick: n => act({type: 'POOL_TOGGLE', name: n}), block: n => n === s.intendedPrimary ? 'Đang là tướng dự định' : null, filter: true};
  if (target.kind === 'ban') {
    const key = target.side === 'ally' ? 'allyBans' : 'enemyBans';
    return {title: target.mine ? 'Lượt cấm của bạn' : `${target.side === 'ally' ? 'Đội ta' : 'Đội địch'} cấm, lượt ${target.i + 1}`, tone: target.side, value: s[key][target.i], extra: target.mine ? null : {id: UNKNOWN, name: 'Không rõ', text: 'Có cấm nhưng không ghi lại được'}, clear: 'Bỏ trống lượt này', filter: true,
      pick: n => act({type: 'BAN', side: target.side, i: target.i, name: n, mine: target.mine}), block: n => { const at = s[key].findIndex((x, i) => x === n && i !== target.i); return at >= 0 ? `Đội này đã cấm ở lượt ${at + 1}` : slotHolding(s, n) ? `Đã được chọn ở ${slotHolding(s, n)}` : null; }};
  }
  const mine = target.id === slotOf(s);
  return {title: `${target.id} · ${mine ? 'Lượt của bạn' : sideOf(s, target.id) === 'ally' ? 'Đội ta' : 'Đội địch'}`, tone: mine ? 'own' : sideOf(s, target.id), value: s.draft[target.id].champion, clear: 'Bỏ trống lượt này', filter: true, first: mine ? quickPicks(s) : null,
    pick: n => act({type: 'PICK', id: target.id, name: n}), block: n => { const at = slotHolding(s, n); return banned.includes(n) ? OUT : at && at !== target.id ? `Đã được chọn ở ${at}` : null; }};
}

export function Picker({target: first, onClose}) {
  const {data, s, act} = useApp(), [target, setTarget] = useState(first), cfg = setup(target, s, act), ref = useRef(null), box = useRef(null), list = useRef(null);
  const [q, setQ] = useState(''), [role, setRole] = useState(target.kind === 'pool' && s.playerRole && !s.overrides.poolAllRoles ? s.playerRole : 'all'), all = useMemo(() => roster(data), [data]);
  const center = () => { const l = ref.current.querySelector('.role-filter'), on = l?.querySelector('.on'); if (on) l.scrollLeft = on.offsetLeft - (l.clientWidth - on.offsetWidth) / 2; };
  useEffect(center, [role]);
  useEffect(() => {
    const d = ref.current; d.showModal(); center();
    // Máy có chuột thì đưa con trỏ vào ô tìm; điện thoại thì không, để bàn phím không che lưới tướng.
    if (matchMedia('(pointer: fine)').matches) box.current?.focus(); else d.querySelector('.sheet-head button').focus();
    return () => { if (d.open) d.close(); };
  }, []);
  const plays = n => role === 'all' || playsRole(data, n, role), found = q.trim() ? search(data, q, 40) : all, names = found.filter(plays), yours = !q.trim() && cfg.first ? cfg.first.filter(plays) : [], rest = names.filter(n => !yours.includes(n));
  const choose = n => { if (n && n !== UNKNOWN && cfg.block(n)) return; const next = n && following(s, target); cfg.pick(n); if (!cfg.multi && !next) return onClose(); if (next) { setTarget(next); list.current.scrollTop = 0; } if (q) { setQ(''); box.current?.focus(); } };
  const walk = e => {
    // Enter và phím mũi tên còn dành cho bộ gõ.
    if (e.isComposing || e.keyCode === 229) return;
    const rows = [...list.current.querySelectorAll('button:not(:disabled)')], i = rows.indexOf(document.activeElement), cols = getComputedStyle(list.current.querySelector('.pick-grid') ?? list.current).gridTemplateColumns.split(' ').length || 1;
    const go = {ArrowDown: cols, ArrowUp: -cols, ArrowRight: 1, ArrowLeft: -1}[e.key];
    if (e.key === 'Enter' && document.activeElement === box.current) { const n = [...yours, ...rest].find(x => !cfg.block(x)); if (n && q.trim()) { e.preventDefault(); choose(n); } return; }
    if (!go || document.activeElement === box.current && !e.key.startsWith('ArrowD')) return;
    e.preventDefault(); (i < 0 ? rows[0] : rows[Math.max(0, Math.min(rows.length - 1, i + go))])?.focus();
  };
  const row = n => {
    const why = cfg.block(n), on = cfg.multi ? cfg.has(n) && !why : cfg.value === n, lane = mainLane(data, n);
    return html`<button key=${n} type="button" class=${cx('pick-row', on && 'on')} disabled=${Boolean(why)} role=${cfg.multi ? 'checkbox' : undefined} aria-checked=${cfg.multi ? on : undefined} aria-pressed=${cfg.multi ? undefined : on} onClick=${() => choose(n)} data-champion=${n}>
      ${cfg.multi && html`<span class=${cx('check', on && 'on')}>${on && html`<${Icon} name="check" size=${14} />`}</span>`}<${Face} name=${n} size=${38} dead=${why === OUT} /><span class="pick-name"><strong>${n}</strong><small>${why ?? (lane ? LANE_NAME[lane] : 'Chưa có số liệu')}${!why && role === 'all' && s.playerRole && target.kind === 'pool' && !playsRole(data, n, s.playerRole) ? ' · trái vị trí' : ''}</small></span>${on && !cfg.multi && html`<${Icon} name="check" size=${17} class="gold" />`}</button>`;
  };
  const plain = (name, text, icon, on, go) => html`<button type="button" class=${cx('pick-row plain', on && 'on')} aria-pressed=${on} onClick=${go}><span class="pic face void" style=${{width: 38, height: 38}}><${Icon} name=${icon} size=${16} /></span><span class="pick-name"><strong>${name}</strong><small>${text}</small></span></button>`;
  return html`<dialog ref=${ref} class=${cx('sheet', cfg.tone && `tone-${cfg.tone}`)} aria-label=${cfg.title} onCancel=${e => { e.preventDefault(); onClose(); }} onClick=${e => { if (e.target === ref.current) onClose(); }} onKeyDown=${walk}>
    <div class="sheet-in">
      <div class="sheet-head"><div><h2>${cfg.title}</h2></div><button type="button" class="icon-btn" aria-label="Đóng" onClick=${onClose}><${Icon} name="x" size=${20} /></button></div>
      <label class="search"><${Icon} name="search" /><input ref=${box} id="champion-search" type="search" value=${q} placeholder="Tìm theo tên tướng" aria-label="Tìm theo tên tướng" autocomplete="off" spellcheck="false" enterkeyhint="search" onInput=${e => setQ(e.target.value)} />${q && html`<button type="button" class="icon-btn small" aria-label="Xóa ô tìm" onClick=${() => { setQ(''); box.current?.focus(); }}><${Icon} name="x" size=${16} /></button>`}</label>
      ${cfg.filter && html`<div class="role-filter" role="group" aria-label="Lọc theo vị trí">${['all', ...Object.keys(LANE_NAME)].map(l => html`<button key=${l} type="button" aria-pressed=${role === l} class=${cx(role === l && 'on')} data-filter=${l} onClick=${() => { setRole(l); if (target.kind === 'pool') act({type: 'OVERRIDE', change: {poolAllRoles: l === 'all'}}); }}>${l === 'all' ? 'Tất cả' : html`<${Icon} name=${LANE_ICON[l]} size=${15} />${LANE_NAME[l]}`}</button>`)}</div>`}
      <div class="sheet-list" ref=${list}>
        ${!q.trim() && (cfg.extra || cfg.clear && cfg.value) && html`<div class="pick-extra">${cfg.extra && plain(cfg.extra.name, cfg.extra.text, cfg.extra.id === UNKNOWN ? 'eye' : 'ellipsis-vertical', cfg.value === cfg.extra.id, () => choose(cfg.extra.id))}${cfg.clear && cfg.value && plain(cfg.clear, 'Xóa tướng đang ghi', 'x', false, () => { cfg.pick(null); onClose(); })}</div>`}
        ${yours.length > 0 && html`<h3 class="pick-h">Tướng của bạn</h3><div class="pick-grid">${yours.map(row)}</div><h3 class="pick-h">Toàn bộ tướng</h3>`}
        <div class="pick-grid">${rest.map(row)}</div>
        ${!names.length && html`<p class="empty"><${Icon} name="search" size=${17} /><span>${found.length ? `Không có tướng phù hợp ở vị trí ${LANE_NAME[role]}. Chọn “Tất cả” để xem các vị trí khác.` : `Không tìm thấy “${q}”.`}</span></p>`}
      </div>
      ${cfg.multi && html`<div class="sheet-foot"><span>${backupPool(s).length} tướng thường dùng</span><button type="button" class="btn gold" onClick=${onClose}>Xong</button></div>`}
    </div>
  </dialog>`;
}

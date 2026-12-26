// Bước cấm: tướng dự định, tướng nên cấm, lượt cấm thực tế và ảnh hưởng của chúng.
import {html, Module, Icon, Face, Btn, Src, Fold, Empty, Level, pct, useApp, useMemo, cx, LANE_NAME} from './kit.js';
import {UNKNOWN, backupPool, banNames} from '../src/state.js';
import {rates, mainLane, rankBans, counterMatrix, banImpact, metaRows} from '../src/advise.js';

function PrimaryCard() {
  const {data, s, pick} = useApp(), n = s.intendedPrimary, own = s.championPool.length > 0, banned = n && banNames(s).includes(n), r = n && rates(data, n, s.playerRole);
  return html`<section class=${cx('primary-card', banned && 'is-banned')} aria-label="Tướng dự định">
    ${n ? html`<${Face} name=${n} size=${76} dead=${banned} />` : html`<span class="pic face void" style=${{width: 76, height: 76}}><${Icon} name="crown" size=${28} /></span>`}
    <div class="primary-text"><span class="eyebrow gold">Tướng dự định</span><h2>${n ?? 'Chưa chọn tướng'}</h2><p>${banned ? own ? 'Đã bị cấm. Hãy dùng tướng thường dùng hoặc chọn lại.' : 'Đã bị cấm. Hãy chọn tướng khác.' : n ? data.champions[n].role : own ? 'Gợi ý cấm đang tính theo các tướng thường dùng.' : 'Gợi ý cấm đang tính theo tỉ lệ thắng, chọn và cấm chung.'}</p>${r && !banned && html`<p class="stats">${LANE_NAME[s.playerRole]}: thắng ${pct(r.win)}, được chọn ${pct(r.pick)}</p>`}</div>
    <button type="button" class="icon-btn" aria-label=${n ? 'Đổi tướng dự định' : 'Chọn tướng dự định'} onClick=${() => pick({kind: 'primary'})}><${Icon} name="chevron-right" size=${20} /></button>
  </section>`;
}
function PoolOverview() {
  const {data, s, pick} = useApp(), bans = banNames(s), pool = backupPool(s), alive = pool.filter(n => !bans.includes(n)).length;
  if (!pool.length) return null;
  return html`<${Module} title="Tướng thường dùng" icon="users" aside=${`Còn ${alive}/${pool.length}`} id="pool-overview">
    <ul class="pool-grid">${pool.map(n => { const r = rates(data, n, s.playerRole), out = bans.includes(n); return html`<li key=${n} class=${cx('pool-tile', out && 'out')}><${Face} name=${n} size=${44} dead=${out} /><div><strong>${n}</strong><small>${out ? 'Đã bị cấm' : r ? `Thắng ${pct(r.win)} · Chọn ${pct(r.pick)}` : `Chưa có số liệu ở ${LANE_NAME[s.playerRole]}`}</small></div></li>`; })}</ul>
    <${Btn} icon="plus" kind="dash" onClick=${() => pick({kind: 'pool'})}>Sửa danh sách<//>
  <//>`;
}
const Why = ({list}) => html`<ul class="why">${list.map((w, i) => html`<li key=${i}><span>${w.text}</span><${Src} src=${w.src} /></li>`)}</ul>`;
const PART = [['primary', 'Khắc chế tướng dự định'], ['pool', 'Khắc chế tướng thường dùng'], ['meta', 'Hay bị cấm']];
function Matrix({s, data, foes}) {
  const m = counterMatrix(data, s, foes);
  return html`<div class="scroll-x"><table class="matrix"><caption class="sr">Mức gây khó của từng tướng nên cấm với tướng của bạn</caption><thead><tr><th scope="col">Tướng địch</th>${m.cols.map(c => html`<th key=${c} scope="col"><${Face} name=${c} size=${28} title=${c} /></th>`)}</tr></thead>
    <tbody>${m.rows.map(r => html`<tr key=${r.name}><th scope="row"><${Face} name=${r.name} size=${28} /><span>${r.name}</span></th>${r.cells.map(c => html`<td key=${c.name} class=${`lv${c.level}`} title=${c.text ?? 'Không có khắc chế đáng kể'}>${['·', 'Nhẹ', 'Vừa', 'Nặng'][c.level]}</td>`)}</tr>`)}</tbody></table></div>`;
}
function BanEngine() {
  const {data, s, act, pick, extra} = useApp(), list = useMemo(() => rankBans(data, s, 5), [data, s]), [top, ...rest] = list, full = !s.allyBans.includes(null) && !s.myBan, meta = metaRows(data, s.playerRole, 8), Extra = extra?.Ban;
  const put = name => act({type: 'BAN', side: 'ally', name, mine: true});
  return html`<${Module} title="Gợi ý cấm" icon="ban" id="ban-engine" class="lead">
    ${s.myBan ? html`<div class="rec"><${Face} name=${s.myBan} size=${72} tone="enemy" dead /><div class="rec-text"><span class="eyebrow">Bạn đã cấm</span><strong class="rec-name" id="my-ban">${s.myBan}</strong><span class="rec-sub">Các lượt cấm còn lại là của đồng đội.</span></div></div>
      <${Btn} icon="undo-2" onClick=${() => act({type: 'BAN', side: 'ally', i: s.allyBans.indexOf(s.myBan), name: null})}>Đổi lượt cấm của bạn<//>`
    : top ? html`<div class="rec"><${Face} name=${top.name} size=${72} tone="enemy" /><div class="rec-text"><span class="eyebrow">Nên cấm</span><strong class="rec-name" id="recommended-ban">${top.name}</strong><span class="rec-sub">${data.champions[top.name].role}</span></div></div>
      <${Why} list=${top.why} />
      <div class="parts" aria-label="Lý do chính">${PART.filter(([k]) => top.parts[k]).map(([k, name]) => html`<span key=${k}>${name}<${Level} value=${top.parts[k]} /></span>`)}</div>
      <${Btn} kind="ally" icon="ban" id="ban-now" disabled=${full} onClick=${() => put(top.name)}>${full ? 'Đội ta đã đủ năm lượt cấm' : `Cấm ${top.name}`}<//>
      <h3 class="label">Nếu ${top.name} đã bị cấm</h3>
      <ul class="alts">${rest.slice(0, 2).map(x => html`<li key=${x.name}><${Face} name=${x.name} size=${40} /><div><strong>${x.name}</strong><small>${x.why[0].text}</small></div><button type="button" class="icon-btn" disabled=${full} aria-label=${`Cấm ${x.name}`} onClick=${() => put(x.name)}><${Icon} name="ban" /></button></li>`)}</ul>
      <${Btn} icon="search" id="ban-other" disabled=${full} aria-haspopup="dialog" onClick=${() => pick({kind: 'ban', side: 'ally', i: s.allyBans.indexOf(null), mine: true})}>Bạn cấm tướng khác<//>`
    : html`<${Empty}>Không còn tướng nào cần gợi ý cấm.<//>`}
    ${Extra && html`<${Extra} />`}
    ${list.length > 0 && (s.intendedPrimary || s.championPool.length > 0) && html`<${Fold} label="Bảng khắc chế"><${Matrix} s=${s} data=${data} foes=${list.map(x => x.name)} /><//>`}
    <${Fold} label=${`Tướng phổ biến ở ${LANE_NAME[s.playerRole]}`}><div class="scroll-x"><table class="matrix meta"><caption class="sr">Số liệu các tướng ở vị trí ${LANE_NAME[s.playerRole]}</caption><thead><tr><th scope="col">Tướng</th><th scope="col">Thắng</th><th scope="col">Chọn</th><th scope="col">Cấm</th></tr></thead><tbody>${meta.map(r => html`<tr key=${r.name}><th scope="row"><${Face} name=${r.name} size=${28} /><span>${r.name}</span></th><td>${pct(r.win)}</td><td>${pct(r.pick)}</td><td>${pct(r.ban)}</td></tr>`)}</tbody></table></div><//>
  <//>`;
}

function BanRow({side}) {
  const {s, pick} = useApp(), list = side === 'ally' ? s.allyBans : s.enemyBans, name = side === 'ally' ? 'Đội ta cấm' : 'Đội địch cấm';
  return html`<div class=${cx('ban-team', side)}><h3><${Icon} name=${side === 'ally' ? 'shield' : 'swords'} size=${16} />${name}<em>${list.filter(Boolean).length}/5</em></h3><div class="ban-slots">${list.map((n, i) => html`<button key=${i} type="button" class=${cx('ban-slot', n && 'filled')} aria-haspopup="dialog" aria-label=${`${name}, lượt ${i + 1}: ${n === UNKNOWN ? 'không rõ' : n ?? 'chưa ghi'}`} onClick=${() => pick({kind: 'ban', side, i})} data-ban=${`${side}-${i}`}>
    ${n === UNKNOWN ? html`<span class="pic face void unknown" style=${{width: 48, height: 48}}><b>?</b></span>` : n ? html`<${Face} name=${n} size=${48} dead />` : html`<${Face} size=${48} tone=${side} />`}<small>${n === UNKNOWN ? 'Không rõ' : n && n === s.myBan ? 'Của bạn' : n ?? `Lượt ${i + 1}`}</small></button>`)}</div></div>`;
}
function Impact() {
  const {data, s} = useApp(), x = useMemo(() => banImpact(data, s), [data, s]);
  const pool = s.championPool.length;
  if (!x.unique || !s.intendedPrimary && !pool && !x.lines.length) return null;
  return html`<${Module} title="Ảnh hưởng của lượt cấm" icon="scan-line" id="ban-impact">
    <dl class="numbers"><div><dt>Tướng đã cấm</dt><dd id="unique-bans">${x.unique}</dd></div>${pool > 0 && html`<div><dt>Tướng thường dùng còn lại</dt><dd>${x.left.length}<small>/${pool}</small></dd></div>`}<div><dt>Khắc chế đã loại</dt><dd class=${x.removed.length ? 'ok' : ''}>${x.removed.length}</dd></div></dl>
    ${x.lines.length > 0 && html`<ul class="bullets">${x.lines.map((l, i) => html`<li key=${i}>${l}</li>`)}</ul>`}
    ${x.removed.length > 0 && html`<h3 class="label">Khắc chế đã bị loại</h3><ul class="mini">${x.removed.slice(0, 4).map(r => html`<li key=${r.name}><${Face} name=${r.name} size=${30} dead /><span><strong>${r.name}</strong> từng gây khó cho ${r.eases.slice(0, 3).join(', ')}${r.eases.length > 3 ? ` và ${r.eases.length - 3} tướng khác` : ''}</span></li>`)}</ul>`}
    ${x.remain.length > 0 && html`<h3 class="label">Mối lo còn lại</h3><ul class="mini">${x.remain.map(r => html`<li key=${r.name}><${Face} name=${r.name} size=${30} tone="enemy" /><span><strong>${r.name}</strong> ${r.own?.value >= 1.5 ? `khắc chế ${s.intendedPrimary}` : `gây khó cho ${r.hurt.length} tướng thường dùng`}${mainLane(data, r.name) ? `, thường ở vị trí ${LANE_NAME[mainLane(data, r.name)]}` : ''}</span></li>`)}</ul>`}
  <//>`;
}
export function Ban() {
  return html`<div class="stage two"><div class="col"><${PrimaryCard} /><${BanEngine} /></div><div class="col"><${Module} title="Tướng đã cấm" icon="list-checks" id="actual-bans"><${BanRow} side="ally" /><${BanRow} side="enemy" /><//><${Impact} /><${PoolOverview} /></div></div>`;
}

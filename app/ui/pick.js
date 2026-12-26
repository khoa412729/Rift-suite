// Bước chọn: mười lượt chọn theo sáu vòng và gợi ý tính lại sau mỗi thay đổi.
import {html, Module, Icon, Face, Btn, Tag, Src, Fold, Empty, Rail, Segmented, useApp, useMemo, cx, LANE_NAME} from './kit.js';
import {LANES} from '../src/base.js';
import {ORDER, ROUNDS, UNKNOWN, banNames, nextSlot, sideOf, slotHolding, slotOf} from '../src/state.js';
import {brief, pickTurn, resolveRoles, seats, quickPicks} from '../src/advise.js';

function Recap() {
  const {s} = useApp(), row = (list, side) => html`<div class=${cx('recap', side)}><span>${side === 'ally' ? 'Đội ta' : 'Đội địch'}</span>${list.map((n, i) => n === UNKNOWN ? html`<span key=${i} class="pic face void unknown" style=${{width: 34, height: 34}} title="Không rõ"><b>?</b></span>` : n ? html`<${Face} key=${i} name=${n} size=${34} dead title=${n} />` : html`<span key=${i} class="pic face void" style=${{width: 34, height: 34}} title="Chưa ghi" />`)}</div>`;
  return html`<${Module} title="Tướng đã cấm" icon="ban" fold open=${false} aside=${`${banNames(s).length} tướng`} id="ban-recap">${row(s.allyBans, 'ally')}${row(s.enemyBans, 'enemy')}<//>`;
}
function Slot({id, roles, current}) {
  const {s, act, pick, extra} = useApp(), x = s.draft[id], side = sideOf(s, id), mine = id === slotOf(s), guess = roles[id] && !roles[id].sure ? roles[id].role : null;
  return html`<div class=${cx('slot', side, mine && 'own', current && 'now', x.champion && 'filled', x.champion && extra?.unsure.has(x.champion) && 'unsure')} data-slot=${id}>
    <button type="button" class="slot-main" onClick=${() => pick({kind: 'slot', id})} aria-haspopup="dialog" aria-label=${`${id}, ${mine ? 'lượt của bạn' : side === 'ally' ? 'đội ta' : 'đội địch'}: ${x.champion ?? 'chưa chọn'}`}><${Face} name=${x.champion} size=${44} tone=${mine ? 'own' : side} /><span class="slot-text"><span class="slot-id">${id}${mine ? ' · Bạn' : ''}${current ? html`<em>Đang chọn</em>` : ''}</span><strong>${x.champion ?? 'Chọn tướng'}</strong></span></button>
    <label class=${cx('slot-role', guess && 'guess')}><span class="sr">Vị trí của ${id}</span><select id=${`role-${id}`} value=${x.role ?? ''} onChange=${e => act({type: 'ROLE', id, role: e.target.value || null})}>${!mine && html`<option value="">${guess ? `${LANE_NAME[guess]}?` : 'Vị trí'}</option>`}${LANES.map(l => html`<option key=${l} value=${l} disabled=${!mine && side === 'ally' && l === s.playerRole}>${LANE_NAME[l]}</option>`)}</select><${Icon} name="chevron-down" size=${14} /></label>
  </div>`;
}
/** Lượt kế tiếp là của người khác: gợi ý cho đồng đội, hoặc đoán lượt của đội địch. */
function Next({x}) {
  const {act} = useApp(), ally = x.side === 'ally', put = name => act({type: 'PICK', id: x.id, name});
  if (!x.picks.length) return null;
  return html`<div class="quick next"><span class="quick-h">${ally ? `Gợi ý cho đồng đội ở ${x.id}` : `Đội địch có thể chọn ở ${x.id}`}</span><ul class="alts">${x.picks.map(p => html`<li key=${p.name}><${Face} name=${p.name} size=${38} tone=${x.side} /><div><strong>${p.name}<em>${LANE_NAME[p.lane]}</em></strong><small>${p.text}${p.answer ? ` Đáp trả bằng ${p.answer}.` : ''}</small></div><button type="button" class="icon-btn" aria-label=${`Ghi ${p.name} vào ${x.id}`} onClick=${() => put(p.name)}><${Icon} name="plus" /></button></li>`)}</ul>${x.pair && html`<p class="note"><strong>Hai lượt liền nhau: ${x.pair.names.join(' và ')}.</strong> ${x.pair.why}</p>`}</div>`;
}
function Live({turn: t}) {
  const {data, s, act} = useApp(), mine = slotOf(s), now = nextSlot(s), roles = useMemo(() => resolveRoles(data, s, seats(s)), [data, s]), place = n => { const i = t.ranks.pool.findIndex(x => x.name === n); return i < 0 ? 99 : i; }, quick = quickPicks(s).sort((a, b) => place(a) - place(b));
  return html`<${Module} title="Đội hình" icon="swords" id="live-draft" class="lead">
    <${Rail} rounds=${ROUNDS} side=${id => sideOf(s, id)} mine=${mine} current=${now} filled=${id => s.draft[id].champion} />
    <div class="rounds">${ROUNDS.map((ids, r) => html`<div key=${r} class="round"><span class="round-n">Vòng ${r + 1}</span><div class=${cx('round-slots', ids.length > 1 && 'pair')}>${ids.map(id => html`<${Slot} key=${id} id=${id} roles=${roles} current=${id === now} />`)}</div>
      ${ids.includes(mine) && quick.length > 0 && html`<div class="quick"><span class="quick-h">Chọn nhanh cho ${mine}</span><div class="quick-row">${quick.map(n => html`<button key=${n} type="button" class=${cx('quick-btn', s.draft[mine].champion === n && 'on', t.best?.name === n && 'best')} aria-pressed=${s.draft[mine].champion === n} data-quick=${n} onClick=${() => act({type: 'PICK', id: mine, name: s.draft[mine].champion === n ? null : n})}><${Face} name=${n} size=${40} tone=${n === s.intendedPrimary ? 'own' : null} /><small>${n}</small></button>`)}</div></div>`}
      ${t.next && ids.includes(t.next.id) && html`<${Next} x=${t.next} />`}
    </div>`)}</div>
  <//>`;
}
const TONE = ['bad', 'mid', 'good', 'best'];
export const Fit = ({x}) => html`<span class=${cx('fit', TONE[x.level])}><span class="fit-bar"><i style=${{width: `${Math.max(4, x.fit)}%`}} /></span><b>${x.tier}</b></span>`;
export const Reasons = ({list}) => html`<ul class="why">${list.map((r, i) => html`<li key=${i} class=${r.score < 0 ? 'neg' : 'pos'}><${Icon} name=${r.score < 0 ? 'triangle-alert' : 'check'} size=${15} /><span>${r.text}</span><${Src} src=${r.src} /></li>`)}</ul>`;

function Option({x, onTake, mine, why}) {
  const {s} = useApp(), {good, risk} = brief(x, why), text = good.map(r => r.text).join(' ') || null;
  return html`<li class="option"><div class="option-top"><${Face} name=${x.name} size=${42} tone=${x.primary ? 'own' : null} /><div class="option-text"><strong>${x.name}${x.primary && html`<${Tag} tone="gold">Dự định<//>`}${x.offRole && html`<${Tag}>Trái vị trí<//>`}</strong><${Fit} x=${x} /></div><button type="button" class="icon-btn" disabled=${Boolean(x.taken)} onClick=${() => onTake(x.name)} aria-label=${x.taken ? `${x.name} đã được chọn ở ${x.taken}` : `Chọn ${x.name} ở ${mine}`}><${Icon} name=${s.draft[mine].champion === x.name ? 'check' : 'plus'} /></button></div>
    <p>${x.taken ? `Lúc tới lượt bạn vẫn còn, sau đó ${x.taken} đã chọn.` : text ?? 'Không có điểm nào nổi bật hơn.'}${risk ? html` <span class="risk">${risk.text}</span>` : ''}</p></li>`;
}
function Engine({turn: t}) {
  const {s, act, extra} = useApp(), mine = slotOf(s), {best} = t, take = name => act({type: 'PICK', id: mine, name}), {scope} = s.overrides, chosen = s.draft[mine].champion, Extra = extra?.Pick;
  const others = html`<ol class="options" id="pick-others">${t.others.map(x => html`<${Option} key=${x.name} x=${x} onTake=${take} mine=${mine} why=${t.why} />`)}</ol>`, seen = Object.keys(t.v.draft.enemies).length, mates = Object.keys(t.v.draft.allies).length;
  return html`<${Module} title="Gợi ý chọn" icon="brain" id="pick-engine">
    <${Segmented} label="Tính theo" value=${scope} onChange=${v => act({type: 'OVERRIDE', change: {scope: v}})} options=${[{id: 'turn', name: 'Lượt của bạn'}, {id: 'full', name: 'Cả đội hình'}]} />
    <p class="note" id="scope-note">${scope === 'turn' ? `Trước lượt ${mine}: ${seen} tướng địch, ${mates} đồng đội.${t.v.hidden.length ? ` Chưa tính ${t.v.hidden.length} tướng chọn sau bạn.` : ''}` : `Toàn bộ đội hình đang ghi: ${seen} tướng địch, ${mates} đồng đội.`}</p>
    ${best ? html`
      <div class="rec"><${Face} name=${best.name} size=${72} tone="own" /><div class="rec-text"><span class="eyebrow gold">Nên chọn</span><strong class="rec-name" id="recommended-pick">${best.name}</strong><${Fit} x=${best} /></div></div>
      <${Reasons} list=${[...t.why.good, ...t.why.bad]} />
      <${Btn} kind="gold" icon=${chosen === best.name ? 'check' : 'plus'} id="pick-now" disabled=${Boolean(best.taken) || chosen === best.name} onClick=${() => take(best.name)}>${chosen === best.name ? `Đã chọn ${best.name} ở ${mine}` : best.taken ? `${best.taken} đã chọn ${best.name}` : `Chọn ${best.name} ở ${mine}`}<//>
      ${chosen && chosen !== best.name && t.mine && html`<div class="my-pick"><${Face} name=${chosen} size=${36} tone="own" /><p><strong>Bạn đang chọn ${chosen}.</strong> ${t.mine.tier}. ${t.mine.reasons.find(r => !['main', 'meta'].includes(r.kind))?.text ?? ''}</p></div>`}
      ${Extra && html`<${Extra} />`}
      ${(t.warnings.length > 0 || t.avoid) && html`<h3 class="label">Cần lưu ý</h3><${Reasons} list=${[...t.warnings, ...t.avoid ? [{score: -1, src: 'counter', text: `Không nên chọn ${t.avoid.name}. ${t.avoid.text}`}] : []]} />`}
      ${t.synergies.length > 0 && html`<h3 class="label">Phối hợp với đồng đội</h3><${Reasons} list=${t.synergies} />`}
      ${t.alternatives.length > 0 && html`<h3 class="label">Lựa chọn khác của bạn</h3><p class="note">Chỉ nêu điểm khác với ${best.name}.</p><ol class="options" id="pick-alternatives">${t.alternatives.map(x => html`<${Option} key=${x.name} x=${x} onTake=${take} mine=${mine} why=${t.why} />`)}</ol>`}
      ${t.others.length > 0 && (s.championPool.length ? html`<${Fold} label="Ngoài danh sách thường dùng" count=${t.others.length}>${others}<//>` : html`<h3 class="label">Lựa chọn khác ở ${LANE_NAME[s.playerRole]}</h3><p class="note">Chỉ nêu điểm khác với ${best.name}.</p>${others}`)}` : html`<${Empty}>Không còn tướng nào chọn được ở vị trí này.<//>`}
  <//>`;
}
function Status() {
  const {s} = useApp(), n = ORDER.filter(id => s.draft[id].champion).length, r = ORDER.filter(id => s.draft[id].role).length, next = nextSlot(s), bans = banNames(s), own = s.championPool.length > 0, pool = [...new Set([s.intendedPrimary, ...s.championPool].filter(Boolean))], left = pool.filter(x => !bans.includes(x) && [null, slotOf(s)].includes(slotHolding(s, x))).length;
  return html`<${Module} title="Tiến độ" icon="list-checks" id="draft-status">
    <dl class=${cx('numbers', own && 'four')}><div><dt>Tướng</dt><dd id="recorded-champions">${n}<small>/10</small></dd></div><div><dt>Vị trí</dt><dd id="recorded-roles">${r}<small>/10</small></dd></div>${own && html`<div><dt>Thường dùng</dt><dd>${left}<small>/${pool.length}</small></dd></div>`}<div><dt>Lượt kế tiếp</dt><dd class=${next && sideOf(s, next)}>${next ?? 'Xong'}</dd></div></dl>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="10" aria-valuenow=${n} aria-label="Số tướng đã ghi">${ORDER.map(id => html`<i key=${id} class=${cx(s.draft[id].champion && (id === slotOf(s) ? 'own' : sideOf(s, id)))} />`)}</div>
  <//>`;
}
export function Pick() {
  const {data, s} = useApp(), turn = useMemo(() => pickTurn(data, s), [data, s]);
  return html`<div class="stage two pick"><div class="col"><${Recap} /><${Live} turn=${turn} /></div><div class="col"><${Engine} turn=${turn} /><${Status} /></div></div>`;
}

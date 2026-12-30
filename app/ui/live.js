// Bước trong trận: mỗi khối gồm một câu hỏi đội hình không trả lời được và lời khuyên tính lại từ câu trả lời đó.
import {html, Module, Icon, Face, Glyph, Btn, Fold, Empty, Segmented, useApp, useMemo, cx, vnOf} from './kit.js';
import {Jump, Notices, Rows} from './ready.js';
import {golds} from '../src/base.js';
import {canBuy} from '../src/shop.js';
import {runMatch} from '../src/match.js';
import {runLive} from '../src/live.js';

const PARTS = [['now-do', 'Nên làm'], ['now-buy', 'Mua tiếp'], ['now-fight', 'Giao tranh lúc này']];
const TEAM = [{id: 'ahead', name: 'Có lợi thế'}, {id: 'even', name: 'Cân bằng'}, {id: 'behind', name: 'Bất lợi'}], SELF = [{id: 'ahead', name: 'Mạnh'}, {id: 'even', name: 'Bình thường'}, {id: 'behind', name: 'Yếu'}];

/** Chín người còn lại, chạm để đánh dấu. `away`: đánh dấu người vắng mặt, nên ảnh mờ đi. */
function Crew({m, label, marked, away, onTap}) {
  const row = (list, side, who) => list.length > 0 && html`<div class=${cx('foes', side === 'ally' && 'of-4')} role="group" aria-label=${`${label}, ${who}`}>${list.map(x => { const on = marked.includes(x.name); return html`<button key=${x.name} type="button" class=${cx('foe-btn', side, on && 'on', away && 'away')} aria-pressed=${on} data-mark=${x.name} onClick=${() => onTap(x.name, side)}><${Face} name=${x.name} size=${42} tone=${side} dead=${away && on} /><small>${x.name}</small></button>`; })}</div>`;
  return html`<div class="crew">${row(m.us.filter(x => !x.mine), 'ally', 'đội ta')}${row(m.them, 'enemy', 'đội địch')}</div>`;
}
const Clear = ({children, onClick}) => html`<button type="button" class="linkish" onClick=${onClick}>${children}</button>`;

function NowDo({m, x, live, set}) {
  const {data} = useApp(), any = live.team !== 'even' || live.self !== 'even' || live.foe || live.ally, mine = x.advice.filter(l => !l.about), theirs = x.advice.filter(l => l.about);
  return html`<${Module} title="Nên làm" icon="crosshair" id="now-do">
    <div class="ask"><span>Đội ta</span><${Segmented} label="Thế trận của đội ta" value=${live.team} onChange=${team => set({team})} options=${TEAM} /><span>Bạn đang</span><${Segmented} label="Sức mạnh của bạn" value=${live.self} onChange=${self => set({self})} options=${SELF} /></div>
    <div class="now-out" id="now-pace" aria-live="polite"><${Rows} list=${mine} /></div>
    ${m.us.length + m.them.length > 1 && html`<h3 class="label">Ai đang mạnh nhất mỗi bên</h3><${Crew} m=${m} label="Đang mạnh nhất" marked=${[live.ally, live.foe]} onTap=${(name, side) => { const k = side === 'ally' ? 'ally' : 'foe'; set({[k]: live[k] === name ? null : name}); }} />`}
    <div class="now-out" id="now-star" aria-live="polite">${theirs.length > 0 && html`<${Rows} list=${theirs} />`}${any && html`<${Clear} onClick=${() => set({team: 'even', self: 'even', foe: null, ally: null})}>Bỏ chọn tất cả<//>`}</div>
    ${m.us.length > 2 && m.them.length > 2 && html`<div class="ask" id="next-dragon"><span>Rồng kế tiếp</span><${Segmented} label="Loại Rồng kế tiếp" value=${live.dragon ?? 'none'} onChange=${id => set({dragon: id === 'none' ? null : id})} options=${[{id: 'none', name: 'Chưa rõ'}, ...data.map.dragons.map(d => ({id: d.id, name: d.short}))]} /></div>
    <div class="now-out" id="now-dragon" aria-live="polite">${x.dragon.length > 0 && html`<ul class="bullets">${x.dragon.map(l => html`<li key=${l}>${l}</li>`)}</ul>`}</div>`}
  <//>`;
}
function NowBuy({x, live, set}) {
  const {data, s} = useApp(), vn = vnOf(data), {kit} = x, others = Object.keys(data.items).filter(n => canBuy(data.items, s.playerRole, live.bought, n) && !kit.items.some(i => i.name === n)).sort((a, b) => vn(a).localeCompare(vn(b), 'vi')), tap = n => set({bought: live.bought.includes(n) ? live.bought.filter(y => y !== n) : [...live.bought, n]});
  // Món nhiệm vụ tự nâng cấp nên không hiện ở “Mua tiếp”, nhưng người chơi có thể bán rồi ghi món khác.
  const full = live.bought.length === 6, more = !full && others.length > 0;
  const quest = !kit.next && kit.items.find(i => !i.owned && data.items[i.name].group === 'quest');
  const count = full ? 'Đã đủ trang bị.' : `Đã ghi ${live.bought.length}/6 món.${quest ? ' Món nhiệm vụ tự nâng cấp.' : ''}`;
  return html`<${Module} title="Mua tiếp" icon="shield" id="now-buy">
    <div aria-live="polite">${kit.next ? html`<div class="next-buy" id="next-buy" data-next=${kit.next.name}><${Glyph} name=${kit.next.name} size=${54} /><div><strong>${vn(kit.next.name)}</strong>${(kit.next.why || kit.why) && html`<p>${kit.next.why ?? kit.why}</p>`}</div></div>${kit.next.early && html`<p id="buy-early" class="buy-early"><${Glyph} name=${kit.next.early.name} size=${30} /><span>${kit.next.early.text}</span></p>`}`
      : html`<p id=${full ? 'kit-full' : 'kit-count'}>${`${count} ${kit.upgrade ? `${kit.upgradeFrom ? `Từ ${kit.upgradeFrom}, nếu chưa nâng cấp, ưu tiên` : 'Nâng cấp'} ${vn(kit.upgrade.name)} (${golds(kit.upgrade.gold)} vàng)${kit.trades.length ? ', sau đó có thể đổi:' : '.'}` : kit.trades.length ? 'Khi còn dư vàng, có thể đổi:' : 'Không cần đổi thêm.'}`}</p>${kit.trades.length > 0 && html`<ul class="swaps">${kit.trades.map(t => html`<li key=${t.item}><${Glyph} name=${t.out} size=${34} /><${Icon} name="arrow-right" size=${15} /><${Glyph} name=${t.item} size=${34} /><span>${t.when}<small>${vn(t.item)} thay ${vn(t.out)}</small></span></li>`)}</ul>`}`}</div>
    <h3 class="label">Chạm vào món đã mua</h3>
    <ol class="items">${kit.items.map((i, k) => html`<li key=${i.name}><button type="button" class=${cx('item', i.owned && 'owned', kit.next?.name === i.name && 'on')} aria-pressed=${i.owned} data-item=${i.name} onClick=${() => tap(i.name)}><span class="item-n">${i.owned ? html`<${Icon} name="check" size=${16} />` : k + 1}</span><${Glyph} name=${i.name} size=${44} /><small>${vn(i.name)}</small></button></li>`)}</ol>
    ${quest && more && html`<p class="note">Nếu đã bán ${vn(quest.name)}, hãy ghi món thay thế bên dưới.</p>`}
    ${more && html`<${Fold} label="Đã mua món khác"><div class="fields"><select id="bought-other" aria-label="Món đã mua ngoài danh sách" value="" onChange=${e => { if (e.target.value) tap(e.target.value); e.target.value = ''; }}><option value="">Chọn món đã mua</option>${others.map(n => html`<option key=${n} value=${n}>${vn(n)}</option>`)}</select></div><//>`}
  <//>`;
}
function NowFight({m, x, live, set}) {
  const {clash: c} = x;
  return html`<${Module} title="Giao tranh lúc này" icon="swords" id="now-fight">
    ${!c ? html`<${Empty}>Cần ít nhất một tướng địch để tính giao tranh.<//>` : html`<h3 class="label">Ai đã bị hạ gục hoặc đang ở xa</h3>
      <${Crew} m=${m} label="Vắng mặt" away marked=${live.away} onTap=${name => set({away: live.away.includes(name) ? live.away.filter(n => n !== name) : [...live.away, name]})} />
      <div class="now-out" aria-live="polite">${c.verdict && html`<p class="verdict-line" id="verdict">${c.verdict}</p>`}${live.away.length > 0 && html`<${Clear} onClick=${() => set({away: []})}>Đã đủ người<//>`}
      ${c.lines.length > 0 && html`${c.title && html`<h3 class="now-title">${c.title}</h3>`}<ul class="bullets">${c.lines.map(l => html`<li key=${l}>${l}</li>`)}</ul>`}
      ${c.targets.length > 0 && html`<h3 class="label">Mục tiêu lúc này</h3><ol class="targets">${c.targets.map((t, i) => html`<li key=${t.name}><b>${i + 1}</b><${Face} name=${t.name} size=${34} tone="enemy" /><span><strong>${t.name}</strong>${t.act}</span></li>`)}</ol>`}</div>`}
  <//>`;
}
export function Live() {
  const {data, s, act, restart, extra} = useApp(), {live} = s, m = useMemo(() => runMatch(data, s), [data, s.draft, s.draftSide, s.pickOrder, s.playerRole]), x = useMemo(() => m && runLive(data, m, live), [data, m, live]), set = change => act({type: 'LIVE', change}), Extra = extra?.Live;
  if (!m) return null;
  return html`<div class="stage live"><${Notices} m=${m} /><div class="ready-grid"><div class="col main-col"><${NowDo} m=${m} x=${x} live=${live} set=${set} /><${NowFight} m=${m} x=${x} live=${live} set=${set} /></div><div class="col side-col"><${NowBuy} x=${x} live=${live} set=${set} />${Extra && html`<${Extra} />`}<div class="row" id="match-over"><${Btn} icon="rotate-ccw" id="new-match" onClick=${() => restart('new')}>Trận mới<//></div></div></div><${Jump} parts=${PARTS} /></div>`;
}

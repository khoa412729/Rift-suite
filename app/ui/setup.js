// Bước thiết lập: chọn bên, lượt chọn, vị trí, tướng dự định và tướng thường dùng. Màn này không gợi ý cấm.
import {html, Module, Icon, Face, Rail, Btn, LANE_ICON, LANE_NAME, Empty, useApp, cx} from './kit.js';
import {LANES} from '../src/base.js';
import {ROUNDS, backupPool, outlook, sideOf, slotOf, setupReady} from '../src/state.js';
import {playsRole} from '../src/advise.js';

export const missingSetup = s => [!s.draftSide && 'bên chọn', !s.pickOrder && 'lượt chọn', !s.playerRole && 'vị trí'].filter(Boolean);
const SIDES = [{id: 'first', name: 'Chọn trước', text: 'Mở lượt đầu, chốt B4 và B5', ids: 'B1 B2 B3 B4 B5'}, {id: 'second', name: 'Chọn sau', text: 'Đáp trả, giữ lượt cuối R5', ids: 'R1 R2 R3 R4 R5'}];

function seen(s) {
  const o = outlook(s);
  if (!o) return s.draftSide ? 'Chọn lượt để biết bạn thấy được bao nhiêu tướng trước khi chọn.' : 'Chọn bên để xem thứ tự.';
  if (!o.foes && !o.mates) return `${o.id}: bạn chọn đầu tiên, chưa thấy đội địch. Nên chọn tướng khó bị khắc chế.`;
  return `${o.id}: bạn thấy trước ${o.foes} tướng địch và ${o.mates} đồng đội. ${o.left ? `Đội địch còn ${o.left} lượt để đáp trả.` : 'Đội địch đã chọn xong.'}`;
}

export function Setup() {
  const {data, s, act, pick} = useApp(), set = change => act({type: 'SETUP', change}), mine = slotOf(s), prefix = s.draftSide === 'second' ? 'R' : 'B', pool = backupPool(s), lack = missingSetup(s);
  return html`<div class="stage setup">
    <${Module} title="Lượt chọn" icon="git-branch" id="draft-position">
      <div class="sides">${SIDES.map(x => html`<button key=${x.id} type="button" class=${cx('side-card', !s.sideGuessed && s.draftSide === x.id && 'on')} aria-pressed=${!s.sideGuessed && s.draftSide === x.id} data-side=${x.id} onClick=${() => set({draftSide: x.id})}><strong>${x.name}</strong><span class="side-ids">${x.ids}</span><small>${x.text}</small></button>`)}</div>
      <h3 class="label">Bạn chọn thứ mấy trong đội</h3>
      <div class="orders" role="group" aria-label="Bạn chọn thứ mấy trong đội">${[1, 2, 3, 4, 5].map(n => html`<button key=${n} type="button" class=${cx('order', s.pickOrder === n && 'on')} aria-pressed=${s.pickOrder === n} data-order=${n} aria-label=${`Lượt ${n}${s.draftSide ? `, ${prefix}${n}` : ''}`} onClick=${() => set({pickOrder: n})}><small>Lượt</small><b>${n}</b></button>`)}</div>
      <${Rail} rounds=${ROUNDS} side=${id => sideOf(s, id)} mine=${mine} />
      <p class="note rail-note" aria-live="polite">${seen(s)}</p>
      <div class="legend"><span class="ally">Đội ta</span><span class="enemy">Đội địch</span><span class="own">Lượt của bạn</span></div>
    <//>
    <div class="col">
    <${Module} title="Vị trí và tướng" icon="users" id="player-setup">
      <h3 class="label">Vị trí</h3>
      <div class="roles" role="group" aria-label="Vị trí">${LANES.map(l => html`<button key=${l} type="button" class=${cx('role', s.playerRole === l && 'on')} aria-pressed=${s.playerRole === l} data-role=${l} onClick=${() => set({playerRole: l})}><${Icon} name=${LANE_ICON[l]} size=${22} /><span>${LANE_NAME[l]}</span></button>`)}</div>
      <h3 class="label">Tướng dự định</h3>
      <button type="button" class="select" onClick=${() => pick({kind: 'primary'})} aria-haspopup="dialog" id="primary-pick">${s.intendedPrimary ? html`<${Face} name=${s.intendedPrimary} size=${36} />` : html`<span class="pic face void" style=${{width: 36, height: 36}}><${Icon} name="search" size=${16} /></span>`}<span class="select-text"><strong>${s.intendedPrimary ?? 'Chưa chọn tướng'}</strong>${s.intendedPrimary && s.playerRole && !playsRole(data, s.intendedPrimary, s.playerRole) && html`<small>Trái vị trí ở ${LANE_NAME[s.playerRole]}: trang bị sẽ dựa theo vị trí chính của tướng này.</small>`}</span><${Icon} name="chevron-down" /></button>
      <h3 class="label">Tướng thường dùng${pool.length > 0 && html` <em>${pool.length}</em>`}</h3>
      <div class="chips" id="pool-chips">${pool.map(n => html`<span key=${n} class="chip"><${Face} name=${n} size=${26} /><span>${n}</span><button type="button" aria-label=${`Bỏ ${n} khỏi tướng thường dùng`} onClick=${() => act({type: 'POOL_TOGGLE', name: n})}><${Icon} name="x" size=${14} /></button></span>`)}<${Btn} icon="plus" kind="dash" onClick=${() => pick({kind: 'pool'})} aria-haspopup="dialog" id="pool-add">Thêm tướng<//></div>
      ${!pool.length && html`<${Empty}>Không bắt buộc. Khi có danh sách này, gợi ý chọn sẽ ưu tiên những tướng bạn chơi được.<//>`}
    <//>
    <${Module} title="Tóm tắt thiết lập" icon="list-checks" id="match-configuration" class="config">
      <dl class="config-grid">
        <div><dt>Bên chọn</dt><dd class=${s.draftSide && !s.sideGuessed ? '' : 'void'}>${s.sideGuessed ? 'Chưa rõ' : s.draftSide ? s.draftSide === 'first' ? 'Chọn trước' : 'Chọn sau' : 'Chưa chọn'}</dd></div>
        <div><dt>Lượt của bạn</dt><dd class=${mine ? 'gold' : 'void'}>${mine ?? (s.pickOrder ? `Lượt ${s.pickOrder}` : 'Chưa chọn')}</dd></div>
        <div><dt>Vị trí</dt><dd class=${s.playerRole ? '' : 'void'}>${s.playerRole ? LANE_NAME[s.playerRole] : 'Chưa chọn'}</dd></div>
        <div><dt>Tướng dự định</dt><dd class=${s.intendedPrimary ? '' : 'void'}>${s.intendedPrimary ?? 'Chưa chọn'}</dd></div>
      </dl>
      ${!setupReady(s) && html`<p class="note">Còn thiếu ${lack.join(', ')}.</p>`}
    <//>
    </div>
  </div>`;
}

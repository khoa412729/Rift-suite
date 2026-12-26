// Lưới tất cả tướng: một chỗ chọn dùng chung cho lượt chọn, lượt cấm, tướng dự định và nhóm tướng của bạn.
import {LANES} from './base.js';
import {MAX_BANS, bansOf, banFull, search} from './draft.js';
import {LANE, esc} from './view.js';

const WHO = {me: 'Bạn', allies: 'Đồng đội', enemies: 'Đội địch'}, LEVEL = {1: 'Chơi được', 2: 'Sở trường'};
const press = (attrs, text, on) => `<button type="button" ${attrs} aria-pressed="${on}">${text}</button>`;

/** `now` trả về trạng thái hiện tại, `placeOf` cho biết ô sắp nhập là của ai. Chọn tướng nào thì ui.js xử lý qua thuộc tính của nút. */
export function gridOf({$, art, now, placeOf}) {
  const dlg = $('grid');
  let kind = 'pick', filter = null, aimed = null;
  const close = () => { if (dlg.open) dlg.close(); };

  function faces({data, match, pool} = now()) {
    const q = $('grid-q').value, own = kind === 'pool', used = new Set([...own ? [] : match.bans, ...own || kind === 'plan' ? [] : [...match.allies, ...match.enemies]]);
    const names = q.trim() ? search(data, q, 40) : Object.keys(data.champions).filter(n => !filter || data.meta.lanes[filter][n] || data.builds[n]?.[filter]).sort((a, b) => (kind === 'ban' ? 0 : (pool[b] ?? 0) - (pool[a] ?? 0)) || a.localeCompare(b));
    const key = {ban: 'putban', plan: 'plan', pool: 'pool'}[kind] ?? 'put';
    $('grid-list').innerHTML = names.map(n => `<button type="button" data-${key}="${esc(n)}"${pool[n] && kind !== 'ban' ? ` class="lv${pool[n]}"` : ''}${kind === 'plan' ? ` aria-pressed="${n === match.plan}"` : ''}${used.has(n) ? ' disabled' : ''}>${art.face(n)}<span>${esc(n)}</span>${own && pool[n] ? `<small>${LEVEL[pool[n]]}</small>` : ''}</button>`).join('') || '<p>Không tìm thấy tướng.</p>';
  }
  function draw() {
    if (!dlg.open) return;
    const at = now(), {match, to, banFor} = at, turn = kind === 'pick', ban = kind === 'ban';
    if (ban ? banFull(match, banFor) : turn && !to) return close();
    const place = turn ? placeOf(to) : null, spot = ban ? banFor : turn ? JSON.stringify(to) : kind;
    if (spot !== aimed) { aimed = spot; filter = turn ? place.self ? match.lane : to.lane ?? null : kind === 'plan' ? match.lane : null; $('grid-q').value = ''; }
    $('grid-title').textContent = ban ? `${WHO[banFor]} cấm` : turn ? place.place[0].toUpperCase() + place.place.slice(1) : kind === 'plan' ? 'Tướng dự định' : 'Tướng của bạn';
    $('grid-side').innerHTML = ban ? Object.entries(WHO).filter(([k]) => !banFull(match, k)).map(([k, t]) => press(`data-banfor="${k}"`, k === 'me' ? t : `${t} ${bansOf(match, k).length}/${MAX_BANS[k]}`, k === banFor)).join('')
      : turn ? match.turns ? '' : press('data-aim="enemies"', 'Đội địch', to.side === 'enemies') + press('data-aim="allies"', 'Đội ta', to.side === 'allies' && !place.self) + press('data-aim="me"', 'Bạn', place.self)
      : kind === 'pool' ? '<p>Chạm để thêm tướng sở trường, chạm lần nữa để chuyển thành chơi được, chạm lần ba để bỏ.</p>' : match.plan ? '<button type="button" data-plan="">Bỏ tướng dự định</button>' : '';
    $('grid-side').classList.toggle('strong', ban || turn);
    $('grid-side').hidden = !$('grid-side').innerHTML;
    $('grid-lanes').innerHTML = [[null, 'Tất cả'], ...LANES.map(l => [l, LANE[l]])].map(([l, t]) => press(`data-filter="${l ?? ''}"`, t, l === filter)).join('');
    faces(at);
  }
  function open(what) {
    kind = what;
    aimed = null;
    if (!dlg.open) dlg.showModal();
    draw();
    if (dlg.open) $('grid-title').focus();
    $('grid-list').scrollTop = 0;
  }
  function only(lane) { filter = lane || null; $('grid-q').value = ''; draw(); $('grid-list').scrollTop = 0; }

  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  $('grid-q').addEventListener('input', () => faces());
  // Chưa gõ gì mà bấm Enter thì không chọn ai; tên gõ ra đã được chọn hoặc bị cấm thì cũng không lấy tướng đứng sau.
  $('grid-q').addEventListener('keydown', e => { if (e.key === 'Enter' && $('grid-q').value.trim()) $('grid-list').querySelector('button')?.click(); });
  return {open, draw, close, only};
}

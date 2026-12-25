// Vẽ màn hình và nhận thao tác. Mọi tính toán nằm ở các file khác.
import {LANES, suggestPicks, suggestBans, turnNote} from './pick.js';
import {makeBuild} from './build.js';
import {makePlay} from './play.js';
import {newMatch, toDraft, place, remove, ban, unban, setLane, restore, search, isFull, isStale, restorePool, togglePool} from './match.js';

const LANE_VN = {baron: 'Baron', jungle: 'Rừng', mid: 'Giữa', dragon: 'Rồng', support: 'Hỗ trợ'};
const SIDE_VN = {enemies: 'Địch', allies: 'Đội mình', me: 'Bạn', pool: 'Tướng tủ'};
const SAVE = 'rift-suite-tran', POOL = 'rift-suite-tuong-tu', OLD_DAYS = 30;

export function start(data, faces) {
  const $ = id => document.getElementById(id);
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* trình duyệt chặn lưu thì vẫn dùng bình thường */ } },
  };
  let match = restore(data, store.get(SAVE)), pool = restorePool(data, store.get(POOL));
  let aim = {side: 'enemies', lane: null}, held = null, undo = null, picking = false;
  if (isStale(store.get(SAVE), Date.now()) && !isEmpty(match)) { undo = match; match = newMatch(match.lane); }

  function isEmpty(m) { return JSON.stringify(newMatch(m.lane)) === JSON.stringify(m); }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
  const pct = n => `${n.toFixed(1).replace('.', ',')}%`;
  const rows = Math.ceil(faces.order.length / faces.cols);
  const faceAttrs = (name, cls = 'face') => {
    const i = faces.order.indexOf(name);
    if (i < 0 || faces.missing.includes(name)) return `class="${cls} none"`;
    return `class="${cls}" style="background-position:${i % faces.cols / (faces.cols - 1) * 100}% ${Math.floor(i / faces.cols) / (rows - 1) * 100}%"`;
  };
  const face = name => `<i ${faceAttrs(name)}>${faces.missing.includes(name) ? esc(name.slice(0, 2)) : ''}</i>`;
  const seat = (name, attrs, cls) => `<button type="button" class="slot full ${cls}" ${attrs} data-name="${esc(name)}"><b ${faceAttrs(name)}>${faces.missing.includes(name) ? esc(name.slice(0, 2)) : ''}</b><span>${esc(name)}</span></button>`;

  /** Ô tiếp theo cần nhập: địch trước, rồi đội mình, rồi tới tướng của bạn. */
  const nextAim = side => [side === 'pool' ? 'enemies' : side, 'enemies', 'allies', 'me'].find(s => !isFull(match, s)) ?? null;

  function commit(next, {keep = false} = {}) {
    match = next;
    if (!keep) undo = null;
    held = null;
    store.set(SAVE, {...match, at: Date.now()});
    if (!aim.side || aim.side !== 'pool' && isFull(match, aim.side)) aim = {side: nextAim(aim.side ?? 'enemies'), lane: null};
    draw();
  }

  function star(name) {
    pool = togglePool(pool, name);
    store.set(POOL, pool);
    draw();
  }

  function add(name) {
    const {side, lane} = held ? {side: held.side, lane: held.lane} : aim;
    if (!side) return;
    if (side === 'pool') {
      $('q').value = '';
      return pool.includes(name) ? draw() : star(name);
    }
    const next = place(data, match, name, side, lane);
    $('q').value = '';
    if (aim.lane || aim.side === 'me') aim = {side: nextAim(side === 'me' ? 'enemies' : side), lane: null};
    commit(next);
  }

  function drawBoard(draft) {
    $('lanes').innerHTML = LANES.map(l => `<button type="button" data-lane="${l}" aria-pressed="${l === match.lane}">${LANE_VN[l]}</button>`).join('');
    for (const side of ['enemies', 'allies']) {
      $(side).innerHTML = LANES.map(l => {
        const mine = side === 'allies' && l === match.lane, name = mine ? draft.me : draft[side][l], to = mine ? 'me' : side;
        const attrs = `data-side="${to}" data-at="${l}"`, cls = mine ? 'me' : '';
        const target = held ? held.name === name && name : aim.side === to && (mine || aim.lane === l);
        if (name) return seat(name, `${attrs} aria-label="${esc(name)}, ${SIDE_VN[to]}, ${LANE_VN[l]}"`, `${cls} ${target ? 'aim' : ''}`);
        return `<button type="button" class="slot empty ${cls} ${target ? 'aim' : ''}" ${attrs} aria-label="Thêm tướng: ${SIDE_VN[to]}, ${LANE_VN[l]}"><b>${mine ? 'Bạn' : '+'}</b><span>${LANE_VN[l]}</span></button>`;
      }).join('');
    }
    $('held').hidden = !held;
    $('held').innerHTML = held ? `<span>${held.side === 'me' ? 'Gõ tên khác để đổi tướng.' : `Chạm ô khác để dời ${esc(held.name)}, hoặc gõ tên khác để thay.`}</span><button type="button" data-do="drop">Bỏ ra</button><button type="button" data-do="done">Thôi</button>` : '';
    const goal = held ?? aim;
    $('find').hidden = !goal.side;
    $('to').textContent = goal.side ? `Thêm vào: ${goal.side === 'me' ? 'Bạn' : goal.lane ? `${SIDE_VN[goal.side]}, ${LANE_VN[goal.lane]}` : SIDE_VN[goal.side]}` : '';
    $('to').className = goal.side === 'enemies' ? '' : 'ours';
    $('bans').innerHTML = match.bans.length ? `Đã cấm: ${match.bans.map(n => `<button type="button" data-unban="${esc(n)}" aria-label="Bỏ cấm ${esc(n)}">${esc(n)}</button>`).join('')}` : '';
    $('said').innerHTML = undo ? 'Đã mở trận mới. <button type="button" data-do="undo">Lấy lại trận cũ</button>' : '';
  }

  function drawFound() {
    const q = $('q').value, l = search(data, q);
    $('found').innerHTML = l.map(n => seat(n, 'data-add', '')).join('') || (q.trim() ? '<p>Không có tướng nào tên như vậy.</p>' : '');
  }

  const side = s => `<div class="side">${s.win === null ? '<small>chưa đủ số liệu</small>' : `<b>${pct(s.win)}</b><small>thắng</small>`}<button type="button" data-ban="${esc(s.name)}" aria-label="${esc(s.name)} đã bị cấm">Đã bị cấm</button></div>`;
  const why = s => s.reasons.map(r => esc(r.text)).join(' ');
  function source() {
    const [y, m, d] = data.meta.date.split('-'), age = (Date.now() - new Date(+y, m - 1, +d)) / 864e5;
    return `<p class="src">Tỉ lệ thắng ngày ${+d}/${+m}/${y}, từ ${esc(data.meta.tier)}, ${esc(data.meta.source)}.${age > OLD_DAYS ? ` <b>Đã cũ ${Math.floor(age)} ngày.</b>` : ''}<br>Dự án của người hâm mộ, không thuộc Riot Games.</p>`;
  }

  function drawBans(draft) {
    $('sheet').innerHTML = `<h1>Nên cấm</h1><p class="turn">${pool.some(n => data.builds[n][match.lane]) ? 'Thắng nhiều, hay gặp, hoặc khắc tướng tủ của bạn.' : 'Đang thắng nhiều và hay gặp nhất.'}</p>${suggestBans(data, draft).map(s =>
      `<div class="sug"><div class="go">${face(s.name)}<span><strong>${esc(s.name)}</strong><em>${why(s)}</em></span></div>${side(s)}</div>`).join('')}
      <button type="button" class="next" data-do="pick">Cấm xong, xem nên chọn ai</button>
      <h2>Tướng tủ của bạn</h2>${pool.length ? '' : '<p class="turn">Thêm tướng bạn hay chơi, app sẽ ưu tiên gợi ý và cấm kẻ khắc chế.</p>'}
      <div class="mains">${pool.map(n => `<button type="button" data-star="${esc(n)}" aria-label="Bỏ ${esc(n)} khỏi tướng tủ">${face(n)}${esc(n)}<span aria-hidden="true">✕</span></button>`).join('')}<button type="button" class="more" data-do="${aim.side === 'pool' ? 'pooled' : 'pool'}">${aim.side === 'pool' ? 'Xong' : 'Thêm tướng'}</button></div>${source()}`;
  }

  function drawPicks(draft) {
    const {picks, avoid} = suggestPicks(data, draft);
    $('sheet').innerHTML = `<h1>Nên chọn</h1><p class="turn">${esc(turnNote(draft))}</p>${picks.map(s =>
      `<div class="sug"><button type="button" class="go" data-me="${esc(s.name)}" aria-label="Chọn ${esc(s.name)}">${face(s.name)}<span><strong>${esc(s.name)}${s.main ? ' <span class="main">tướng tủ</span>' : ''}</strong><em>${why(s)}</em></span></button>${side(s)}</div>`).join('')}
      ${avoid ? `<p class="avoid">${face(avoid.name)}<span><b>Tránh ${esc(avoid.name)}.</b> ${why(avoid)}</span></p>` : ''}${source()}`;
  }

  function drawPlan(draft) {
    const b = makeBuild(data, draft), p = makePlay(data, draft), c = data.champions[draft.me];
    const bans = Object.keys(draft.enemies).length ? [] : suggestBans(data, draft).map(s => s.name);
    const lines = [['Đầu trận', p.early], ['Coi chừng', p.watch], ['Giao tranh', p.fight], ['Mục tiêu', p.goal]].filter(l => l[1]);
    $('sheet').innerHTML = `<div class="top">${face(draft.me)}<div><h1>${esc(draft.me)}</h1><p>${esc(c.role)}</p></div><div class="acts"><button type="button" data-star="${esc(draft.me)}" aria-pressed="${pool.includes(draft.me)}">${pool.includes(draft.me) ? '★ Tướng tủ' : '☆ Tướng tủ'}</button><button type="button" data-do="change">Đổi tướng</button></div></div>
      ${bans.length ? `<p class="note"><b>Nên cấm:</b> ${bans.map(esc).join(', ')}</p>` : ''}
      <div class="two"><div><h2>Lên đồ</h2><ol class="items">${b.items.map(i => `<li>${esc(data.items[i.name].vn)}${i.note ? `<small>${esc(i.note)}</small>` : ''}</li>`).join('')}</ol>
      ${b.why ? `<p class="note"><b>Vì sao:</b> ${esc(b.why)}</p>` : ''}${b.swap ? `<p class="note"><b>Đổi khi:</b> ${esc(b.swap)}</p>` : ''}
      <p class="note"><b>Ngọc:</b> ${b.runes.map(r => esc(data.runes[r].vn)).join(', ')}</p>
      <p class="note"><b>Phép:</b> ${b.spells.map(s => esc(data.spells[s])).join(', ')}. <b>Nâng:</b> ${b.skill[0]} trước, rồi ${b.skill[1]}</p></div>
      <div><h2>Cách chơi</h2><dl class="play">${lines.map(([t, v]) => `<dt${t === 'Coi chừng' ? ' class="warn"' : ''}>${t}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div></div>
      <p class="src">Dự án của người hâm mộ, không thuộc Riot Games.</p>`;
  }

  function draw() {
    const draft = {...toDraft(data, match), pool}, any = Object.keys(draft.allies).length + Object.keys(draft.enemies).length > 0;
    drawBoard(draft);
    drawFound();
    (draft.me ? drawPlan : any || picking ? drawPicks : drawBans)(draft);
  }

  function tapSlot(el) {
    const {side, at, name} = el.dataset;
    if (held && held.name !== name) {
      if (side === 'me' || held.side === 'me') { held = null; return tapSlot(el); }
      return commit(place(data, match, held.name, side, at));
    }
    if (name) { held = held ? null : {name, side, lane: side === 'me' ? null : at}; return draw(); }
    aim = {side, lane: side === 'me' ? null : at};
    draw();
    $('q').focus();
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('button');
    if (!el) return;
    const d = el.dataset;
    if ('add' in d) add(d.name);
    else if (d.side) tapSlot(el);
    else if (d.lane) commit(setLane(match, d.lane));
    else if (d.me) commit(place(data, match, d.me, 'me'));
    else if (d.star) star(d.star);
    else if (d.ban) commit(ban(match, d.ban));
    else if (d.unban) commit(unban(match, d.unban));
    else if (el.id === 'to') {
      const now = (held ?? aim).side;
      held = null;
      aim = {side: nextAim(now === 'enemies' ? 'allies' : 'enemies'), lane: null};
      draw();
      $('q').focus();
    } else if (el.id === 'fresh') {
      const old = match, empty = isEmpty(match);
      picking = false;
      aim = {side: 'enemies', lane: null};
      $('q').value = '';
      if (!empty) undo = old;
      commit(newMatch(match.lane), {keep: true});
    } else if (d.do === 'undo') commit(undo);
    else if (d.do === 'drop') commit(remove(match, held.name));
    else if (d.do === 'done') { held = null; draw(); }
    else if (d.do === 'change') { commit(remove(match, match.me)); }
    else if (d.do === 'pool') { aim = {side: 'pool', lane: null}; held = null; draw(); $('q').focus(); }
    else if (d.do === 'pooled') { aim = {side: nextAim('enemies'), lane: null}; draw(); }
    else if (d.do === 'pick') { picking = true; draw(); scrollTo(0, 0); }
  });

  $('q').addEventListener('input', drawFound);
  $('q').addEventListener('keydown', e => {
    if (e.key === 'Enter') { const first = search(data, $('q').value)[0]; if (first) add(first); }
    if (e.key === 'Escape') { $('q').value = ''; drawFound(); }
  });
  // Giữ bàn phím mở khi chạm vào kết quả, để gõ tiếp tướng sau.
  $('found').addEventListener('pointerdown', e => e.preventDefault());

  let drag = null;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('.slot.full[data-side]');
    if (el && el.dataset.side !== 'me' && e.button === 0) drag = {el, id: e.pointerId, x: e.clientX, y: e.clientY, ghost: null};
  });
  const slotAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot[data-side]:not(.me)') ?? null;
  const endDrag = () => { drag?.ghost?.remove(); document.querySelectorAll('.drop,.lift').forEach(x => x.classList.remove('drop', 'lift')); drag = null; };
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      drag.ghost = Object.assign(document.createElement('i'), {className: `ghost ${drag.el.querySelector('b').className}`});
      drag.ghost.style.backgroundPosition = drag.el.querySelector('b').style.backgroundPosition;
      document.body.append(drag.ghost);
      drag.el.classList.add('lift');
    }
    Object.assign(drag.ghost.style, {left: `${e.clientX}px`, top: `${e.clientY}px`});
    const over = slotAt(e);
    document.querySelectorAll('.drop').forEach(x => x !== over && x.classList.remove('drop'));
    if (over && over !== drag.el) over.classList.add('drop');
  });
  document.addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const {el, ghost} = drag, over = ghost && slotAt(e), {name} = el.dataset;
    endDrag();
    if (!ghost) return;
    // Kéo xong thì trình duyệt vẫn bắn thêm một cú chạm; bỏ qua cú đó.
    const stop = c => { c.stopPropagation(); c.preventDefault(); };
    addEventListener('click', stop, {capture: true, once: true});
    setTimeout(() => removeEventListener('click', stop, {capture: true}), 60);
    if (over && over !== el) commit(place(data, match, name, over.dataset.side, over.dataset.at));
  });
  document.addEventListener('pointercancel', endDrag);

  if (isFull(match, 'enemies')) aim = {side: nextAim('enemies'), lane: null};
  draw();
}

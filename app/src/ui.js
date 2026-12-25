// Trạng thái và thao tác trên màn hình. Tính toán nằm ở các file khác, chữ và hình nằm ở view.js.
import {LANES, lanesOf} from './base.js';
import {readPaste, applyUpdates, restoreUpdates, freshPatches, itemChange} from './patch.js';
import {readComp} from './team.js';
import {suggestPicks, suggestTurn, suggestPairs, suggestBans, turnNote} from './pick.js';
import {newMatch, toDraft, lanesNow, mineOf, isEmpty, turnsOf, nextTurn, isDouble, seat, add, drop, ban, unban, setLaneOf, setUp, isFull, isStale, cyclePool, restorePool, restore, search} from './draft.js';
import {makeBuild} from './build.js';
import {makePlan, planText} from './play.js';
import {LANE, esc, sprites, tile, card, teams, setupBody, sources, buildPage, planPage, dataPage} from './view.js';

const KEY = {match: 'rift-suite-tran', pool: 'rift-suite-tuong-tu', updates: 'rift-suite-cap-nhat', opt: 'rift-suite-tuy-chon'};
const METAS = [0.4, 1, 1.6];

export function start(base, pics) {
  const $ = id => document.getElementById(id), art = sprites(pics);
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* trình duyệt chặn lưu thì vẫn dùng bình thường */ } },
  };
  const readOpt = text => { let o; try { o = JSON.parse(text) ?? {}; } catch { o = {}; } return {meta: METAS.includes(o.meta) ? o.meta : 1, only: o.only === true, red: ['baron', 'dragon'].includes(o.red) ? o.red : null}; };

  let updates = restoreUpdates(base, store.get(KEY.updates)), data = applyUpdates(base, updates);
  let match = restore(data, store.get(KEY.match)), pool = restorePool(data, store.get(KEY.pool)), opt = readOpt(store.get(KEY.opt));
  let page = 'draft', aim = null, held = null, tab = null, more = 3, look = null, begun = false, mode = 'match', paste = null, past = [];
  const keys = new Set();
  if (isStale(store.get(KEY.match), Date.now()) && !isEmpty(match)) { past = [match]; match = newMatch(match); }

  const view = () => ({...toDraft(data, match), pool, onlyPool: opt.only, metaWeight: opt.meta});
  const picked = () => [...match.allies, ...match.enemies].some(Boolean);
  /** Theo lượt thì hai đội cấm trước; chọn người đầu tiên hoặc bấm bỏ qua là hết phần cấm. */
  const banning = () => match.turns && !begun && !picked();
  /** Tướng vừa gõ sẽ vào đâu: ô đang trỏ, không thì lượt tiếp theo, hết lượt thì thôi. */
  function target() {
    if (aim) return aim;
    if (banning()) return {kind: 'ban'};
    if (match.turns) { const t = nextTurn(match); return t && {kind: 'seat', side: t.side, i: t.i}; }
    const side = !isFull(match, 'enemies') ? 'enemies' : !isFull(match, 'allies') ? 'allies' : null;
    return side ? {kind: 'lane', side, lane: null} : mineOf(match) ? null : {kind: 'lane', side: 'allies', lane: match.lane};
  }

  let quiet;
  function say(text) {
    $('toast').textContent = text;
    $('toast').hidden = false;
    clearTimeout(quiet);
    quiet = setTimeout(() => { $('toast').hidden = true; }, 3500);
  }
  function commit(next, {keep = false} = {}) {
    if (!keep) past = [...past.slice(-29), match];
    match = next;
    held = null;
    tab = null;
    more = 3;
    look = null;
    store.set(KEY.match, {...match, at: Date.now()});
    draw();
  }
  function setPool(next) { pool = next; store.set(KEY.pool, pool); draw(); }
  function setOpt(change) { opt = {...opt, ...change}; store.set(KEY.opt, opt); draw(); }
  function setUpdates(next) {
    updates = next;
    data = applyUpdates(base, updates);
    // Bỏ một tướng tự thêm thì trận đang dở và danh sách tướng không được giữ tên đó nữa.
    match = restore(data, JSON.stringify(match));
    pool = restorePool(data, JSON.stringify(pool));
    past = [];
    look = null;
    store.set(KEY.updates, updates);
    store.set(KEY.match, {...match, at: Date.now()});
    store.set(KEY.pool, pool);
    draw();
  }

  function put(name, to = target(), lane = null) {
    $('q').value = '';
    if (!to) return draw();
    if (to.kind === 'ban') return commit(match.bans.includes(name) ? unban(match, name) : ban(match, name));
    if (to.kind === 'plan') { aim = null; return commit({...match, plan: name, bans: match.bans.filter(n => n !== name)}); }
    let next = to.kind === 'seat' ? seat(match, name, to.side, to.i) : add(data, match, name, to.side, to.lane);
    if (lane && next !== match && !(to.side === 'allies' && next.allies[next.slot] === name)) next = setLaneOf(data, next, name, lane);
    aim = null;
    commit(next);
  }

  function drawBoard(d) {
    const to = target(), turns = turnsOf(match);
    for (const [id, side] of [['us', 'allies'], ['them', 'enemies']]) {
      const at = lanesNow(data, match, side), laneOf = n => LANES.find(l => at[l] === n) ?? null;
      $(id).innerHTML = (match.turns ? [0, 1, 2, 3, 4].map(i => ({i, name: match[side][i], lane: match[side][i] ? laneOf(match[side][i]) : side === 'allies' && i === match.slot ? match.lane : null, turn: turns.find(t => t.side === side && t.i === i).n, mine: side === 'allies' && i === match.slot, now: to?.kind === 'seat' && to.side === side && to.i === i}))
        : LANES.map((lane, i) => ({i, name: at[lane] ?? null, lane, mine: side === 'allies' && lane === match.lane, now: to?.kind === 'lane' && to.side === side && to.lane === lane})))
        .map(t => tile({...t, art, side, picked: held === t.name && Boolean(held)})).join('');
      const c = side === 'allies' ? [d.me, ...Object.values(d.allies)].filter(Boolean) : Object.values(d.enemies), style = readComp(data, c).style;
      $(`${id}-head`).innerHTML = `${side === 'allies' ? 'Đội mình' : 'Đội địch'}${style ? `<span>${esc(style.name)}</span>` : ''}`;
    }
  }

  function drawTurn(d) {
    const t = match.turns ? nextTurn(match) : null, mine = t?.side === 'allies' && t.i === match.slot, full = match.allies.every(Boolean) && match.enemies.every(Boolean), ours = t?.side === 'allies', ban = banning();
    const title = ban ? isEmpty(match) ? 'Trận mới' : 'Đang cấm' : full ? 'Đã đủ mười tướng' : !match.turns ? 'Nhập tự do' : mine ? `Lượt ${t.n}: tới bạn chọn` : `Lượt ${t.n}: ${ours ? 'đội mình' : 'địch'} chọn`;
    const sub = ban ? 'Nhập tướng hai đội cấm. Cấm xong hoặc không cấm thì vào lượt chọn.' : full ? 'Xem cách lên đồ và kế hoạch trận.' : !match.turns ? 'Thấy ai thì gõ người đó, app tự xếp đường.' : isDouble(match) ? `${ours ? 'Đội mình' : 'Địch'} được chọn liền hai tướng.` : mine ? turnNote(d) : ours ? 'Gợi ý cho đồng đội ở các đường còn trống.' : 'Đoán trước địch lấy ai để còn cấm hoặc chọn đối phó.';
    $('turn').className = `turn ${full || !t || ban ? '' : ours ? 'us' : 'them'}`;
    $('turn').innerHTML = `<div><h1>${title}</h1><p>${esc(sub)}</p></div><div class="row">${past.length ? '<button type="button" class="quiet" data-do="undo" aria-label="Lùi lại một bước"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6L4 11l5 5M4 11h10a6 6 0 0 1 0 12h-2" transform="translate(0 -3)"/></svg></button>' : ''}${isEmpty(match) ? '' : '<button type="button" class="quiet" data-do="fresh">Trận mới</button>'}</div>`;
    const to = target();
    $('find').hidden = !to;
    if (to) {
      const place = to.kind === 'ban' ? 'Cấm' : to.kind === 'plan' ? 'Tướng bạn định chơi' : to.side === 'allies' && (to.kind === 'seat' ? to.i === match.slot : to.lane === match.lane) ? 'Bạn' : `${to.side === 'allies' ? 'Đội mình' : 'Địch'}${to.kind === 'seat' ? `, lượt ${turnsOf(match).find(x => x.side === to.side && x.i === to.i).n}` : to.lane ? `, ${LANE[to.lane]}` : ''}`;
      const pick = (kind, text, on) => `<button type="button" data-aim="${kind}" aria-pressed="${on}">${text}</button>`;
      $('into').innerHTML = match.turns ? `${ban ? '' : pick('turn', to.kind === 'seat' ? place : 'Lượt này', to.kind === 'seat')}${pick('ban', 'Cấm', to.kind === 'ban')}${picked() ? '' : pick('plan', 'Tướng định chơi', to.kind === 'plan')}${ban ? '<button type="button" class="next" data-do="pick">Vào lượt chọn</button>' : ''}`
        : `${pick('enemies', to.side === 'enemies' && to.lane ? place : 'Địch', to.side === 'enemies')}${pick('allies', to.side === 'allies' && to.lane && to.lane !== match.lane ? place : 'Đội mình', to.side === 'allies' && to.lane !== match.lane)}${pick('me', 'Bạn', to.side === 'allies' && to.lane === match.lane)}${pick('ban', 'Cấm', to.kind === 'ban')}`;
      $('q').placeholder = to.kind === 'ban' ? 'Gõ tướng bị cấm' : to.kind === 'plan' ? 'Gõ tướng bạn muốn chơi' : 'Gõ tên tướng';
      $('q').setAttribute('aria-label', `Gõ tên tướng, thêm vào: ${place}`);
    }
    $('bans').innerHTML = `${match.plan ? `<span>Bạn định chơi</span><button type="button" data-do="unplan" aria-label="Thôi không định chơi ${esc(match.plan)}">${art.face(match.plan)}${esc(match.plan)}</button>` : ''}${match.bans.length ? `<span>Đã cấm</span>${match.bans.map(n => `<button type="button" data-unban="${esc(n)}" aria-label="Bỏ cấm ${esc(n)}">${art.face(n)}</button>`).join('')}` : ''}`;
    $('setup-line').textContent = `Bạn đi ${LANE[match.lane]}${match.turns ? `, chọn thứ ${match.slot + 1}, đội chọn ${match.first ? 'trước' : 'sau'}` : ', nhập tự do'}`;
    $('setup-body').innerHTML = setupBody(match, opt, keys.has('more'));
    // Trận mới thì thiết lập nằm trên cùng; vào trận rồi thì dẹp xuống cuối.
    if (isEmpty(match) !== ($('setup').nextElementSibling === $('find'))) { isEmpty(match) ? $('find').before($('setup')) : $('teams').after($('setup')); $('setup').open = isEmpty(match); }
    $('chosen').hidden = !held;
    if (held) {
      const side = match.allies.includes(held) ? 'allies' : 'enemies', at = lanesNow(data, match, side);
      $('chosen').innerHTML = `<p>${art.face(held)}<b>${esc(held)}</b> đi đường nào?</p><div class="chips n5">${LANES.map(l => `<button type="button" data-lane-of="${l}" aria-pressed="${at[l] === held}">${LANE[l]}</button>`).join('')}</div><div class="row"><button type="button" class="quiet" data-do="replace">Đổi tướng</button><button type="button" class="quiet" data-do="drop">Bỏ ra</button><button type="button" class="quiet" data-look="${esc(held)}" data-go="build">Xem đồ</button><button type="button" class="quiet" data-do="unhold">Đóng</button></div>`;
    }
  }

  function drawFound() {
    const q = $('q').value, l = search(data, q), used = new Set([...match.allies, ...match.enemies, ...match.bans]);
    $('found').innerHTML = l.map(n => `<button type="button" data-put="${esc(n)}"${used.has(n) ? ' class="used"' : ''}>${art.face(n)}<span>${esc(n)}</span></button>`).join('') || (q.trim() ? '<p>Không có tướng nào tên như vậy.</p>' : '');
  }

  function drawAdvice(d) {
    const t = match.turns ? nextTurn(match) : null, foe = t?.side === 'enemies', mineNow = t?.side === 'allies' && t.i === match.slot, free = !match.turns;
    const open = {turn: Boolean(t) && !mineNow && !banning(), me: !d.me, ban: true}, auto = banning() || !picked() && !aim && free ? 'ban' : aim?.kind === 'ban' ? 'ban' : open.turn && match.turns ? 'turn' : open.me ? 'me' : null;
    const now = tab && open[tab] ? tab : auto;
    if (!now) { $('advice').innerHTML = d.me ? `<div class="done">${art.face(d.me)}<p><b>Bạn chơi ${esc(d.me)}.</b> App đã tính xong cho trận này.</p><button type="button" class="go" data-page="build">Lên đồ</button><button type="button" class="go" data-page="plan">Kế hoạch trận</button></div>` : ''; return; }
    const tabs = [open.turn && ['turn', foe ? 'Địch hay lấy' : 'Cho đồng đội'], open.me && ['me', 'Cho bạn'], ['ban', 'Nên cấm']].filter(Boolean).map(([k, x]) => `<button type="button" data-tab="${k}" aria-pressed="${k === now}">${x}</button>`).join('');
    const kind = now === 'turn' && foe ? 'foe' : now, own = now === 'me' ? suggestPicks(data, d, more) : null;
    const list = now === 'ban' ? suggestBans(data, d, 5) : own ? own.picks : suggestTurn(data, d, t.side, more).picks;
    const pairs = now === 'turn' && isDouble(match) ? suggestPairs(data, d, t.side) : [];
    const lead = now === 'ban' ? d.plan ? `Ưu tiên kẻ khắc ${d.plan}.` : Object.values(pool).includes(2) ? 'Thắng nhiều, hay gặp, hoặc khắc tướng tủ của bạn.' : 'Đang thắng nhiều và hay gặp nhất.' : now === 'me' ? turnNote(d) : foe ? 'Theo đường còn trống, mức hay gặp và đội hình hai bên.' : 'Bù chỗ đội đang thiếu và khắc đội hình địch.';
    $('advice').innerHTML = `<div class="chips strong" role="group" aria-label="Loại gợi ý">${tabs}</div><p class="lead">${esc(lead)}</p>
      ${pairs.map(p => `<p class="pairs">${p.names.map(n => art.face(n)).join('')}<span><b>${foe ? 'Địch có thể lấy cặp' : 'Lấy liền cặp'} ${p.names.map(esc).join(' và ')}.</b> ${esc(p.why)}</span></p>`).join('')}
      <div class="cards">${list.map((s, i) => card(art, data, s, {kind, first: !i, open: keys.has(`${kind}:${s.name}`), how: kind !== 'ban'})).join('')}</div>
      ${own?.avoid ? `<p class="pairs avoid">${art.face(own.avoid.name)}<span><b>Tránh ${esc(own.avoid.name)}.</b> ${esc(own.avoid.reasons[0].text)}</span></p>` : ''}
      ${now === 'ban' ? banning() ? '<p class="row"><button type="button" class="go" data-do="pick">Cấm xong, bắt đầu chọn</button></p>' : '' : more < 10 ? '<p class="row"><button type="button" class="quiet" data-do="more">Xem thêm gợi ý</button></p>' : ''}${sources(data)}`;
  }

  /** Trang đồ và kế hoạch luôn có nội dung: tướng của bạn, không thì tướng định chơi, không thì gợi ý tốt nhất. */
  function subject() {
    const d = view(), name = look?.name ?? d.me ?? d.plan ?? suggestPicks(data, d).picks[0]?.name, enemy = Object.values(d.enemies).includes(name), at = LANES.find(l => d.allies[l] === name || d.enemies[l] === name);
    const lane = look?.lane ?? (name === d.me ? d.lane : at ?? (data.builds[name]?.[d.lane] ? d.lane : lanesOf(data, name)[0]));
    const all = enemy ? {us: d.enemies, them: {...d.allies, ...d.me ? {[d.lane]: d.me} : {}}} : {us: {...d.allies, ...d.me ? {[d.lane]: d.me} : {}}, them: d.enemies};
    const allies = Object.fromEntries(Object.entries(all.us).filter(([l, n]) => n !== name && l !== lane));
    const note = name === d.me ? null : look ? 'Bạn đang xem thử tướng này.' : name === d.plan ? 'Tướng bạn định chơi.' : 'Bạn chưa chọn tướng, app lấy tạm gợi ý tốt nhất.';
    return {name, lane, note, draft: {lane, me: name, allies, enemies: all.them, bans: d.bans}};
  }
  const drawBuild = () => { const s = subject(); $('build').innerHTML = buildPage(art, data, {...s, build: makeBuild(data, s.draft, mode), mode, change: n => itemChange(data, n), editing: keys.has('edit')}); };
  const drawPlan = () => { const s = subject(); $('plan').innerHTML = planPage(art, data, {...s, plan: makePlan(data, s.draft, {red: opt.red}), red: opt.red}); };
  const drawData = () => { const typed = $('paste')?.value ?? ''; $('data').innerHTML = dataPage(art, data, {updates, pool, paste, opt, keys, fresh: freshPatches(data)}); $('paste').value = typed; };

  function draw() {
    for (const p of ['draft', 'build', 'plan', 'data']) $(p).hidden = p !== page;
    for (const b of $('tabs').children) b.setAttribute('aria-current', b.dataset.page === page ? 'page' : 'false');
    if (page === 'draft') {
      const d = view(), us = {...d.allies, ...d.me ? {[d.lane]: d.me} : {}};
      drawBoard(d); drawTurn(d); drawFound(); drawAdvice(d);
      $('teams').innerHTML = teams(readComp(data, Object.values(us), us), readComp(data, Object.values(d.enemies), d.enemies));
    } else ({build: drawBuild, plan: drawPlan, data: drawData})[page]();
  }
  function go(to) { page = to; held = null; draw(); scrollTo(0, 0); }

  function tapTile(el) {
    const {side, i, at, name} = el.dataset;
    if (name) { held = held === name ? null : name; return draw(); }
    held = null;
    aim = match.turns ? {kind: 'seat', side, i: Number(i)} : {kind: 'lane', side, lane: at};
    draw();
    $('q').focus();
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); } catch {
      const box = Object.assign(document.createElement('textarea'), {value: text});
      document.body.append(box); box.select(); document.execCommand('copy'); box.remove();
    }
    say('Đã chép kế hoạch, dán vào khung chat là xong.');
  }

  function saveFile() {
    const blob = new Blob([JSON.stringify({app: 'rift-suite', v: 1, match, pool, opt, updates}, null, 1)], {type: 'application/json'});
    const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: 'rift-suite-sao-luu.json'});
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function openFile(file) {
    let raw;
    try { raw = JSON.parse(await file.text()); } catch { raw = null; }
    if (raw?.app !== 'rift-suite') return say('File này không phải file sao lưu của Rift Suite.');
    updates = restoreUpdates(base, JSON.stringify(raw.updates));
    data = applyUpdates(base, updates);
    match = restore(data, JSON.stringify(raw.match));
    pool = restorePool(data, JSON.stringify(raw.pool));
    setOpt(readOpt(JSON.stringify(raw.opt)));
    setUpdates(updates);
    say('Đã mở lại dữ liệu đã lưu.');
  }

  const DO = {
    undo() { const last = past.at(-1); past = past.slice(0, -1); aim = null; commit(last, {keep: true}); },
    fresh() { aim = null; begun = false; commit(newMatch(match)); scrollTo(0, 0); say('Đã mở trận mới. Bấm Lùi lại nếu lỡ tay.'); },
    unplan() { commit({...match, plan: null}); },
    drop() { commit(drop(match, held)); },
    unhold() { held = null; draw(); },
    replace() { const side = match.allies.includes(held) ? 'allies' : 'enemies', i = match[side].indexOf(held), at = lanesNow(data, match, side); aim = match.turns ? {kind: 'seat', side, i} : {kind: 'lane', side, lane: LANES.find(l => at[l] === held)}; held = null; draw(); $('q').focus(); },
    pick() { begun = true; tab = null; aim = null; draw(); scrollTo(0, 0); },
    more() { more = more < 6 ? 6 : 10; draw(); },
    copy() { const s = subject(); copy(planText(data, s.draft, makePlan(data, s.draft, {red: opt.red}))); },
    export: saveFile,
    cancel() { paste = null; $('paste').value = ''; draw(); },
    apply() {
      const next = structuredClone(updates);
      if (paste.kind === 'rates') next.meta = paste.meta; else { const {unknown, ...p} = paste.patch; next.patches = [...next.patches.filter(x => x.v !== p.v), p]; }
      const text = paste.kind === 'rates' ? 'Đã thay bảng tỉ lệ thắng.' : paste.old ? `Đã ghi nhận bản ${paste.patch.v}.` : `Đã tính bản ${paste.patch.v} vào gợi ý.`;
      paste = null; $('paste').value = '';
      setUpdates(next); say(text);
    },
    'new-champion'() {
      const name = $('nc-name').value.trim();
      if (!name || search(data, name, 200).some(n => n.toLowerCase() === name.toLowerCase())) return say(name ? 'Tướng này đã có trong app.' : 'Nhập tên tướng mới trước đã.');
      setUpdates({...updates, champions: {...updates.champions, [name]: {like: $('nc-like').value, lanes: [$('nc-lane').value]}}}); say(`Đã thêm ${name}.`);
    },
    'new-item'() {
      const name = $('ni-name').value.trim();
      if (!name || Object.entries(data.items).some(([n, i]) => [n, i.vn].some(x => x.toLowerCase() === name.toLowerCase()))) return say(name ? 'Món này đã có trong app.' : 'Nhập tên món mới trước đã.');
      setUpdates({...updates, items: {...updates.items, [name]: {like: $('ni-like').value}}}); say(`Đã thêm ${name}.`);
    },
    gone() { const n = $('og-name').value; if (updates.items[n]) return say('Món này do bạn thêm, bỏ ở danh sách bên dưới.'); const vn = data.items[n].vn; setUpdates({...updates, gone: [...updates.gone, n]}); say(`Đã bỏ ${vn} khỏi mọi bộ đồ.`); },
    'save-build'() {
      const s = subject(), v = [...$('build').querySelectorAll('.edit select')].map(x => x.value), items = v.slice(0, 5), groups = items.map(n => data.items[n].group).filter(Boolean);
      if (new Set(items).size < 5) return say('Có hai món trùng nhau.');
      if (new Set(groups).size < groups.length) return say('Có hai món cùng loại, trong game không mua chung được.');
      if (!data.builds[s.name][s.lane]) return say('Tướng này chưa có bộ riêng cho đường này nên chưa sửa được.');
      keys.delete('edit');
      const keep = look; setUpdates({...updates, builds: {...updates.builds, [`${s.name}|${s.lane}`]: {items, boots: v[5]}}}); look = keep; draw(); say('Đã lưu bộ đồ của bạn.');
    },
    'reset-build'() { const s = subject(), keep = look, {[`${s.name}|${s.lane}`]: _, ...builds} = updates.builds; setUpdates({...updates, builds}); look = keep; draw(); say('Đã trả về bộ gốc.'); },
  };

  const AIM = {turn: () => null, ban: () => ({kind: 'ban'}), plan: () => ({kind: 'plan'}), enemies: () => ({kind: 'lane', side: 'enemies', lane: null}), allies: () => ({kind: 'lane', side: 'allies', lane: null}), me: () => ({kind: 'lane', side: 'allies', lane: match.lane})};
  const SET = {lane: v => commit(setUp(match, {lane: v})), turns: v => { aim = null; commit(setUp(match, {turns: v === 'true'})); }, first: v => { aim = null; commit(setUp(match, {first: v === 'true'})); }, slot: v => { aim = null; commit(setUp(match, {slot: Number(v)})); }, meta: v => setOpt({meta: Number(v)}), only: v => setOpt({only: v === 'true'})};

  document.addEventListener('click', e => {
    const el = e.target.closest('button');
    if (!el) return;
    const d = el.dataset;
    if (d.page) go(d.page);
    else if (d.do) DO[d.do]();
    else if (d.set) SET[d.set](d.v);
    else if (d.aim) { aim = AIM[d.aim](); draw(); $('q').focus(); }
    else if (d.tab) { tab = d.tab; more = 3; draw(); }
    else if (d.put) { put(d.put); $('q').focus(); }
    else if (d.take) { const own = d.kind === 'me'; put(d.take, own ? {kind: 'seat', side: 'allies', i: match.slot} : target()?.kind === 'seat' ? target() : {kind: 'seat', side: nextTurn(match).side, i: nextTurn(match).i}, own ? null : d.lane); }
    else if (d.ban) commit(ban(match, d.ban));
    else if (d.unban) commit(unban(match, d.unban));
    else if (d.laneOf) commit(setLaneOf(data, match, held, d.laneOf));
    else if (d.look) { look = {name: d.look, lane: d.lane ?? null}; d.go ? go(d.go) : draw(); }
    else if (d.mode) { mode = d.mode; draw(); }
    else if (d.red) setOpt({red: opt.red === d.red ? null : d.red});
    else if (d.pool) setPool(cyclePool(pool, d.pool));
    else if (d.undo) {
      const [kind, ...rest] = d.undo.split('|'), k = rest.join('|'), next = structuredClone(updates);
      if (kind === 'meta') next.meta = null; else if (kind === 'gone') next.gone = next.gone.filter(n => n !== k); else if (kind === 'patches') next.patches = next.patches.filter(p => p.v !== k); else delete next[kind][k];
      setUpdates(restoreUpdates(base, JSON.stringify(next))); say('Đã bỏ.');
    } else if (d.side) tapTile(el);
  });

  document.addEventListener('toggle', e => { const k = e.target.dataset?.key; if (k) keys[e.target.open ? 'add' : 'delete'](k); }, true);
  document.addEventListener('submit', e => { e.preventDefault(); DO[{'new-champion': 'new-champion', 'new-item': 'new-item', 'old-item': 'gone'}[e.target.id]]?.(); });
  document.addEventListener('change', e => {
    if (e.target.dataset.dir) { const [kind, i] = e.target.dataset.dir.split('|'); paste.patch[kind][i].dir = Number(e.target.value); draw(); }
    if (e.target.id === 'pool-add' && e.target.value) setPool({...pool, [e.target.value]: 2});
    if (e.target.id === 'import' && e.target.files[0]) openFile(e.target.files[0]);
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'q') drawFound();
    if (e.target.id === 'paste') {
      const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      paste = e.target.value.trim() ? readPaste(data, e.target.value, today) : null;
      if (paste?.kind === 'patch') paste.old = !freshPatches({...data, patches: [paste.patch]}).length;
      draw();
    }
  });
  $('q').addEventListener('keydown', e => {
    if (e.key === 'Enter') { const first = search(data, $('q').value)[0]; if (first) put(first); }
    if (e.key === 'Escape') { $('q').value = ''; aim = null; draw(); }
  });
  // Giữ bàn phím mở khi chạm vào kết quả, để gõ tiếp tướng sau.
  $('found').addEventListener('pointerdown', e => e.preventDefault());

  // Kéo một tướng sang ô khác để đổi chỗ.
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('.tile.full');
    if (el && e.button === 0) drag = {el, id: e.pointerId, x: e.clientX, y: e.clientY, ghost: null};
  });
  const tileAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.tile') ?? null;
  const endDrag = () => { drag?.ghost?.remove(); document.querySelectorAll('.drop,.lift').forEach(x => x.classList.remove('drop', 'lift')); drag = null; };
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      drag.ghost = Object.assign(document.createElement('span'), {className: 'ghost', innerHTML: art.face(drag.el.dataset.name)});
      document.body.append(drag.ghost);
      drag.el.classList.add('lift');
    }
    Object.assign(drag.ghost.style, {left: `${e.clientX}px`, top: `${e.clientY}px`});
    const over = tileAt(e);
    document.querySelectorAll('.drop').forEach(x => x !== over && x.classList.remove('drop'));
    if (over && over !== drag.el) over.classList.add('drop');
  });
  document.addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const {el, ghost} = drag, over = ghost && tileAt(e), {name} = el.dataset;
    endDrag();
    if (!ghost) return;
    // Kéo xong thì trình duyệt vẫn bắn thêm một cú chạm; bỏ qua cú đó.
    const stop = c => { c.stopPropagation(); c.preventDefault(); };
    addEventListener('click', stop, {capture: true, once: true});
    setTimeout(() => removeEventListener('click', stop, {capture: true}), 60);
    if (!over || over === el) return;
    const {side, i, at} = over.dataset;
    commit(match.turns ? seat(match, name, side, Number(i)) : add(data, match, name, side, at));
  });
  document.addEventListener('pointercancel', endDrag);

  draw();
}

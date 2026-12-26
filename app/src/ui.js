// Trạng thái và thao tác trên màn hình. Tính toán nằm ở các file khác, chữ và hình nằm ở view.js.
import {LANES, lanesOf} from './base.js';
import {readPaste, applyUpdates, restoreUpdates, freshPatches, itemChange} from './patch.js';
import {readComp, readTeam} from './team.js';
import {suggestPicks, suggestTurn, suggestPairs, suggestBans, turnNote} from './pick.js';
import {newMatch, toDraft, lanesNow, mineOf, isEmpty, turnsOf, nextTurn, isDouble, seat, add, drop, ban, unban, bansOf, banFull, MAX_BANS, setLaneOf, setUp, isFull, isStale, cyclePool, restorePool, restore, search} from './draft.js';
import {makeBuild} from './build.js';
import {makePlan, makeBrief, whenFed, planText} from './play.js';
import {LANE, STEPS, STAGE, stageBar, stepBar, nextBar, pageBar, svg, esc, sprites, tile, card, teams, setupBody, banRow, banPick, myBan, banned, kit, kitNotes, wrongLane, sources, briefPage, buildPage, planPage, dataPage} from './view.js';
import {gridOf} from './grid.js';

const KEY = {match: 'rift-suite-tran', pool: 'rift-suite-tuong-tu', updates: 'rift-suite-cap-nhat', opt: 'rift-suite-tuy-chon'};
const METAS = [0.4, 1, 1.6];
/** Ba trang của bước Sẵn sàng. Bản dùng với AI có thêm trang hỏi AI. */
const PAGES = [['brief', 'Tóm tắt'], ['build', 'Trang bị'], ['plan', 'Kế hoạch']];

/** `mount`: phần dùng với AI (ai.js) gắn thêm vào các trang; bản chạy offline không có. */
export function start(base, pics, mount = null) {
  const $ = id => document.getElementById(id), art = sprites(pics);
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* trình duyệt chặn lưu thì vẫn dùng bình thường */ } },
  };
  const readOpt = text => { let o; try { o = JSON.parse(text) ?? {}; } catch { o = {}; } return {meta: METAS.includes(o.meta) ? o.meta : 1, only: o.only === true, red: ['baron', 'dragon'].includes(o.red) ? o.red : null}; };

  let updates = restoreUpdates(base, store.get(KEY.updates)), data = applyUpdates(base, updates);
  let match = restore(data, store.get(KEY.match)), pool = restorePool(data, store.get(KEY.pool)), opt = readOpt(store.get(KEY.opt));
  let ai = null, pages = PAGES, page = 'draft', aim = null, fed = null, held = null, tab = null, more = 3, look = null, banFor = 'me', mode = 'match', paste = null, past = [];
  // Màn rộng còn chỗ thì mở sẵn phần đọc hai đội.
  const wide = () => innerWidth >= 1000, keys = new Set(wide() ? ['kit', 'teams'] : ['kit']);
  const stale = isStale(store.get(KEY.match), Date.now()) && !isEmpty(match);
  if (stale) { past = [match]; match = newMatch(match); }

  const view = () => ({...toDraft(data, match), pool, onlyPool: opt.only, metaWeight: opt.meta});
  const picked = () => [...match.allies, ...match.enemies].some(Boolean);
  /** Các bước theo đúng trình tự cấm chọn, mỗi bước một màn. Mở lại app thì vào bước đang dở. */
  const stageOf = () => picked() ? 'pick' : match.bans.length ? 'ban' : 'setup';
  let stage = stageOf(), step = {build: 'items', plan: 'phases'};
  /** Tướng vừa gõ sẽ vào đâu: ô đang trỏ, không thì lượt tiếp theo, hết lượt thì thôi. */
  function target() {
    if (aim) return aim;
    if (match.turns) { const t = nextTurn(match); return t && {kind: 'seat', side: t.side, i: t.i}; }
    const side = !isFull(match, 'enemies') ? 'enemies' : !isFull(match, 'allies') ? 'allies' : null;
    return side ? {kind: 'lane', side, lane: null} : mineOf(match) ? null : {kind: 'lane', side: 'allies', lane: match.lane};
  }

  /** Đưa con trỏ về ô gõ để nhập tiếp; đang mở lưới tướng thì ở lại lưới. */
  const find = (id = 'q') => { if (!$('grid').open) $(id).focus(); };
  const grid = gridOf({$, art, placeOf: to => placeOf(to), now: () => ({data, match, pool, banFor, to: target()})});
  /** Chỉ thay khi nội dung khác đi, để nút không bị dựng lại giữa lúc đang chạm. */
  const shown = {};
  const paint = (id, html) => { if (shown[id] !== html) $(id).innerHTML = shown[id] = html; };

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
    let next = to.kind === 'seat' ? seat(match, name, to.side, to.i) : add(data, match, name, to.side, to.lane);
    if (lane && next !== match && !(to.side === 'allies' && next.allies[next.slot] === name)) next = setLaneOf(data, next, name, lane);
    aim = null;
    commit(next);
  }

  /** Ở bước cấm thì ghi cho người đang mở: bạn, đồng đội hoặc đội địch. Đồng đội đủ bốn thì tự sang đội địch và ngược lại. */
  function banOne(name, side = [...stage === 'ban' ? [banFor] : [], 'allies', 'enemies', 'me'].find(s => !banFull(match, s))) {
    $('qb').value = '';
    if ([...match.allies, ...match.enemies].includes(name)) { draw(); return say(`${name} đã được chọn.`); }
    if (match.bans.includes(name)) { draw(); return say(`${name} đã bị cấm.`); }
    if (!side) return say('Hai đội đã cấm đủ mười tướng.');
    const next = ban(match, name, side), other = {allies: 'enemies', enemies: 'allies'}[side];
    if (other && side === banFor && banFull(next, side) && !banFull(next, other)) banFor = other;
    commit(next);
  }

  const ready = () => pages.some(([k]) => k === page), full = () => isFull(match, 'allies') && isFull(match, 'enemies');
  /** Thanh trên cho biết đang ở bước nào, thanh dưới là việc làm tiếp theo. */
  function drawBars() {
    const now = page === 'draft' ? stage : ready() ? 'ready' : null, order = STAGE.map(([k]) => k), done = order.filter((k, i) => i < order.indexOf(now) || k === 'ban' && match.bans.length || k === 'pick' && full());
    document.body.dataset.at = now ?? page;
    paint('stages', stageBar(now, done));
    paint('steps', stepBar(page, step[page]));
    $('steps').hidden = !STEPS[page];
    $('tabs').hidden = !now;
    $('tabs').className = `tabs ${ready() ? 'pages' : 'act'}`;
    paint('tabs', !now ? '' : ready() ? pageBar(pages, page) : nextBar({setup: {attrs: 'data-stage="ban"', text: 'Tiếp tục: cấm tướng'}, ban: {back: 'setup', attrs: 'data-stage="pick"', text: 'Tiếp tục: chọn tướng', calm: !match.myBan && banFor === 'me' && !banFull(match, 'me')},
      pick: {back: 'ban', attrs: 'data-stage="ready"', text: full() ? 'Tiếp tục: sẵn sàng' : 'Xem trước kế hoạch', calm: !full(), ...ai?.next()}}[stage]));
    $('menu').firstElementChild.disabled = isEmpty(match);
  }
  function menu(on) { $('menu').hidden = !on; $('menu-open').setAttribute('aria-expanded', on); }

  /** Tiêu đề phần gợi ý; bản dùng với AI có thêm nút hỏi AI ở cuối hàng. */
  const heading = (title, lead, smart) => { const h = title && `<h2>${title}</h2>`, p = lead && `<p class="lead">${esc(lead)}</p>`; return smart?.act ? `<div class="headrow">${h || p || '<i></i>'}${smart.act}</div>${h ? p : ''}${smart.bar}` : `${h}${p}${smart?.bar ?? ''}`; };

  function drawBan(d) {
    const me = banFor === 'me', full = banFull(match, banFor);
    $('ban-find').hidden = full;
    $('ban-side').innerHTML = [['me', 'Bạn'], ['allies', 'Đồng đội'], ['enemies', 'Đội địch']].map(([k, t]) => `<button type="button" data-banfor="${k}" aria-pressed="${k === banFor}">${t}${k === 'me' ? '' : ` ${bansOf(match, k).length}/${MAX_BANS[k]}`}</button>`).join('');
    $('qb').placeholder = me ? 'Nhập tướng khác' : 'Nhập tướng đã cấm';
    $('qb').setAttribute('aria-label', {me: 'Nhập tướng bạn muốn cấm', allies: 'Nhập tướng đồng đội đã cấm', enemies: 'Nhập tướng đội địch đã cấm'}[banFor]);
    $('ban-body').innerHTML = `${me ? adviseBan(d, full) : `${banned(art, bansOf(match, banFor), MAX_BANS[banFor])}<p class="lead">Không bắt buộc. Tướng đã ghi ở đây sẽ không còn được gợi ý.</p>`}`;
  }
  /** Bạn chỉ có một lượt cấm: nêu đúng một tướng, hai tướng sau dành cho lúc tướng đó đã bị cấm. */
  function adviseBan(d, full) {
    if (match.myBan) return myBan(art, match.myBan);
    if (full) return '<p class="lead">Đội ta đã cấm đủ năm tướng.</p>';
    const smart = ai?.suggest('ban', d), [top, ...rest] = (smart?.list ?? suggestBans(data, d, 3)).slice(0, 3);
    return `${heading('Bạn nên cấm', '', smart)}${top ? banPick(art, top) : ''}${rest.length ? `<h3 class="else">Nếu tướng này đã bị cấm</h3><ul class="worst">${rest.map(s => banRow(art, s, 'me')).join('')}</ul>` : ''}`;
  }

  function drawBoard(d) {
    const to = target(), turns = turnsOf(match);
    for (const [id, side] of [['us', 'allies'], ['them', 'enemies']]) {
      const at = lanesNow(data, match, side), laneOf = n => LANES.find(l => at[l] === n) ?? null;
      $(id).innerHTML = (match.turns ? [0, 1, 2, 3, 4].map(i => ({i, name: match[side][i], lane: match[side][i] ? laneOf(match[side][i]) : side === 'allies' && i === match.slot ? match.lane : null, turn: turns.find(t => t.side === side && t.i === i).n, mine: side === 'allies' && i === match.slot, now: to?.kind === 'seat' && to.side === side && to.i === i}))
        : LANES.map((lane, i) => ({i, name: at[lane] ?? null, lane, mine: side === 'allies' && lane === match.lane, now: to?.kind === 'lane' && to.side === side && to.lane === lane})))
        .map(t => tile({...t, art, side, picked: held === t.name && Boolean(held)})).join('');
      const ours = [d.me, ...Object.values(d.allies)].filter(Boolean), foes = Object.values(d.enemies), style = side === 'allies' ? readTeam(data, ours, foes)?.plan : readTeam(data, foes, ours)?.name;
      $(`${id}-head`).innerHTML = `${side === 'allies' ? 'Đội ta' : 'Đội địch'}${style ? `<span>${esc(style)}</span>` : ''}`;
    }
  }

  /** Tướng sắp nhập là của ai. */
  function placeOf(to) {
    const self = to.side === 'allies' && (to.kind === 'seat' ? to.i === match.slot : to.lane === match.lane), who = to.side === 'allies' ? 'đội ta' : 'địch';
    return {self, place: self ? 'tướng bạn chọn' : `tướng ${who}${to.kind === 'seat' ? ` chọn ở lượt ${turnsOf(match).find(x => x.side === to.side && x.i === to.i).n}` : to.lane ? ` vị trí ${LANE[to.lane]}` : ''}`};
  }

  function drawTurn(d) {
    const t = match.turns ? nextTurn(match) : null, mine = t?.side === 'allies' && t.i === match.slot, ours = t?.side === 'allies', on = stage === 'pick', v = data.patches[0]?.v;
    const title = stage === 'setup' ? isEmpty(match) ? 'Trận mới' : 'Thiết lập' : stage === 'ban' ? 'Cấm tướng' : full() ? 'Đã đủ mười tướng' : !match.turns ? 'Nhập tự do' : mine ? `Lượt ${t.n}: bạn chọn` : `Lượt ${t.n}: ${ours ? 'đội ta' : 'địch'} chọn`;
    $('turn').className = `turn ${!on || full() || !t ? '' : ours ? 'us' : 'them'}`;
    $('turn').innerHTML = `<h1>${title}</h1><div class="row">${stage === 'setup' ? `<button type="button" class="quiet" data-page="data" aria-label="Cập nhật dữ liệu${v ? `, đang dùng bản ${esc(v)}` : ''}">${v ? `Bản ${esc(v)}` : 'Dữ liệu'}</button>` : ''}${past.length ? `<button type="button" class="quiet" data-do="undo" aria-label="Hoàn tác">${svg('undo')}</button>` : ''}</div>`;
    const to = target();
    $('find').hidden = !to;
    if (to) {
      const {self, place} = placeOf(to);
      const pick = (kind, text, on) => `<button type="button" data-aim="${kind}" aria-pressed="${on}">${text}</button>`;
      // Theo lượt thì ô gõ tự biết đang tới ai; nhập tự do mới phải chọn thêm vào bên nào.
      $('into').hidden = match.turns;
      $('into').innerHTML = match.turns ? '' : `${pick('enemies', 'Đội địch', to.side === 'enemies')}${pick('allies', 'Đội ta', to.side === 'allies' && !self)}${pick('me', 'Bạn', self)}`;
      $('q').placeholder = `Nhập ${place}`;
      $('q').setAttribute('aria-label', `Nhập ${place}`);
    }
    $('chosen').hidden = !held;
    if (held) {
      const side = match.allies.includes(held) ? 'allies' : 'enemies', at = lanesNow(data, match, side);
      $('chosen').innerHTML = `<p>${art.face(held)}<span>Vị trí của <b>${esc(held)}</b></span></p><div class="chips n5">${LANES.map(l => `<button type="button" data-lane-of="${l}" aria-pressed="${at[l] === held}">${LANE[l]}</button>`).join('')}</div><div class="row"><button type="button" class="quiet" data-do="replace">Đổi tướng</button><button type="button" class="quiet" data-do="drop">Xóa</button><button type="button" class="quiet" data-look="${esc(held)}" data-go="build">Xem trang bị</button><button type="button" class="quiet" data-do="unhold">Đóng</button></div>`;
    }
  }

  function drawFound(input = 'q', out = 'found', key = 'put') {
    const q = $(input).value, l = search(data, q), used = new Set([...match.allies, ...match.enemies, ...match.bans]);
    $(out).innerHTML = l.map(n => `<button type="button" data-${key}="${esc(n)}"${used.has(n) ? ' class="used"' : ''}>${art.face(n)}<span>${esc(n)}</span></button>`).join('') || (q.trim() ? '<p>Không tìm thấy tướng.</p>' : '');
  }

  /** Vừa chốt tướng là phải đặt phép và ngọc trong trò chơi, nên hiện ngay tại đây; địch chọn thêm thì tự đổi theo. */
  function drawKit(d) {
    if (!d.me) { $('kit').innerHTML = ''; return; }
    const b = makeBuild(data, d);
    $('kit').innerHTML = `${wrongLane(data, d.me, d.lane)}<details class="setup" data-key="kit"${keys.has('kit') ? ' open' : ''}><summary>Phép và ngọc của ${esc(d.me)}</summary>${kit(art, data, b)}</details>${kitNotes(data, b)}`;
  }

  function drawAdvice(d) {
    const t = match.turns ? nextTurn(match) : null, foe = t?.side === 'enemies', mineNow = t?.side === 'allies' && t.i === match.slot;
    const open = {turn: Boolean(t) && !mineNow, me: !d.me}, now = tab && open[tab] ? tab : open.turn ? 'turn' : open.me ? 'me' : null;
    if (!now) { $('advice').innerHTML = ''; return; }
    const choice = open.turn && open.me ? `<div class="chips strong" role="group" aria-label="Loại gợi ý">${[['turn', foe ? 'Dự đoán địch' : 'Cho đồng đội'], ['me', 'Cho bạn']].map(([k, x]) => `<button type="button" data-tab="${k}" aria-pressed="${k === now}">${x}</button>`).join('')}</div>` : '', title = choice ? '' : now === 'me' ? 'Gợi ý chọn' : foe ? 'Dự đoán lượt địch' : 'Gợi ý cho đồng đội';
    const kind = now === 'turn' && foe ? 'foe' : now, own = now === 'me' ? suggestPicks(data, d, more) : null, list = own ? own.picks : suggestTurn(data, d, t.side, more).picks;
    const pairs = now === 'turn' && isDouble(match) ? suggestPairs(data, d, t.side).slice(0, more > 3 ? 2 : 1) : [];
    const smart = now === 'me' ? ai?.suggest('pick', d) : null, avoid = smart?.list ? smart.avoid : own?.avoid;
    const lead = now === 'me' ? turnNote(d) : isDouble(match) ? `${foe ? 'Đội địch' : 'Đội ta'} được chọn liên tiếp hai tướng.` : '';
    $('advice').innerHTML = `${choice}${heading(title, lead, smart)}
      ${pairs.map(p => `<p class="pairs">${p.names.map(n => art.face(n)).join('')}<span><b>${foe ? 'Địch có thể chọn cặp' : 'Cặp phù hợp:'} ${p.names.map(esc).join(' và ')}.</b> ${esc(p.why)}</span></p>`).join('')}
      <div class="cards">${(smart?.list ?? list).map((s, i) => card(art, data, s, {kind, first: !i, open: keys.has(`${kind}:${s.name}`)})).join('')}</div>
      ${avoid ? `<p class="pairs avoid">${art.face(avoid.name)}<span><b>Không nên chọn ${esc(avoid.name)}.</b> ${esc(avoid.reasons[0].text)}</span></p>` : ''}
      ${more < 10 && !smart?.list ? '<p class="row"><button type="button" class="quiet" data-do="more">Xem thêm gợi ý</button></p>' : ''}${sources(data)}`;
  }

  /** Trang đồ và kế hoạch luôn có nội dung: tướng của bạn, không thì tướng định chơi, không thì gợi ý tốt nhất. */
  function subject() {
    const d = view(), name = look?.name ?? d.me ?? d.plan ?? suggestPicks(data, d).picks[0]?.name, enemy = Object.values(d.enemies).includes(name), at = LANES.find(l => d.allies[l] === name || d.enemies[l] === name);
    const lane = look?.lane ?? (name === d.me ? d.lane : at ?? (data.builds[name]?.[d.lane] ? d.lane : lanesOf(data, name)[0]));
    const all = enemy ? {us: d.enemies, them: {...d.allies, ...d.me ? {[d.lane]: d.me} : {}}} : {us: {...d.allies, ...d.me ? {[d.lane]: d.me} : {}}, them: d.enemies};
    const allies = Object.fromEntries(Object.entries(all.us).filter(([l, n]) => n !== name && l !== lane));
    const note = name === d.me ? null : look ? enemy ? 'Tướng của đội địch.' : at ? 'Tướng của đồng đội.' : 'Đang xem thử.' : name === d.plan ? 'Tướng dự định.' : 'Chưa chọn tướng, hiển thị theo gợi ý tốt nhất.';
    const mine = d.me ?? d.plan, back = look && name !== mine ? mine ? `Về ${mine}` : 'Đóng' : null;
    return {name, lane, note, back, draft: {lane, me: name, allies, enemies: all.them, bans: d.bans}};
  }
  /** Bản dùng với AI thay nội dung trang khi AI đã viết xong phần đó, còn lại vẫn là bản tính từ dữ liệu. */
  function show(id, at, html) { const s = subject(); $(id).innerHTML = ai ? ai.page(id, at, s, html) : html(s); }
  const drawBuild = () => show('build', step.build, s => buildPage(art, data, {...s, build: makeBuild(data, s.draft, mode), mode, step: step.build, change: n => itemChange(data, n), editing: keys.has('edit')}));
  const sum = d => { const plan = makePlan(data, d, {red: opt.red}), build = makeBuild(data, d); return {plan, build, brief: makeBrief(data, d, plan, Object.keys(build.notes).length)}; };
  const drawBrief = () => show('brief', null, s => briefPage(art, data, {...s, ...sum(s.draft)}));
  const drawPlan = () => show('plan', step.plan, s => {
    const plan = makePlan(data, s.draft, {red: opt.red}), foe = plan.threats.some(t => t.name === fed) ? fed : null;
    return planPage(art, data, {...s, plan, red: opt.red, step: step.plan, fed: foe && step.plan === 'cases' ? whenFed(data, s.draft, plan, foe) : null});
  });
  const drawData = () => { const typed = $('paste')?.value ?? ''; $('data').innerHTML = dataPage(art, data, {updates, paste, keys, fresh: freshPatches(data), backup: !ai}); $('paste').value = typed; };

  function draw() {
    for (const p of ['draft', ...pages.map(([k]) => k), 'data']) $(p).hidden = p !== page;
    drawBars();
    if (page === 'draft') {
      const d = view(), us = {...d.allies, ...d.me ? {[d.lane]: d.me} : {}};
      $('draft').dataset.stage = stage;
      for (const k of ['setup', 'ban', 'pick']) $(k).hidden = k !== stage;
      drawTurn(d);
      if (stage === 'setup') $('setup').innerHTML = setupBody(art, {match, opt, open: keys.has('more'), pool});
      else if (stage === 'ban') { drawBan(d); drawFound('qb', 'found-ban', 'putban'); }
      else { drawBoard(d); drawFound(); drawKit(d); drawAdvice(d); $('teams').innerHTML = teams(readComp(data, Object.values(us), us, Object.values(d.enemies)), readComp(data, Object.values(d.enemies), d.enemies, Object.values(us)), keys.has('teams')); }
    } else ({brief: drawBrief, build: drawBuild, plan: drawPlan, data: drawData, ask: () => ai.ask()})[page]();
    grid.draw();
    ai?.after();
  }
  /** Mỗi lần sang trang hay sang bước là một mốc, để nút Quay lại của máy về đúng chỗ trước và tải lại vẫn ở chỗ đang xem. */
  const here = () => ({page, stage, step: {...step}, look});
  function mark(way = 'pushState') { try { if (way === 'replaceState' || JSON.stringify(history.state) !== JSON.stringify(here())) history[way](here(), ''); } catch { /* nơi mở tệp không cho ghi lịch sử thì bỏ qua */ } }
  function visit(to) {
    if (['draft', 'data', ...pages.map(([k]) => k)].includes(to?.page)) page = to.page;
    look = data.champions[to?.look?.name] ? {name: to.look.name, lane: LANES.includes(to.look.lane) ? to.look.lane : null} : null;
    if (['setup', 'ban', 'pick'].includes(to?.stage)) stage = to.stage;
    for (const p of Object.keys(STEPS)) if (STEPS[p].some(([k]) => k === to?.step?.[p])) step[p] = to.step[p];
  }
  /** Sang trang khác là trở lại tướng của mình; đổi phần trong cùng một trang thì vẫn xem tiếp tướng đang xem. */
  function go(to, at, who = to === page ? look : null) { page = to; look = who; if (at) step[to] = at; held = null; draw(); mark(); scrollTo(0, 0); }
  function goStage(to) { if (to === 'ready') return go('brief'); stage = to; aim = null; go('draft'); }
  addEventListener('popstate', e => { if (!e.state) return; menu(false); grid.close(); visit(e.state); aim = null; held = null; draw(); scrollTo(0, 0); });
  /** Bàn phím che nửa dưới màn hình, nên đưa ô đang nhập lên sát mép trên. */
  function lift(id) { if (!wide()) $(id).scrollIntoView({block: 'start'}); }

  function tapTile(el) {
    const {side, i, at, name} = el.dataset;
    if (name) { held = held === name ? null : name; return draw(); }
    held = null;
    const next = match.turns ? {kind: 'seat', side, i: Number(i)} : {kind: 'lane', side, lane: at};
    aim = JSON.stringify(aim) === JSON.stringify(next) ? null : next;
    draw();
    if (aim) grid.open('pick');
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); } catch {
      const box = Object.assign(document.createElement('textarea'), {value: text});
      document.body.append(box); box.select(); document.execCommand('copy'); box.remove();
    }
    say('Đã sao chép kế hoạch.');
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
    if (raw?.app !== 'rift-suite') return say('Tệp này không phải bản sao lưu của Rift Suite.');
    updates = restoreUpdates(base, JSON.stringify(raw.updates));
    data = applyUpdates(base, updates);
    match = restore(data, JSON.stringify(raw.match));
    pool = restorePool(data, JSON.stringify(raw.pool));
    stage = stageOf();
    setOpt(readOpt(JSON.stringify(raw.opt)));
    setUpdates(updates);
    say('Đã khôi phục dữ liệu.');
  }

  const DO = {
    menu() { menu($('menu').hidden); },
    grid() { grid.open(stage === 'ban' ? 'ban' : 'pick'); },
    plan() { grid.open('plan'); },
    pool() { grid.open('pool'); },
    shut() { grid.close(); },
    undo() { const last = past.at(-1); past = past.slice(0, -1); aim = null; match = last; if (stage === 'setup' || picked()) stage = stageOf(); commit(last, {keep: true}); mark(); },
    fresh() { aim = null; stage = 'setup'; banFor = 'me'; fed = null; page = 'draft'; step = {build: 'items', plan: 'phases'}; keys.add('kit'); commit(newMatch(match)); mark(); scrollTo(0, 0); say('Đã tạo trận mới. Có thể hoàn tác để quay lại.'); },
    drop() { commit(drop(match, held)); },
    unhold() { held = null; draw(); },
    replace() { const side = match.allies.includes(held) ? 'allies' : 'enemies', i = match[side].indexOf(held), at = lanesNow(data, match, side); aim = match.turns ? {kind: 'seat', side, i} : {kind: 'lane', side, lane: LANES.find(l => at[l] === held)}; held = null; draw(); grid.open('pick'); },
    more() { more = more < 6 ? 6 : 10; draw(); },
    copy() { const s = subject(); copy(planText(data, s.draft, makePlan(data, s.draft, {red: opt.red}))); },
    mine() { look = null; draw(); mark('replaceState'); },
    /** Đóng trang dữ liệu thì về đúng chỗ đã mở nó. */
    close() { if (history.state?.page === 'data') history.back(); else goStage(stage); },
    export: saveFile,
    cancel() { paste = null; $('paste').value = ''; draw(); },
    apply() {
      const next = structuredClone(updates);
      if (paste.kind === 'rates') next.meta = paste.meta; else { const {unknown, ...p} = paste.patch; next.patches = [...next.patches.filter(x => x.v !== p.v), p]; }
      const text = paste.kind === 'rates' ? 'Đã thay bảng tỉ lệ thắng.' : paste.old ? `Đã ghi nhận bản ${paste.patch.v}.` : `Đã áp dụng bản ${paste.patch.v} vào gợi ý.`;
      paste = null; $('paste').value = '';
      setUpdates(next); say(text);
    },
    'new-champion'() {
      const name = $('nc-name').value.trim();
      if (!name || search(data, name, 200).some(n => n.toLowerCase() === name.toLowerCase())) return say(name ? 'Tướng này đã có trong dữ liệu.' : 'Chưa nhập tên tướng.');
      setUpdates({...updates, champions: {...updates.champions, [name]: {like: $('nc-like').value, lanes: [$('nc-lane').value]}}}); say(`Đã thêm ${name}.`);
    },
    'new-item'() {
      const name = $('ni-name').value.trim();
      if (!name || Object.entries(data.items).some(([n, i]) => [n, i.vn].some(x => x.toLowerCase() === name.toLowerCase()))) return say(name ? 'Trang bị này đã có trong dữ liệu.' : 'Chưa nhập tên trang bị.');
      setUpdates({...updates, items: {...updates.items, [name]: {like: $('ni-like').value}}}); say(`Đã thêm ${name}.`);
    },
    gone() { const n = $('og-name').value; if (updates.items[n]) return say('Trang bị này do bạn thêm, hãy xóa trong danh sách bên dưới.'); const vn = data.items[n].vn; setUpdates({...updates, gone: [...updates.gone, n]}); say(`Đã loại ${vn} khỏi mọi bộ trang bị.`); },
    'save-build'() {
      const s = subject(), v = [...$('build').querySelectorAll('.edit select')].map(x => x.value), items = v.slice(0, 5), groups = items.map(n => data.items[n].group).filter(Boolean);
      if (new Set(items).size < 5) return say('Có hai trang bị trùng nhau.');
      if (new Set(groups).size < groups.length) return say('Có hai trang bị cùng nhóm, không thể mua cùng lúc.');
      if (!data.builds[s.name][s.lane]) return say('Tướng này chưa có bộ riêng cho vị trí này nên không thể tùy chỉnh.');
      keys.delete('edit');
      const keep = look; setUpdates({...updates, builds: {...updates.builds, [`${s.name}|${s.lane}`]: {items, boots: v[5]}}}); look = keep; step.build = 'items'; draw(); say('Đã lưu trang bị.');
    },
    'reset-build'() { const s = subject(), keep = look, {[`${s.name}|${s.lane}`]: _, ...builds} = updates.builds; setUpdates({...updates, builds}); look = keep; step.build = 'items'; draw(); say('Đã khôi phục mặc định.'); },
  };

  const AIM = {enemies: () => ({kind: 'lane', side: 'enemies', lane: null}), allies: () => ({kind: 'lane', side: 'allies', lane: null}), me: () => ({kind: 'lane', side: 'allies', lane: match.lane})};
  const SET = {lane: v => commit(setUp(match, {lane: v})), turns: v => { aim = null; commit(setUp(match, {turns: v === 'true'})); }, first: v => { aim = null; commit(setUp(match, {first: v === 'true'})); }, slot: v => { aim = null; commit(setUp(match, {slot: Number(v)})); }, meta: v => setOpt({meta: Number(v)}), only: v => setOpt({only: v === 'true'})};

  document.addEventListener('click', e => {
    const el = e.target.closest('button');
    if (!$('menu').hidden && el?.id !== 'menu-open') menu(false);
    if (!el) return;
    const d = el.dataset;
    if (d.page) { if (d.mode) mode = d.mode; go(d.page, d.step); }
    else if (d.stage) goStage(d.stage);
    else if (d.banfor) { banFor = d.banfor; draw(); if (banFor !== 'me') find('qb'); }
    else if (d.putban) { banOne(d.putban); find('qb'); }
    else if (d.more) { keys[keys.has(d.more) ? 'delete' : 'add'](d.more); draw(); }
    else if (d.do) DO[d.do]();
    else if (d.set) SET[d.set](d.v);
    else if (d.aim) { aim = AIM[d.aim](); draw(); find(); }
    else if (d.tab) { tab = d.tab; more = 3; draw(); }
    else if (d.put) { put(d.put); find(); }
    else if (d.take) { const own = d.kind === 'me'; put(d.take, own ? {kind: 'seat', side: 'allies', i: match.slot} : target()?.kind === 'seat' ? target() : {kind: 'seat', side: nextTurn(match).side, i: nextTurn(match).i}, own ? null : d.lane); }
    else if (d.ban) banOne(d.ban, d.for);
    else if (d.unban) commit(unban(match, d.unban));
    else if (d.laneOf) commit(setLaneOf(data, match, held, d.laneOf));
    else if (d.look) { const who = {name: d.look, lane: d.lane ?? null}; if (d.go) go(d.go, null, who); else { look = who; draw(); mark('replaceState'); } }
    else if (d.mode) { mode = d.mode; draw(); }
    else if (d.red) setOpt({red: opt.red === d.red ? null : d.red});
    else if (d.pool) setPool(cyclePool(pool, d.pool));
    else if (d.plan !== undefined) { grid.close(); commit({...unban(match, d.plan), plan: d.plan || null}); }
    else if (d.filter !== undefined) grid.only(d.filter);
    else if (d.fed) { fed = fed === d.fed ? null : d.fed; draw(); }
    else if (d.undo) {
      const [kind, ...rest] = d.undo.split('|'), k = rest.join('|'), next = structuredClone(updates);
      if (kind === 'meta') next.meta = null; else if (kind === 'gone') next.gone = next.gone.filter(n => n !== k); else if (kind === 'patches') next.patches = next.patches.filter(p => p.v !== k); else delete next[kind][k];
      setUpdates(restoreUpdates(base, JSON.stringify(next))); say('Đã xóa.');
    } else if (d.side) tapTile(el);
  });

  document.addEventListener('toggle', e => { const k = e.target.dataset?.key; if (k) keys[e.target.open ? 'add' : 'delete'](k); }, true);
  document.addEventListener('submit', e => { e.preventDefault(); DO[{'new-champion': 'new-champion', 'new-item': 'new-item', 'old-item': 'gone'}[e.target.id]]?.(); });
  document.addEventListener('change', e => {
    if (e.target.dataset.dir) { const [kind, i] = e.target.dataset.dir.split('|'); paste.patch[kind][i].dir = Number(e.target.value); draw(); }
    if (e.target.id === 'import' && e.target.files[0]) openFile(e.target.files[0]);
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'q') drawFound();
    if (e.target.id === 'qb') drawFound('qb', 'found-ban', 'putban');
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
  $('qb').addEventListener('keydown', e => {
    if (e.key === 'Enter') { const first = search(data, $('qb').value)[0]; if (first) banOne(first); }
    if (e.key === 'Escape') { $('qb').value = ''; draw(); }
  });
  $('q').addEventListener('focus', () => lift('turn'));
  $('qb').addEventListener('focus', () => lift('ban-side'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('menu').hidden) { menu(false); $('menu-open').focus(); } });
  // Giữ bàn phím mở khi chạm vào kết quả, để gõ tiếp tướng sau.
  for (const id of ['found', 'found-ban']) $(id).addEventListener('pointerdown', e => e.preventDefault());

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

  // Vuốt ngang để sang phần kế bên. Mép màn hình để dành cho thao tác quay lại của máy.
  let from = null;
  document.addEventListener('touchstart', e => {
    const {clientX: x, clientY: y} = e.touches[0];
    from = STEPS[page] && e.touches.length === 1 && x > 24 && x < innerWidth - 24 && !e.target.closest('select,input') ? {x, y} : null;
  }, {passive: true});
  document.addEventListener('touchend', e => {
    if (!from || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - from.x, dy = e.changedTouches[0].clientY - from.y, keysOf = STEPS[page]?.map(([k]) => k) ?? [];
    from = null;
    const to = Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && keysOf[keysOf.indexOf(step[page]) + (dx < 0 ? 1 : -1)];
    if (to) go(page, to);
  }, {passive: true});
  document.addEventListener('touchcancel', () => { from = null; }, {passive: true});

  if (mount) {
    ai = mount({$, art, store, say, draw, copy, placeOf, now: () => ({data, match, opt, page, stage, step, banFor, look, draft: view(), subject: subject(), to: target()}),
      load(next) { aim = null; stage = 'pick'; page = 'draft'; commit(next); mark(); scrollTo(0, 0); }});
    pages = [...PAGES, ['ask', 'Hỏi AI']];
  }
  if (!stale) visit(history.state);
  draw();
  mark('replaceState');
}

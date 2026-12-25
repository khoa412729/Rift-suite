// Chữ và hình của từng trang. Hàm thuần: nhận dữ liệu đã tính, trả về HTML. Không đọc hay sửa trạng thái ở đây.
import {LANES, lanesOf, join} from './base.js';
import {howTo} from './play.js';

export const LANE = {baron: 'Baron', jungle: 'Rừng', mid: 'Giữa', dragon: 'Rồng', support: 'Hỗ trợ'};
export const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
export const num = n => String(Math.round(n * 10) / 10).replace('.', ',');
export const day = iso => { const [y, m, d] = iso.split('-'); return `${+d}/${+m}/${y}`; };

/** Cắt một ô trong tấm ảnh ghép. Tướng hoặc đồ mới chưa có ảnh thì hiện hai chữ cái đầu. */
export function sprites(pics) {
  const place = (sheet, name) => {
    const {cols, order, missing} = pics[sheet], i = order.indexOf(name), rows = Math.ceil(order.length / cols);
    return i < 0 || missing.includes(name) ? null : `background-position:${i % cols / (cols - 1) * 100}% ${Math.floor(i / cols) / (rows - 1) * 100}%`;
  };
  const cell = (cls, sheet) => name => { const at = place(sheet, name); return at ? `<i class="${cls}" style="${at}"></i>` : `<i class="${cls} none">${esc(name.slice(0, 2))}</i>`; };
  return {face: cell('fc', 'faces'), poster: cell('po', 'posters'), icon: cell('ic', 'icons')};
}

const button = (attrs, text, cls = '') => `<button type="button"${cls ? ` class="${cls}"` : ''} ${attrs}>${text}</button>`;
const chips = (key, options, now) => `<div class="chips n${options.length}" role="group">${options.map(([v, t]) => button(`data-set="${key}" data-v="${v}" aria-pressed="${String(v) === String(now)}"`, t)).join('')}</div>`;

/** Một ô trên bảng cấm chọn. */
export function tile({art, name, lane, side, i, turn, now, mine, picked}) {
  const label = name ? `${name}, ${LANE[lane] ?? ''}` : `${mine ? 'Bạn, ' : ''}${turn ? `lượt ${turn}` : LANE[lane]}, còn trống`;
  const cls = ['tile', name && 'full', now && 'now', mine && 'mine', picked && 'picked'].filter(Boolean).join(' ');
  return `<button type="button" class="${cls}" data-side="${side}" data-i="${i}"${lane ? ` data-at="${lane}"` : ''}${name ? ` data-name="${esc(name)}"` : ''} aria-label="${esc(label)}">
    <span class="pic">${name ? art.poster(name) : `<b>${turn ?? '+'}</b>`}</span><span class="who"><strong>${name ? esc(name) : mine ? 'Bạn' : ' '}</strong><small>${lane ? LANE[lane] : mine ? '' : ' '}</small></span></button>`;
}

const sign = r => r.score >= 0 ? 'good' : 'bad';
const reasonList = l => `<ul class="why">${l.map(r => `<li class="${sign(r)}">${esc(r.text)}</li>`).join('')}</ul>`;

/** Thẻ gợi ý. `kind`: turn, me, foe, ban. */
export function card(art, data, s, {kind, first, open, how}) {
  const act = kind === 'ban' ? `data-ban="${esc(s.name)}"` : `data-take="${esc(s.name)}" data-lane="${s.lane}" data-kind="${kind}"`;
  const verb = {turn: 'Chọn', me: 'Chọn', foe: 'Địch lấy', ban: 'Cấm'}[kind];
  const rate = s.win === null ? 'chưa có số liệu' : `thắng ${num(s.win)}%`;
  const more = kind === 'ban' ? '' : `<details data-key="${kind}:${esc(s.name)}"${open ? ' open' : ''}><summary>Xem kỹ</summary>${reasonList(s.all.length ? s.all : s.reasons)}${s.answer ? `<p>Nếu địch lấy, bạn có thể đáp bằng <b>${esc(s.answer)}</b>.</p>` : ''}${how ? howTo(data, s.name).map(t => `<p>${esc(t)}</p>`).join('') : ''}</details>`;
  return `<article class="card${first ? ' first' : ''}${kind === 'ban' ? ' ban' : ''}"><button type="button" class="hit" ${act} aria-label="${verb} ${esc(s.name)}"><span class="pic">${art.poster(s.name)}</span></button>
    <div class="txt"><h3>${esc(s.name)}</h3><p class="meta">${LANE[s.lane]}, ${rate}${s.main ? ', <b>tướng tủ</b>' : ''}</p>${kind === 'ban' ? `<p class="say">${esc(s.reasons[0].text)}</p>` : reasonList(s.reasons)}</div>${more}
    <div class="acts">${button(act, verb, 'go')}${kind === 'ban' ? '' : button(`data-ban="${esc(s.name)}" aria-label="${esc(s.name)} đã bị cấm"`, 'Đã bị cấm', 'quiet')}</div></article>`;
}

const POWER = ['Đầu', 'Giữa', 'Cuối'];
const powerBars = (us, them) => `<div class="power">${POWER.map((t, i) => `<div><span>${t} trận</span><p class="bar us"><i style="width:${us[i] / 3 * 100}%"></i></p><p class="bar them"><i style="width:${them[i] / 3 * 100}%"></i></p></div>`).join('')}</div>`;
const split = c => c.ad === null ? '' : `<p class="dmg"><i style="width:${Math.round(c.ad * 100)}%"></i><span>Vật lý ${Math.round(c.ad * 100)}%</span><span>Phép ${100 - Math.round(c.ad * 100)}%</span></p>`;

/** Chỗ thiếu của địch là chỗ mình khai thác: bỏ lời khuyên dành cho họ, đổi vai trong câu. */
const foeGap = s => s.replace(/: .*/, '.').replace(/địch/g, 'đội mình');

export function teams(us, them) {
  if (us.known < 3 && them.known < 3) return '';
  const col = (c, cls, who) => `<div class="team ${cls}"><p class="tag">${who}</p>${c.known < 3 ? '<h3>Chờ thêm tướng</h3><p>Đủ ba tướng app mới đọc được lối đánh.</p>'
    : `<h3>${esc(c.style.name)}</h3><p>${esc(cls === 'us' ? c.style.win : c.style.beat)}</p>${split(c)}${c.gaps.length ? `<ul class="why">${c.gaps.slice(0, 3).map(g => `<li class="${cls === 'us' ? 'bad' : 'good'}">${esc(cls === 'us' ? g.text : foeGap(g.text))}</li>`).join('')}</ul>` : cls === 'us' ? '<ul class="why"><li class="good">Đội không thiếu gì.</li></ul>' : ''}`}</div>`;
  return `<h2>Hai đội đang ra sao</h2><div class="teams">${col(us, 'us', 'Đội mình')}${col(them, 'them', 'Đội địch, cách đối phó')}</div>${us.known > 2 && them.known > 2 ? powerBars(us.power, them.power) : ''}`;
}

export function setupBody(m, opt, open) {
  return `<h4>Đường của bạn</h4>${chips('lane', LANES.map(l => [l, LANE[l]]), m.lane)}
    ${m.turns ? `<h4>Đội mình</h4>${chips('first', [[true, 'Chọn trước'], [false, 'Chọn sau']], m.first)}<h4>Bạn chọn thứ mấy trong đội</h4>${chips('slot', [0, 1, 2, 3, 4].map(i => [i, i + 1]), m.slot)}` : ''}
    <details data-key="more"${open ? ' open' : ''}><summary>Tùy chọn khác</summary><h4>Cách nhập</h4>${chips('turns', [[true, 'Theo lượt cấm chọn'], [false, 'Nhập tự do']], m.turns)}
    <h4>Tin vào tỉ lệ thắng</h4>${chips('meta', [[0.4, 'Ít'], [1, 'Vừa'], [1.6, 'Nhiều']], opt.meta)}
    <h4>Gợi ý cho bạn</h4>${chips('only', [[false, 'Mọi tướng'], [true, 'Chỉ tướng bạn chơi được']], opt.only)}</details>`;
}

export function sources(data) {
  const old = Math.floor((Date.now() - Date.parse(data.meta.date)) / 864e5), v = data.patches[0]?.v;
  return `<p class="src">Tỉ lệ thắng ngày ${day(data.meta.date)}, ${esc(data.meta.tier)}, ${esc(data.meta.source)}${v ? `. Bản cập nhật mới nhất app biết: ${esc(v)}` : ''}.${old > 30 ? ` <b>Số liệu đã cũ ${old} ngày, vào trang Cập nhật để thay.</b>` : ''}</p>`;
}

const changed = c => c ? `<em class="${c.dir > 0 ? 'good' : 'bad'}">${c.dir > 0 ? 'vừa mạnh lên' : 'vừa yếu đi'} ở ${esc(c.v)}</em>` : '';
export function hero(art, name, role, extra) {
  return `<header class="hero"><span class="pic wide">${art.poster(name)}</span><span class="pic">${art.poster(name)}</span><div><h1>${esc(name)}</h1><p>${esc(role)}</p>${extra}</div></header>`;
}

export function buildPage(art, data, {name, lane, note, build: b, mode, change, editing}) {
  const it = n => data.items[n]?.vn ?? n, cell = (n, note_, k) => `<li>${art.icon(n)}<b>${k}</b><span>${esc(it(n))}</span>${note_ ? `<small>${esc(note_)}</small>` : ''}${changed(change(n))}</li>`;
  const list = (sel, i, ok) => `<select data-slot="${i}" aria-label="${i === 5 ? 'Giày' : `Món ${i + 1}`}">${Object.entries(data.items).filter(([, x]) => !x.start && ok(x)).sort((a, z) => a[1].vn.localeCompare(z[1].vn, 'vi')).map(([n, x]) => `<option value="${esc(n)}"${n === sel ? ' selected' : ''}>${esc(x.vn)}</option>`).join('')}</select>`;
  const plain = b.items.filter(i => !data.items[i.name].boots).map(i => i.name), shoes = b.items.find(i => data.items[i.name].boots).name;
  return `${hero(art, name, `${data.champions[name].role}, ${LANE[lane].toLowerCase()}`, `${note ? `<p class="note">${esc(note)}</p>` : ''}<div class="chips">${lanesOf(data, name).map(l => button(`data-look="${esc(name)}" data-lane="${l}" aria-pressed="${l === lane}"`, LANE[l])).join('')}</div>`)}
  <div class="chips strong" role="group" aria-label="Kiểu lên đồ">${[['match', 'Theo trận này'], ['base', 'Bộ gốc'], ...b.hasAlt ? [['alt', 'Kiểu khác']] : []].map(([k, t]) => button(`data-mode="${k}" aria-pressed="${k === mode}"`, t)).join('')}</div>
  ${b.why ? `<p class="lead">${esc(b.why)}</p>` : ''}${b.own ? '<p class="lead">Đây là bộ bạn tự sửa.</p>' : ''}
  <h2>Mua theo thứ tự</h2><p class="start">${art.icon(b.start)}<span>Khởi đầu với <b>${esc(it(b.start))}</b></span></p>
  <ol class="items">${b.items.map((i, k) => cell(i.name, i.note, k + 1)).join('')}</ol>
  ${b.swaps.length ? `<h2>Đổi món khi</h2><ul class="swaps">${b.swaps.map(s => `<li>${art.icon(s.out)}<span class="to" aria-label="đổi thành">→</span>${art.icon(s.item)}<p><b>${esc(s.when)}</b> Mua ${esc(it(s.item))} thay ${esc(it(s.out))}.</p></li>`).join('')}</ul>` : ''}
  <div class="pair"><div><h2>Ngọc</h2><ul class="runes">${b.runes.map((r, i) => `<li${i ? '' : ' class="key"'}>${art.icon(r)}<span>${esc(data.runes[r].vn)}</span></li>`).join('')}</ul></div>
  <div><h2>Phép bổ trợ</h2><ul class="runes">${b.spells.map(s => `<li class="key">${art.icon(s)}<span>${esc(data.spells[s])}</span></li>`).join('')}</ul>
  <h2>Nâng chiêu</h2><ol class="levels">${b.levels.map((l, i) => `<li class="${l}"><small>Cấp ${i + 1}</small>${l}</li>`).join('')}</ol><p>Sau đó nâng tối đa ${b.skill[0]}, rồi ${b.skill[1]}, có R thì lên R.</p></div></div>
  <details class="setup" data-key="edit"${editing ? ' open' : ''}><summary>Sửa bộ đồ này</summary><p>Bản mới đổi đồ hoặc bạn có bộ quen tay thì sửa ở đây. App nhớ trên máy bạn.</p><div class="edit">${plain.map((n, i) => list(n, i, x => !x.boots)).join('')}${list(shoes, 5, x => x.boots)}</div><p class="row">${button('data-do="save-build"', 'Lưu bộ này', 'go')}${b.own ? button('data-do="reset-build"', 'Trả về bộ gốc', 'quiet') : ''}</p></details>`;
}

const EDGE = {1: ['good', 'Lợi'], 0: ['', 'Ngang'], [-1]: ['bad', 'Khó']};
export function planPage(art, data, {name, lane, note, plan: p, red}) {
  const role = [['Gánh sát thương', p.roles.carry], ['Mở giao tranh', p.roles.engage], ['Bảo vệ', p.roles.peel]].filter(r => r[1]);
  return `${hero(art, name, `${data.champions[name].role}, ${LANE[lane].toLowerCase()}`, note ? `<p class="note">${esc(note)}</p>` : '')}
  <section class="brief"><h2>${esc(p.win)}</h2><p>${esc(p.job)}</p><p class="no">${esc(p.dont)}</p>${button('data-do="copy"', 'Chép gửi đồng đội', 'quiet')}</section>
  ${role.length > 1 ? `<ul class="roles">${role.map(([t, n]) => `<li${n === name ? ' class="me"' : ''}>${art.face(n)}<span><small>${t}</small>${esc(n)}</span></li>`).join('')}</ul>` : ''}
  <div class="cols"><div><h2>Từng giai đoạn</h2>${p.path ? `<div class="chips"><span>Bùa Đỏ của mình ở gần</span>${[['baron', 'Baron'], ['dragon', 'Rồng']].map(([v, t]) => button(`data-red="${v}" aria-pressed="${red === v}"`, t)).join('')}</div>` : ''}
  <ol class="phases">${p.phases.map(x => `<li><h3>${x.title}</h3>${x.lines.map(l => `<p>${esc(l)}</p>`).join('')}</li>`).join('')}</ol>
  <h2>Quanh Rồng và Baron</h2><dl class="when">${p.objectives.map(o => `<div><dt>${o.when}</dt><dd>${esc(o.text)}</dd></div>`).join('')}</dl></div><div>
  ${p.threats.length ? `<h2>Dè chừng ai</h2><ul class="threats">${p.threats.map((t, i) => `<li${t.high || !i ? ' class="high"' : ''}>${art.face(t.name)}<p>${esc(t.text)}</p></li>`).join('')}</ul>` : ''}
  ${p.lanes.length ? `<h2>Đường nào lợi, đường nào khó</h2><ul class="edges">${p.lanes.map(l => `<li><b>${LANE[l.lane]}</b><span class="faces">${l.us.map(art.face).join('')}</span><em class="${EDGE[l.edge][0]}">${EDGE[l.edge][1]}</em><span class="faces">${l.them.map(art.face).join('')}</span><p>${esc(l.why)}</p></li>`).join('')}</ul>` : ''}
  ${p.power ? `<h2>Đội nào mạnh lúc nào</h2>${powerBars(p.power.us, p.power.them)}${p.power.text ? `<p class="lead">${esc(p.power.text)}</p>` : ''}` : ''}</div></div>
  <h2>Khi thua, ngang, thắng</h2><dl class="when three">${[['Đang thua', p.states.behind], ['Đang ngang', p.states.even], ['Đang thắng', p.states.ahead]].map(([t, v]) => `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
}

const DIR = [[1, 'Mạnh lên'], [0, 'Không đổi'], [-1, 'Yếu đi']];
const PAGES = {notes: 'https://wildrift.leagueoflegends.com/vi-vn/news/game-updates/', rates: 'https://mlol.qt.qq.com/go/lgame_battle_info/hero_rank_list_v2'};

function preview(art, data, paste) {
  if (!paste) return '';
  if (paste.kind === 'empty') return `<div class="found-note"><h3>Bản ${esc(paste.v)} không đổi tướng hay đồ nào</h3><p>Không cần cập nhật gì. Nếu bài đó có phần tướng hoặc trang bị thì chép lại cả trang rồi dán lần nữa.</p></div>`;
  if (paste.kind === 'none') return '<div class="found-note bad"><h3>App không đọc được đoạn này</h3><p>Hãy chép nguyên cả trang patch notes, từ tiêu đề tới hết phần trang bị.</p></div>';
  const unknown = l => l.length ? `<p class="bad">App chưa có: ${l.map(esc).join(', ')}. Thêm ở mục “Tướng mới, đồ mới” bên dưới.</p>` : '';
  if (paste.kind === 'rates') return `<div class="found-note"><h3>Bảng tỉ lệ thắng ngày ${day(paste.meta.date)}</h3><p>${LANES.map(l => `${LANE[l]} ${Object.keys(paste.meta.lanes[l]).length} tướng`).join(', ')}.</p>${unknown(paste.unknown)}<p class="row">${button('data-do="apply"', 'Dùng bảng này', 'go')}${button('data-do="cancel"', 'Bỏ', 'quiet')}</p></div>`;
  const rows = (kind, pic, label) => paste.patch[kind].length ? `<h4>${label}</h4><ul class="changes">${paste.patch[kind].map((c, i) => `<li>${pic(c.name)}<span>${esc(kind === 'items' ? data.items[c.name].vn : c.name)}${c.lanes ? '<small>chỉ khi đi rừng</small>' : ''}</span><select data-dir="${kind}|${i}" class="${c.dir > 0 ? 'good' : c.dir < 0 ? 'bad' : ''}" aria-label="${esc(c.name)} thay đổi thế nào">${DIR.map(([d, t]) => `<option value="${d}"${Math.sign(c.dir) === d ? ' selected' : ''}>${t}</option>`).join('')}</select></li>`).join('')}</ul>` : '';
  return `<div class="found-note"><h3>Bản ${esc(paste.patch.v)}${paste.patch.date ? `, ngày ${day(paste.patch.date)}` : ''}</h3><p>App đọc ra như dưới đây. Chỗ nào chưa đúng thì sửa lại.</p>${paste.old ? '<p class="bad">Bản này cũ hơn bảng tỉ lệ thắng đang dùng, app chỉ ghi nhận chứ không cộng trừ thêm.</p>' : ''}${rows('champions', art.face, 'Tướng')}${rows('items', art.icon, 'Đồ')}${unknown(paste.patch.unknown)}<p class="row">${button('data-do="apply"', 'Áp dụng', 'go')}${button('data-do="cancel"', 'Bỏ', 'quiet')}</p></div>`;
}

export function dataPage(art, data, {updates: u, pool, paste, opt, keys, fresh}) {
  const names = Object.keys(data.champions).sort((a, b) => a.localeCompare(b)), pick = (id, label, list, none) => `<label>${label}<select id="${id}">${none ? `<option value="">${none}</option>` : ''}${list.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
  const goods = Object.entries(data.items).filter(([, x]) => !x.start).map(([n, x]) => [n, x.vn]).sort((a, b) => a[1].localeCompare(b[1], 'vi')), latest = data.patches[0];
  const own = [...Object.entries(u.champions).map(([n, c]) => [`champions|${n}`, `${n}: tính giống ${c.like}, đi ${join(c.lanes.map(l => LANE[l]))}`]), ...Object.entries(u.items).map(([n, c]) => [`items|${n}`, `${n}: dùng như ${data.items[c.like]?.vn ?? c.like}`]), ...u.gone.map(n => [`gone|${n}`, `${n}: đã bỏ khỏi game`]), ...Object.keys(u.builds).map(k => [`builds|${k}`, `${k.split('|')[0]}, ${LANE[k.split('|')[1]]}: bộ đồ tự sửa`]), ...u.patches.map(p => [`patches|${p.v}`, `Bản ${p.v}: ${p.champions.length} tướng, ${p.items.length} món`]), ...u.meta ? [['meta|', `Tỉ lệ thắng ngày ${day(u.meta.date)}, ${u.meta.source}`]] : []];
  return `<header class="plainhead"><h1>Cập nhật dữ liệu</h1><p>${latest ? `App đang biết tới bản <b>${esc(latest.v)}</b>${latest.date ? ` (${day(latest.date)})` : ''}` : 'App chưa có bản cập nhật nào'}, tỉ lệ thắng ngày <b>${day(data.meta.date)}</b>.</p>${fresh.length ? `<p>Bản ${join(fresh.map(p => esc(p.v)))} vừa ra, bảng tỉ lệ thắng chưa kịp theo, nên app cộng trừ thêm cho tướng vừa mạnh lên hay yếu đi.</p>` : ''}</header>
  <section class="paste"><h2>Có bản mới thì làm ba bước</h2><ol class="steps"><li>Mở <a href="${PAGES.notes}" target="_blank" rel="noopener noreferrer">trang cập nhật của Riot</a>, vào bài patch notes mới nhất. Tiếng Anh hay tiếng Việt đều được.</li><li>Chọn tất cả rồi chép.</li><li>Dán vào ô này, app tự đọc.</li></ol>
  <textarea id="paste" rows="4" placeholder="Dán patch notes hoặc bảng tỉ lệ thắng vào đây" aria-label="Dán patch notes hoặc bảng tỉ lệ thắng"></textarea><div id="preview">${preview(art, data, paste)}</div>
  <p class="src">Muốn thay cả tỉ lệ thắng: mở <a href="${PAGES.rates}" target="_blank" rel="noopener noreferrer">số liệu của Tencent</a>, chép hết rồi dán vào cùng ô trên. Bảng tự làm cũng được, mỗi dòng: đường, tướng, thắng, chọn, cấm.</p></section>
  <section><h2>Tướng bạn chơi được</h2><p>Bấm một lần là tướng tủ, lần nữa là biết chơi, lần nữa là bỏ. Tướng tủ được ưu tiên khi gợi ý, và app nhắc cấm kẻ khắc họ.</p>
  <div class="pool">${Object.entries(pool).map(([n, l]) => button(`data-pool="${esc(n)}"`, `${art.face(n)}<span>${esc(n)}<small>${l === 2 ? 'Tướng tủ' : 'Biết chơi'}</small></span>`, l === 2 ? 'top' : '')).join('')}</div>
  <div class="inline">${pick('pool-add', 'Thêm tướng', names.filter(n => !pool[n]).map(n => [n, n]), 'Chọn tên')}</div>${chips('only', [[false, 'Gợi ý mọi tướng'], [true, 'Chỉ gợi ý tướng trong danh sách']], opt.only)}</section>
  <details class="setup" data-key="new"${keys.has('new') ? ' open' : ''}><summary>Tướng mới, đồ mới, đồ bị bỏ</summary>
  <form id="new-champion"><h4>Tướng mới</h4><p>Chọn một tướng có sẵn đánh giống nhất, app tính tạm theo tướng đó tới khi có bản mới.</p><div class="inline"><label>Tên<input id="nc-name" maxlength="30" autocomplete="off"></label>${pick('nc-like', 'Đánh giống', names.map(n => [n, n]))}${pick('nc-lane', 'Đường', LANES.map(l => [l, LANE[l]]))}${button('data-do="new-champion"', 'Thêm tướng', 'go')}</div></form>
  <form id="new-item"><h4>Đồ mới</h4><div class="inline"><label>Tên<input id="ni-name" maxlength="30" autocomplete="off"></label>${pick('ni-like', 'Dùng như món', goods)}${button('data-do="new-item"', 'Thêm đồ', 'go')}</div><p>Thêm xong, vào trang Lên đồ để đưa món này vào bộ của tướng bạn chơi.</p></form>
  <form id="old-item"><h4>Đồ bị bỏ khỏi game</h4><div class="inline">${pick('og-name', 'Món', goods)}${button('data-do="gone"', 'Bỏ món này', 'go')}</div><p>Mọi bộ đồ có món đó sẽ tự đổi sang món hợp nhất còn lại.</p></form></details>
  ${own.length ? `<section><h2>Những gì bạn đã cập nhật</h2><ul class="mine">${own.map(([k, t]) => `<li><span>${esc(t)}</span>${button(`data-undo="${esc(k)}"`, 'Bỏ', 'quiet')}</li>`).join('')}</ul></section>` : ''}
  <section><h2>Sao lưu</h2><p>Trình duyệt có thể xóa dữ liệu của file mở từ máy. Lưu ra một file để mở lại, hoặc chuyển sang máy khác.</p><p class="row">${button('data-do="export"', 'Lưu ra file', 'go')}<label class="btn quiet">Mở file đã lưu<input type="file" id="import" accept=".json,application/json" hidden></label></p></section>
  <p class="src">Số liệu gốc: ${esc(data.meta.source)}, ${esc(data.meta.tier)}. Mạnh lên hay yếu đi: app tự đọc từ patch notes chính thức. Lời khuyên là của app, không phải của Riot. Ảnh tướng và đồ thuộc Riot Games. Rift Suite là dự án của người hâm mộ, không được Riot Games xác nhận hay tài trợ.</p>`;
}

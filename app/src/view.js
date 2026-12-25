// Chữ và hình của từng trang. Hàm thuần: nhận dữ liệu đã tính, trả về HTML. Không đọc hay sửa trạng thái ở đây.
import {LANES, lanesOf, join} from './base.js';
import {STAGES} from './lab.js';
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
  const label = name ? `${name}, ${LANE[lane] ?? ''}` : `${mine ? 'Bạn, ' : ''}${turn ? `lượt ${turn}` : LANE[lane]}, chưa chọn`;
  const cls = ['tile', name && 'full', now && 'now', mine && 'mine', picked && 'picked'].filter(Boolean).join(' ');
  return `<button type="button" class="${cls}" data-side="${side}" data-i="${i}"${lane ? ` data-at="${lane}"` : ''}${name ? ` data-name="${esc(name)}"` : ''} aria-label="${esc(label)}">
    <span class="pic">${name ? art.poster(name) : `<b>${turn ?? '+'}</b>`}</span><span class="who"><strong>${name ? esc(name) : mine ? 'Bạn' : ' '}</strong><small>${lane ? LANE[lane] : mine ? '' : ' '}</small></span></button>`;
}

const sign = r => r.score >= 0 ? 'good' : 'bad';
const reasonList = l => `<ul class="why">${l.map(r => `<li class="${sign(r)}">${esc(r.text)}</li>`).join('')}</ul>`;

/** Thẻ gợi ý chọn tướng. `kind`: turn, me, foe. Bình thường chỉ hiện lý do chính, bấm Chi tiết mới mở hết. */
export function card(art, data, s, {kind, first, open}) {
  const act = `data-take="${esc(s.name)}" data-lane="${s.lane}" data-kind="${kind}"`, verb = kind === 'foe' ? 'Địch chọn' : 'Chọn';
  const rate = s.win === null ? 'chưa có số liệu' : `thắng ${num(s.win)}%`;
  const shown = s.reasons.map(r => r.text), rest = s.all.filter(r => !shown.includes(r.text));
  const more = open ? `<div class="more">${rest.length ? reasonList(rest) : ''}${s.answer ? `<p>Nếu địch chọn, có thể đáp trả bằng <b>${esc(s.answer)}</b>.</p>` : ''}${howTo(data, s.name).map(t => `<p>${esc(t)}</p>`).join('')}${button(`data-ban="${esc(s.name)}"`, 'Đã bị cấm', 'quiet')}</div>` : '';
  return `<article class="card${first ? ' first' : ''}"><button type="button" class="hit" ${act} aria-label="${verb} ${esc(s.name)}"><span class="pic">${art.poster(s.name)}</span></button>
    <div class="txt"><h3>${esc(s.name)}</h3><p class="meta">${LANE[s.lane]}, ${rate}${s.main ? ', <b>sở trường</b>' : ''}</p>${reasonList(s.reasons)}</div>
    <div class="acts">${button(act, verb, 'go')}${button(`data-more="${kind}:${esc(s.name)}" aria-expanded="${Boolean(open)}"`, open ? 'Thu gọn' : 'Chi tiết', 'quiet')}</div>${more}</article>`;
}

/** Một dòng trong danh sách nên cấm. `side`: đội đang ghi lượt cấm, null nếu đội đó đã cấm đủ. */
export const banRow = (art, s, side) => `<li>${art.face(s.name)}<div><p><b>${esc(s.name)}</b> <small>${LANE[s.lane]}, bị cấm ${Math.round(s.ban)}%</small></p><p>${esc(s.reasons[0].text)}</p></div>${side ? button(`data-ban="${esc(s.name)}" data-for="${side}" aria-label="Cấm ${esc(s.name)}"`, 'Cấm', 'quiet') : ''}</li>`;
/** Tướng bạn nên cấm. Bạn chỉ có một lượt cấm nên chỉ có một thẻ. */
export const banPick = (art, s) => `<div class="banpick">${art.face(s.name)}<div><h3>${esc(s.name)}</h3><small>${LANE[s.lane]}, bị cấm ${Math.round(s.ban)}%</small></div>${button(`data-ban="${esc(s.name)}" data-for="me" aria-label="Cấm ${esc(s.name)}"`, 'Cấm', 'go')}<p>${esc(s.reasons[0].text)}</p></div>`;
export const myBan = (art, name) => `<div class="yours">${art.face(name)}<p><small>Bạn cấm</small> <b>${esc(name)}</b></p>${button(`data-unban="${esc(name)}"`, 'Đổi', 'quiet')}</div>`;
/** Những tướng một đội đã cấm. Chạm vào mặt tướng là bỏ. */
export const banned = (art, names, max) => `<div class="bans">${names.map(n => button(`data-unban="${esc(n)}" aria-label="Bỏ cấm ${esc(n)}"`, art.face(n))).join('')}${'<i class="slot"></i>'.repeat(max - names.length)}</div>`;

const POWER = ['Đầu', 'Giữa', 'Cuối'];
const powerBars = (us, them) => `<div class="power">${POWER.map((t, i) => `<div><span>${t} trận</span><p class="bar us"><i style="width:${us[i] / 3 * 100}%"></i></p><p class="bar them"><i style="width:${them[i] / 3 * 100}%"></i></p></div>`).join('')}</div>`;
const split = c => c.ad === null ? '' : `<p class="dmg"><i style="width:${Math.round(c.ad * 100)}%"></i><span>Vật lý ${Math.round(c.ad * 100)}%</span><span>Phép ${100 - Math.round(c.ad * 100)}%</span></p>`;

/** Chỗ thiếu của địch là chỗ mình khai thác: bỏ lời khuyên dành cho họ, đổi vai trong câu. */
const foeGap = s => s.replace(/: .*/, '.').replace(/địch/g, 'đội ta');

export function teams(us, them, open = false) {
  if (us.known < 3 && them.known < 3) return '';
  const col = (c, cls, who) => `<div class="team ${cls}"><p class="tag">${who}</p>${c.known < 3 ? '<h3>Chưa đủ dữ liệu</h3><p>Cần ít nhất ba tướng để phân tích lối chơi.</p>'
    : `<h3>${esc(cls === 'us' ? c.style.plan : c.style.name)}</h3><p>${esc(cls === 'us' ? c.style.win : c.style.beat)}</p>${split(c)}${c.gaps.length ? `<ul class="why">${c.gaps.slice(0, 3).map(g => `<li class="${cls === 'us' ? 'bad' : 'good'}">${esc(cls === 'us' ? g.text : foeGap(g.text))}</li>`).join('')}</ul>` : cls === 'us' ? '<ul class="why"><li class="good">Đội hình cân bằng.</li></ul>' : ''}`}</div>`;
  return `<details class="setup" data-key="teams"${open ? ' open' : ''}><summary>Phân tích hai đội</summary><div class="teams">${col(us, 'us', 'Đội ta')}${col(them, 'them', 'Đội địch và cách đối phó')}</div>${us.known > 2 && them.known > 2 ? powerBars(us.power, them.power) : ''}</details>`;
}

/** Bước thiết lập: đúng những mục của app cũ, mỗi mục một hàng. */
export function setupBody(data, {match: m, opt, open, pool}) {
  const mine = Object.keys(pool), sorted = l => l.filter(n => !mine.includes(n)).sort((a, b) => a.localeCompare(b)), here = sorted(Object.keys(data.meta.lanes[m.lane])), rest = sorted(Object.keys(data.champions)).filter(n => !here.includes(n));
  const group = (label, l) => l.length ? `<optgroup label="${label}">${l.map(n => `<option value="${esc(n)}"${n === m.plan ? ' selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>` : '';
  const field = (title, body) => `<div class="field"><h4>${title}</h4>${body}</div>`;
  return `${field('Vị trí của bạn', chips('lane', LANES.map(l => [l, LANE[l]]), m.lane))}
    ${field('Chế độ nhập', chips('turns', [[true, 'Theo lượt'], [false, 'Tự do']], m.turns))}
    ${m.turns ? field('Lượt của đội ta', chips('first', [[true, 'Chọn trước'], [false, 'Chọn sau']], m.first)) + field('Thứ tự chọn của bạn', chips('slot', [0, 1, 2, 3, 4].map(i => [i, i + 1]), m.slot)) : ''}
    ${field('<label for="plan-pick">Tướng dự định</label>', `<select id="plan-pick"><option value="">Chưa quyết định</option>${group('Tướng của bạn', mine)}${group(`Phổ biến ở vị trí ${LANE[m.lane]}`, here)}${group('Tướng khác', rest)}</select>`)}
    <details data-key="more"${open ? ' open' : ''}><summary>Gợi ý nâng cao</summary><h4>Mức ưu tiên tỉ lệ thắng</h4>${chips('meta', [[0.4, 'Thấp'], [1, 'Vừa'], [1.6, 'Cao']], opt.meta)}
    <h4>Phạm vi gợi ý</h4>${chips('only', [[false, 'Mọi tướng'], [true, 'Chỉ tướng của bạn']], opt.only)}</details>
    ${button('data-stage="ban"', 'Tiếp tục: cấm tướng', 'go next')}`;
}

export function sources(data) {
  const old = Math.floor((Date.now() - Date.parse(data.meta.date)) / 864e5), v = data.patches[0]?.v;
  return `<p class="src">Tỉ lệ thắng ngày ${day(data.meta.date)}, ${esc(data.meta.tier)}, ${esc(data.meta.source)}${v ? `. Bản cập nhật gần nhất: ${esc(v)}` : ''}.${old > 30 ? ` <b>Số liệu đã cũ ${old} ngày.</b>` : ''}</p>${old > 30 ? `<p class="row">${button('data-page="data"', 'Cập nhật dữ liệu', 'quiet')}</p>` : ''}`;
}

const changed = c => c ? `<em class="${c.dir > 0 ? 'good' : 'bad'}">${c.dir > 0 ? 'được tăng' : 'bị giảm'} ở bản ${esc(c.v)}</em>` : '';
export function hero(art, name, role, extra) {
  return `<header class="hero"><span class="pic wide">${art.poster(name)}</span><span class="pic">${art.poster(name)}</span><div><h1>${esc(name)}</h1><p>${esc(role)}</p>${extra}</div></header>`;
}

/** Trang dài thì chia thành từng bước, mỗi bước gọn một màn. Tên bước không trùng tên trang để khỏi nhầm hai thanh. */
export const STEPS = {build: [['items', 'Thứ tự mua'], ['runes', 'Ngọc, chiêu'], ['swaps', 'Tình huống']], plan: [['phases', 'Giai đoạn'], ['foes', 'Đối thủ'], ['teams', 'Hai đội'], ['map', 'Bản đồ'], ['cases', 'Thế trận']]};
export const stageBar = (steps, now) => steps.map(([k, text, count]) => `<button type="button" data-stage="${k}"${k === now ? ' aria-current="step"' : ''}>${text}${count ? ` <small>${count}</small>` : ''}</button>`).join('');

/** Phép và ngọc cần đặt trước khi vào trận. Thứ nào đổi so với mặc định thì ghi vì ai. */
export function kit(art, data, b) {
  const one = (n, text, key) => `<li${key ? ' class="key"' : ''}>${art.icon(n)}<span>${esc(text)}</span></li>`;
  return `<ul class="kit">${b.spells.map(s => one(s, data.spells[s])).join('')}${b.runes.map((r, i) => one(r, data.runes[r].vn, !i)).join('')}</ul>`;
}
/** Bản rút gọn chỉ có hình, chạm vào để xem tên. */
const kitStrip = (art, data, b) => `<button type="button" class="strip" data-page="build" data-step="runes" aria-label="${esc(`Phép và ngọc: ${[...b.spells.map(s => data.spells[s]), ...b.runes.map(r => data.runes[r].vn)].join(', ')}`)}">${[...b.spells, ...b.runes].map(n => art.icon(n)).join('')}</button>`;
/** Chọn tướng không đi vị trí đã thiết lập thì phần lớn là quên đổi vị trí, nên nhắc và cho đổi bằng một chạm. */
export function wrongLane(data, name, lane) {
  if (data.builds[name]?.[lane]) return '';
  const to = lanesOf(data, name)[0];
  return `<p class="pairs avoid"><span><b>${esc(name)} hiếm khi đi vị trí ${LANE[lane]}.</b> Kiểm tra lại vị trí của bạn.</span>${button(`data-set="lane" data-v="${to}"`, `Đổi sang ${LANE[to]}`, 'quiet')}</p>`;
}
export const kitNotes = (data, b) => Object.entries(b.notes).map(([n, why]) => `<p class="note-kit">Dùng <b>${esc(data.spells[n] ?? data.runes[n].vn)}</b> vì ${esc(why)}.</p>`).join('');

/** Đang xem tướng khác thì ghi rõ là của ai và luôn có đường về tướng của mình. */
const aside = (note, back) => note ? `<div class="aside"><p class="note">${esc(note)}</p>${back ? button('data-do="mine"', esc(back), 'quiet') : ''}</div>` : '';

export function buildPage(art, data, {name, lane, note, back, build: b, mode, change, editing, step}) {
  const it = n => data.items[n]?.vn ?? n, cell = (n, note_, k) => `<li>${art.icon(n)}<b>${k}</b><span>${esc(it(n))}</span>${note_ ? `<small>${esc(note_)}</small>` : ''}${changed(change(n))}</li>`;
  const list = (sel, i, ok) => `<select data-slot="${i}" aria-label="${i === 5 ? 'Giày' : `Món ${i + 1}`}">${Object.entries(data.items).filter(([, x]) => !x.start && ok(x)).sort((a, z) => a[1].vn.localeCompare(z[1].vn, 'vi')).map(([n, x]) => `<option value="${esc(n)}"${n === sel ? ' selected' : ''}>${esc(x.vn)}</option>`).join('')}</select>`;
  const plain = b.items.filter(i => !data.items[i.name].boots).map(i => i.name), shoes = b.items.find(i => data.items[i.name].boots).name;
  const part = {
    items: () => `<div class="chips strong" role="group" aria-label="Phương án trang bị">${[['match', 'Theo trận'], ['ahead', 'Lợi thế'], ['behind', 'Bất lợi'], ['base', 'Mặc định'], ...b.hasAlt ? [['alt', 'Phương án khác']] : []].map(([k, t]) => button(`data-mode="${k}" aria-pressed="${k === mode}"`, t)).join('')}</div>
  ${b.why ? `<p class="lead">${esc(b.why)}</p>` : ''}${b.own ? '<p class="lead">Bộ trang bị do bạn tùy chỉnh.</p>' : ''}
  <p class="start">${art.icon(b.start)}<span>Khởi đầu: <b>${esc(it(b.start))}</b></span></p>
  <ol class="items">${b.items.map((i, k) => cell(i.name, i.note, k + 1)).join('')}</ol>`,
    runes: () => `<div class="pair"><div><h2>Phép và ngọc</h2>${kit(art, data, b)}${kitNotes(data, b)}</div>
  <div><h2>Nâng chiêu</h2><ol class="levels">${b.levels.map((l, i) => `<li class="${l}"><small>Cấp ${i + 1}</small>${l}</li>`).join('')}</ol><p>Sau đó ưu tiên ${b.skill[0]}, tiếp theo ${b.skill[1]}. Luôn nâng R khi có thể.</p></div></div>`,
    swaps: () => `${b.swaps.length ? `<ul class="swaps">${b.swaps.map(s => `<li>${art.icon(s.out)}<span class="to" aria-label="đổi thành">→</span>${art.icon(s.item)}<p><b>${esc(s.when)}</b> Mua ${esc(it(s.item))} thay ${esc(it(s.out))}.</p></li>`).join('')}</ul>` : '<p>Chưa cần thay đổi trang bị với đội hình địch hiện tại.</p>'}
  <details class="setup" data-key="edit"${editing ? ' open' : ''}><summary>Tùy chỉnh trang bị</summary><p>Thay đổi được lưu trên thiết bị này.</p><div class="edit">${plain.map((n, i) => list(n, i, x => !x.boots)).join('')}${list(shoes, 5, x => x.boots)}</div><p class="row">${button('data-do="save-build"', 'Lưu', 'go')}${b.own ? button('data-do="reset-build"', 'Khôi phục mặc định', 'quiet') : ''}</p></details>`,
  };
  return `${hero(art, name, `${data.champions[name].role}, ${LANE[lane].toLowerCase()}`, `${aside(note, back)}${lanesOf(data, name).length > 1 ? `<div class="chips">${lanesOf(data, name).map(l => button(`data-look="${esc(name)}" data-lane="${l}" aria-pressed="${l === lane}"`, LANE[l])).join('')}</div>` : ''}`)}
  ${part[step]()}`;
}

const EDGE = {1: ['good', 'Lợi thế'], 0: ['', 'Cân bằng'], [-1]: ['bad', 'Bất lợi']};
export const edge = e => `<em class="${EDGE[e][0]}">${EDGE[e][1]}</em>`;

const PACE = {1: ['good', 'Chủ động'], 0: ['', 'Cân sức'], [-1]: ['bad', 'Nhường']};
/** Bốn mốc sức mạnh ở đường của mình, đọc từ trái sang phải theo thời gian. Mốc nào cũng cân sức thì tiêu đề đã nói đủ. */
export const beatBar = marks => marks?.some(Boolean) ? `<div class="beat" role="img" aria-label="${marks.map((m, i) => `${STAGES[i]}: ${PACE[m][1]}`).join(', ')}">${marks.map((m, i) => `<span class="${PACE[m][0]}"><small>${STAGES[i]}</small>${PACE[m][1]}</span>`).join('')}</div>` : '';

/** Những thứ phải đặt trước khi vào trận: phép, ngọc, trang bị khởi đầu, chiêu nâng trước. */
export const readyBox = (art, data, b) => `<div class="ready">${kitStrip(art, data, b)}${kitNotes(data, b)}<p>Khởi đầu <b>${esc(data.items[b.start]?.vn ?? b.start)}</b>. Nâng ${b.levels.slice(0, 3).join(', ')}, ưu tiên ${b.skill[0]}.</p></div>`;

/** Những điều cần nhớ khi vào trận, gom vào một màn. */
export function briefPage(art, data, {name, lane, note, brief, build: b}) {
  return `${hero(art, name, `${data.champions[name].role}, ${LANE[lane].toLowerCase()}`, aside(note))}
  ${readyBox(art, data, b)}
  <div class="brief">${brief.map(x => `<section><h2>${x.title}${x.who.length ? `<span class="faces">${x.who.map(art.face).join('')}</span><span class="names">${x.who.map(esc).join(', ')}</span>` : ''}${x.edge === null || x.edge === undefined ? '' : edge(x.edge)}</h2>${beatBar(x.marks)}${x.lines.map(l => `<p>${esc(l)}</p>`).join('')}</section>`).join('')}</div>${button('data-do="copy"', 'Sao chép kế hoạch', 'quiet copy')}`;
}

/** Bản đồ: các mốc thời gian, rồi tầm nhìn và cách giành mục tiêu. */
const mapBody = m => `<div class="cols">${m.times.length ? `<ol class="clock">${m.times.map(t => `<li><time>${t.at}</time><div><h3>${esc(t.what)}</h3>${t.lines.map(l => `<p>${esc(l)}</p>`).join('')}</div></li>`).join('')}</ol>` : ''}<dl class="when">${[['Rừng địch', m.target ? [m.target] : []], ['Cắm mắt', m.wards], ['Địch đang lấy Rồng hoặc Baron', [m.steal]]].filter(r => r[1].length).map(([t, l]) => `<div><dt>${t}</dt>${l.map(x => `<dd>${esc(x)}</dd>`).join('')}</div>`).join('')}</dl></div>`;

export function planPage(art, data, {name, lane, note, plan: p, red, step}) {
  const role = [['Sát thương chính', p.roles.carry], ['Mở giao tranh', p.roles.engage], ['Bảo vệ', p.roles.peel]].filter(r => r[1]);
  const when = rows => `<dl class="when">${rows.map(([t, v, more = '']) => `<div><dt>${t}</dt><dd>${esc(v)}${more}</dd></div>`).join('')}</dl>`;
  const buys = side => `<button type="button" class="buys" data-page="build" data-step="items" data-mode="${side}"><small>Mua tiếp</small>${p.buys[side].map(n => `<span class="buy">${art.icon(n)}<span>${esc(data.items[n].vn)}</span></span>`).join('')}</button>`;
  const blank = '<h2>Chưa có thông tin đội địch</h2><p>Nhập tướng địch tại trang Chọn tướng để xem mối đe dọa và tương quan từng đường.</p>';
  const part = {
    phases: () => `${p.path ? `<div class="chips"><span>Bùa Đỏ của đội ta ở phía</span>${[['baron', 'Baron'], ['dragon', 'Rồng']].map(([v, t]) => button(`data-red="${v}" aria-pressed="${red === v}"`, t)).join('')}</div>` : ''}
  <ol class="phases">${p.phases.map(x => `<li><h3>${x.title}</h3>${x.id === 'early' ? beatBar(p.beat?.marks) : ''}${x.lines.map(l => `<p>${esc(l)}</p>`).join('')}</li>`).join('')}</ol>`,
    map: () => mapBody(p.map),
    cases: () => when([['Bất lợi', p.states.behind, buys('behind')], ['Cân bằng', p.states.even], ['Lợi thế', p.states.ahead, buys('ahead')]]),
    foes: () => p.threats.length ? `<ul class="threats">${p.threats.map((t, i) => `<li${t.high || !i ? ' class="high"' : ''}>${art.face(t.name)}<div>${t.tip ? `<p class="tip">${esc(t.tip)}</p>` : ''}<p>${esc(t.text)}</p>${t.warn ? `<p class="warn">${esc(t.warn)}</p>` : ''}</div></li>`).join('')}</ul>` : blank,
    teams: () => `<p class="lead">${esc(p.job)}</p>${role.length > 1 ? `<ul class="roles">${role.map(([t, n]) => `<li${n === name ? ' class="me"' : ''}>${art.face(n)}<span><small>${t}</small>${esc(n)}</span></li>`).join('')}</ul>` : ''}
  ${p.power ? `<h2>Sức mạnh theo thời điểm</h2>${powerBars(p.power.us, p.power.them)}` : ''}
  ${p.lanes.length ? `<h2>Tương quan từng đường</h2><ul class="edges">${p.lanes.map(l => `<li><b>${LANE[l.lane]}</b><span class="faces">${l.us.map(art.face).join('')}</span>${edge(l.edge)}<span class="faces">${l.them.map(art.face).join('')}</span>${l.why ? `<p>${esc(l.why)}</p>` : ''}</li>`).join('')}</ul>` : blank}`,
  };
  return `${hero(art, name, `${data.champions[name].role}, ${LANE[lane].toLowerCase()}`, aside(note))}${part[step]()}`;
}

const DIR = [[1, 'Được tăng'], [0, 'Không đổi'], [-1, 'Bị giảm']];
const PAGES = {notes: 'https://wildrift.leagueoflegends.com/vi-vn/news/game-updates/', rates: 'https://mlol.qt.qq.com/go/lgame_battle_info/hero_rank_list_v2'};

function preview(art, data, paste) {
  if (!paste) return '';
  if (paste.kind === 'empty') return `<div class="found-note"><h3>Bản ${esc(paste.v)} không thay đổi tướng hay trang bị</h3><p>Không cần cập nhật. Nếu bài viết có phần tướng hoặc trang bị, hãy sao chép lại toàn bộ trang rồi dán lại.</p></div>`;
  if (paste.kind === 'none') return '<div class="found-note bad"><h3>Không đọc được nội dung này</h3><p>Hãy sao chép toàn bộ trang patch notes, từ tiêu đề tới hết phần trang bị.</p></div>';
  const unknown = l => l.length ? `<p class="bad">Chưa có trong dữ liệu: ${l.map(esc).join(', ')}. Thêm tại mục “Tướng mới và thay đổi trang bị” bên dưới.</p>` : '';
  if (paste.kind === 'rates') return `<div class="found-note"><h3>Bảng tỉ lệ thắng ngày ${day(paste.meta.date)}</h3><p>${LANES.map(l => `${LANE[l]} ${Object.keys(paste.meta.lanes[l]).length} tướng`).join(', ')}.</p>${unknown(paste.unknown)}<p class="row">${button('data-do="apply"', 'Áp dụng', 'go')}${button('data-do="cancel"', 'Hủy', 'quiet')}</p></div>`;
  const rows = (kind, pic, label) => paste.patch[kind].length ? `<h4>${label}</h4><ul class="changes">${paste.patch[kind].map((c, i) => `<li>${pic(c.name)}<span>${esc(kind === 'items' ? data.items[c.name].vn : c.name)}${c.lanes ? '<small>chỉ khi đi rừng</small>' : ''}</span><select data-dir="${kind}|${i}" class="${c.dir > 0 ? 'good' : c.dir < 0 ? 'bad' : ''}" aria-label="${esc(c.name)} thay đổi">${DIR.map(([d, t]) => `<option value="${d}"${Math.sign(c.dir) === d ? ' selected' : ''}>${t}</option>`).join('')}</select></li>`).join('')}</ul>` : '';
  return `<div class="found-note"><h3>Bản ${esc(paste.patch.v)}${paste.patch.date ? `, ngày ${day(paste.patch.date)}` : ''}</h3><p>Kiểm tra kết quả nhận diện và chỉnh lại nếu chưa đúng.</p>${paste.old ? '<p class="bad">Bản này cũ hơn bảng tỉ lệ thắng hiện tại nên chỉ được ghi nhận, không ảnh hưởng tới gợi ý.</p>' : ''}${rows('champions', art.face, 'Tướng')}${rows('items', art.icon, 'Trang bị')}${unknown(paste.patch.unknown)}<p class="row">${button('data-do="apply"', 'Áp dụng', 'go')}${button('data-do="cancel"', 'Hủy', 'quiet')}</p></div>`;
}

export function dataPage(art, data, {updates: u, pool, paste, opt, keys, fresh, backup = true}) {
  const names = Object.keys(data.champions).sort((a, b) => a.localeCompare(b)), pick = (id, label, list, none) => `<label>${label}<select id="${id}">${none ? `<option value="">${none}</option>` : ''}${list.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
  const goods = Object.entries(data.items).filter(([, x]) => !x.start).map(([n, x]) => [n, x.vn]).sort((a, b) => a[1].localeCompare(b[1], 'vi')), latest = data.patches[0];
  const own = [...Object.entries(u.champions).map(([n, c]) => [`champions|${n}`, `${n}: tính theo ${c.like}, vị trí ${join(c.lanes.map(l => LANE[l]))}`]), ...Object.entries(u.items).map(([n, c]) => [`items|${n}`, `${n}: tính theo ${data.items[c.like]?.vn ?? c.like}`]), ...u.gone.map(n => [`gone|${n}`, `${n}: đã bị loại khỏi trò chơi`]), ...Object.keys(u.builds).map(k => [`builds|${k}`, `${k.split('|')[0]}, ${LANE[k.split('|')[1]]}: trang bị tùy chỉnh`]), ...u.patches.map(p => [`patches|${p.v}`, `Bản ${p.v}: ${p.champions.length} tướng, ${p.items.length} trang bị`]), ...u.meta ? [['meta|', `Tỉ lệ thắng ngày ${day(u.meta.date)}, ${u.meta.source}`]] : []];
  return `<header class="plainhead"><div class="top"><h1>Cập nhật dữ liệu</h1>${button('data-do="close"', 'Đóng', 'quiet')}</div><p>${latest ? `Phiên bản mới nhất đã ghi nhận: <b>${esc(latest.v)}</b>${latest.date ? ` (${day(latest.date)})` : ''}` : 'Chưa ghi nhận bản cập nhật nào'}. Tỉ lệ thắng tính tới ngày <b>${day(data.meta.date)}</b>.</p>${fresh.length ? `<p>Bản ${join(fresh.map(p => esc(p.v)))} chưa phản ánh đầy đủ trong tỉ lệ thắng, vì vậy gợi ý được điều chỉnh theo các tướng được tăng hoặc bị giảm sức mạnh.</p>` : ''}</header>
  <section class="paste"><h2>Cập nhật theo patch notes</h2><ol class="steps"><li>Mở <a href="${PAGES.notes}" target="_blank" rel="noopener noreferrer">trang cập nhật của Riot</a> và chọn bài patch notes mới nhất, tiếng Anh hoặc tiếng Việt.</li><li>Chọn toàn bộ nội dung và sao chép.</li><li>Dán vào ô bên dưới.</li></ol>
  <textarea id="paste" rows="4" placeholder="Dán patch notes hoặc bảng tỉ lệ thắng" aria-label="Dán patch notes hoặc bảng tỉ lệ thắng"></textarea><div id="preview">${preview(art, data, paste)}</div>
  <p class="src">Để thay tỉ lệ thắng, mở <a href="${PAGES.rates}" target="_blank" rel="noopener noreferrer">số liệu của Tencent</a>, sao chép toàn bộ rồi dán vào ô trên. Có thể dùng bảng tự nhập, mỗi dòng gồm: đường, tướng, thắng, chọn, cấm.</p></section>
  <section><h2>Tướng của bạn</h2><p>Chạm vào tướng để chuyển lần lượt: Sở trường, Chơi được, xóa khỏi danh sách. Tướng sở trường được ưu tiên trong gợi ý chọn và gợi ý cấm.</p>
  <div class="pool">${Object.entries(pool).map(([n, l]) => button(`data-pool="${esc(n)}"`, `${art.face(n)}<span>${esc(n)}<small>${l === 2 ? 'Sở trường' : 'Chơi được'}</small></span>`, l === 2 ? 'top' : '')).join('')}</div>
  <div class="inline">${pick('pool-add', 'Thêm tướng', names.filter(n => !pool[n]).map(n => [n, n]), 'Chọn tên')}</div>${chips('only', [[false, 'Gợi ý mọi tướng'], [true, 'Chỉ gợi ý tướng của bạn']], opt.only)}</section>
  <details class="setup" data-key="new"${keys.has('new') ? ' open' : ''}><summary>Tướng mới và thay đổi trang bị</summary>
  <form id="new-champion"><h4>Tướng mới</h4><p>Chọn tướng có lối chơi tương tự nhất. Gợi ý tạm tính theo tướng đó tới khi có dữ liệu riêng.</p><div class="inline"><label>Tên<input id="nc-name" maxlength="30" autocomplete="off"></label>${pick('nc-like', 'Tương tự', names.map(n => [n, n]))}${pick('nc-lane', 'Vị trí', LANES.map(l => [l, LANE[l]]))}${button('data-do="new-champion"', 'Thêm tướng', 'go')}</div></form>
  <form id="new-item"><h4>Trang bị mới</h4><div class="inline"><label>Tên<input id="ni-name" maxlength="30" autocomplete="off"></label>${pick('ni-like', 'Tương tự', goods)}${button('data-do="new-item"', 'Thêm trang bị', 'go')}</div><p>Sau khi thêm, vào trang Trang bị để đưa vào bộ trang bị của tướng.</p></form>
  <form id="old-item"><h4>Trang bị không còn trong trò chơi</h4><div class="inline">${pick('og-name', 'Trang bị', goods)}${button('data-do="gone"', 'Loại bỏ', 'go')}</div><p>Các bộ có trang bị này sẽ tự động chuyển sang lựa chọn phù hợp nhất còn lại.</p></form></details>
  ${own.length ? `<section><h2>Thay đổi đã lưu</h2><ul class="mine">${own.map(([k, t]) => `<li><span>${esc(t)}</span>${button(`data-undo="${esc(k)}"`, 'Xóa', 'quiet')}</li>`).join('')}</ul></section>` : ''}
  ${backup ? `<section><h2>Sao lưu</h2><p>Trình duyệt có thể xóa dữ liệu của tệp mở trực tiếp trên thiết bị. Lưu ra tệp để khôi phục hoặc chuyển sang thiết bị khác.</p><p class="row">${button('data-do="export"', 'Lưu ra tệp', 'go')}<label class="btn quiet">Mở tệp đã lưu<input type="file" id="import" accept=".json,application/json" hidden></label></p></section>` : ''}
  <p class="src">Số liệu gốc: ${esc(data.meta.source)}, ${esc(data.meta.tier)}. Thay đổi sức mạnh được đọc từ patch notes chính thức. Lời khuyên do Rift Suite tổng hợp, không phải của Riot. Ảnh tướng và trang bị thuộc Riot Games. Rift Suite là dự án của người hâm mộ, không được Riot Games xác nhận hay tài trợ.</p>`;
}

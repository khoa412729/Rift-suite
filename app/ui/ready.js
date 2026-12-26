// Bước sẵn sàng: nhiệm vụ, hai đội hình, trang bị, kế hoạch theo bốn thẻ, điều kiện thắng thua, lời nhắc cuối và các tình huống trong trận.
import {html, Module, Icon, Face, Poster, Glyph, Btn, Tag, Src, Fold, Empty, Lane, Tabs, Segmented, useApp, useEffect, useMemo, useState, copy, cx, scrollBelowTop, pct, vnOf, LANE_NAME} from './kit.js';
import {runMatch, enemyCard, sandbox, lookAt, field, LENS, lensOn, MARKS} from '../src/match.js';
import {KEY} from '../src/speak.js';
import {ORDER} from '../src/state.js';
import {Formation} from './formation.js';

function Verdict({m}) {
  return html`<section class="verdict" id="strategic-verdict" aria-label="Nhiệm vụ của bạn"><${Poster} name=${m.me} /><div class="verdict-head"><span class="eyebrow">Nhiệm vụ của bạn</span><h2>${m.verdict.title}</h2><div class="verdict-meta"><strong>${m.me}</strong><${Lane} lane=${m.draft.lane} /><span>${m.slot}</span></div></div>
    <div class="verdict-text"><p class="verdict-line">${m.verdict.fight}</p>${m.verdict.why && html`<p class="why-task">${m.verdict.why}</p>`}</div></section>`;
}
/** Những điều cần sửa trước khi tin vào kế hoạch: đội hình chưa đủ, hoặc quên đổi vị trí. */
function Notices({m}) {
  const {s, act} = useApp(), n = ORDER.filter(id => s.draft[id].champion).length;
  return html`${m.wrong && html`<div class="notice"><p>${m.wrong.name} thường không đi ${LANE_NAME[m.draft.lane]}. Nếu bạn quên đổi vị trí, hãy đổi ở đây.</p><${Btn} onClick=${() => act({type: 'SETUP', change: {playerRole: m.wrong.to}})}>Đổi sang ${LANE_NAME[m.wrong.to]}<//></div>`}
    ${!m.full && html`<div class="notice" id="partial"><p>Mới ghi ${n}/10 tướng. Kế hoạch sẽ sát hơn khi đủ đội hình.</p><${Btn} onClick=${() => act({type: 'GOTO', stage: 'pick'})}>Ghi tiếp<//></div>`}`;
}
function Overview({m}) {
  const {show} = useApp(), col = (list, side, c) => html`<div class=${cx('team', side)}><h3>${side === 'ally' ? 'Đội ta' : 'Đội địch'}<em>${c.style ?? 'Chưa rõ lối đánh'}</em></h3><ul>${list.map(x => html`<li key=${x.name} class=${cx(x.mine && 'own')}><button type="button" data-look=${x.name} aria-label=${`Xem ${x.name}`} aria-haspopup="dialog" onClick=${() => show({kind: 'look', name: x.name})}><${Face} name=${x.name} size=${40} tone=${x.mine ? 'own' : side} /><span><strong>${x.name}</strong><${Lane} lane=${x.role} guess=${!x.sure} /></span></button></li>`)}</ul></div>`;
  return html`<${Module} title="Hai đội hình" icon="users" id="team-overview"><div class="teams">${col(m.us, 'ally', m.comps.us)}${col(m.them, 'enemy', m.comps.them)}</div>${[...m.us, ...m.them].some(x => !x.sure) && html`<p class="note">Dấu ? là vị trí tạm xếp.</p>`}<//>`;
}

/** Sáu trang bị theo thứ tự mua. Chạm vào một món để xem vì sao mua trong trận này. */
export function Items({b, marks = []}) {
  const {data} = useApp(), vn = vnOf(data), [at, setAt] = useState(null), x = b.items.find(i => i.name === at), swap = x && b.swaps.find(w => w.out === x.name);
  return html`<ol class="items">${b.items.map((i, k) => html`<li key=${i.name}><button type="button" class=${cx('item', at === i.name && 'on', marks.includes(i.name) && 'new')} aria-expanded=${at === i.name} data-item=${i.name} onClick=${() => setAt(at === i.name ? null : i.name)}><span class="item-n">${k + 1}</span><${Glyph} name=${i.name} size=${48} /><small>${vn(i.name)}</small>${i.tag && html`<em>${i.tag}</em>`}</button></li>`)}</ol>
    ${x && html`<div class="item-info" aria-live="polite"><strong>${vn(x.name)}</strong>${x.note && html`<p class="gold">Trong trận này: ${x.note}.</p>`}${swap && html`<p>${swap.when} Khi đó đổi sang ${vn(swap.item)}.</p>`}</div>`}`;
}
export function Kit({b}) {
  const {data} = useApp(), vn = vnOf(data);
  return html`<div class="kit-grid">
      <div><h3 class="label">Ngọc bổ trợ</h3><div class="runes">${b.runes.map((r, i) => html`<span key=${r} class=${cx('rune', !i && 'main')}><${Glyph} name=${r} size=${i ? 38 : 52} round /><small>${vn(r)}</small></span>`)}</div></div>
      <div><h3 class="label">Phép bổ trợ</h3><div class="runes">${b.spells.map(x => html`<span key=${x} class="rune"><${Glyph} name=${x} size=${42} /><small>${vn(x)}</small></span>`)}</div></div>
      <div><h3 class="label">Thứ tự nâng chiêu</h3><p class="skill">${b.skill.map((k, i) => html`<span key=${k}>${i > 0 && html`<${Icon} name="chevron-right" size=${16} />`}<b>${KEY[k]}</b></span>`)}</p><p class="note">Năm cấp đầu: ${b.levels.map(k => KEY[k].toLowerCase()).join(', ')}.</p></div>
    </div>`;
}
/** Bộ trang bị tự chỉnh, dùng cho mọi trận sau của tướng này ở vị trí này. */
function OwnBuild({m, b}) {
  const {data, updates, setUpdates, say} = useApp(), key = `${m.me}|${m.draft.lane}`, base = data.builds[m.me][m.draft.lane], [items, setItems] = useState(() => b.items.filter(i => i.tag !== 'Giày').map(i => i.name)), [boots, setBoots] = useState(() => b.items.find(i => i.tag === 'Giày')?.name ?? base?.boots), vn = vnOf(data);
  const all = Object.keys(data.items).filter(n => !data.items[n].start).sort((x, y) => vn(x).localeCompare(vn(y), 'vi')), opts = isBoots => all.filter(n => Boolean(data.items[n].boots) === isBoots).map(n => html`<option key=${n} value=${n}>${vn(n)}</option>`);
  const save = () => {
    const groups = items.map(n => data.items[n].group).filter(Boolean);
    if (new Set(items).size < 5) return say('Có hai trang bị trùng nhau.');
    if (new Set(groups).size < groups.length) return say('Có hai trang bị cùng nhóm, không thể mua cùng lúc.');
    setUpdates({...updates, builds: {...updates.builds, [key]: {items, boots}}}); say('Đã lưu trang bị.');
  };
  const reset = () => { const {[key]: _, ...builds} = updates.builds; setUpdates({...updates, builds}); say('Đã khôi phục mặc định.'); };
  return html`<${Fold} label="Tự chỉnh bộ trang bị"><div class="own-build">${items.map((n, i) => html`<label key=${i}><span>Trang bị ${i + 1}</span><select value=${n} onChange=${e => setItems(items.map((x, k) => k === i ? e.target.value : x))}>${opts(false)}</select></label>`)}<label><span>Giày</span><select value=${boots} onChange=${e => setBoots(e.target.value)}>${opts(true)}</select></label></div><div class="row"><${Btn} kind="gold" onClick=${save}>Lưu cho các trận sau<//>${updates.builds[key] && html`<${Btn} onClick=${reset}>Khôi phục mặc định<//>`}</div><//>`;
}
function Loadout({m}) {
  const {data} = useApp(), b = m.loadout, vn = vnOf(data);
  return html`<${Module} title="Trang bị" icon="shield" id="adaptive-loadout" aside=${b.own ? 'Bộ tự chỉnh' : undefined}>
    <p class="start"><${Glyph} name=${b.start} size=${30} />Khởi đầu: <strong>${vn(b.start)}</strong></p>
    <${Items} b=${b} />
    ${b.notes.length > 0 && html`<h3 class="label">Điều chỉnh cho trận này</h3><ul class="bullets" id="build-notes">${b.notes.map(n => html`<li key=${n.thing}>${n.text}</li>`)}</ul>`}
    ${b.why && html`<p class="note">${b.why}</p>`}
    <${Kit} b=${b} />
    ${b.swaps.length > 0 && html`<${Fold} label="Thay đổi khi cần" count=${b.swaps.length}><ul class="swaps">${b.swaps.map(x => html`<li key=${x.item}><${Glyph} name=${x.out} size=${34} /><${Icon} name="arrow-right" size=${15} /><${Glyph} name=${x.item} size=${34} /><span>${x.when}<small>${vn(x.item)} thay ${vn(x.out)}</small></span></li>`)}</ul><//>`}
    ${data.builds[m.me]?.[m.draft.lane] && html`<${OwnBuild} key=${`${m.me}${b.own}`} m=${m} b=${b} />`}
  <//>`;
}

const PHASE_ICON = {early: 'clock', mid: 'route', late: 'flag'};
const Rows = ({list}) => html`<dl class="answers">${list.map((l, i) => html`<div key=${i} class=${l.tag ? undefined : 'more'}>${l.tag && html`<dt>${l.tag}</dt>`}<dd>${l.text}</dd></div>`)}</dl>`;
/** Bốn mốc sức mạnh ở đường: mỗi mốc có màu, dấu và chữ, không chỉ dựa vào màu. */
function Beat({marks, small}) {
  return html`<ol class=${cx('beat', small && 'small')}>${marks.map((x, i) => html`<li key=${i} class=${['down', 'even', 'up'][x + 1]}><i aria-hidden="true" />${small ? html`<span class="sr">${MARKS[i]}: ${['yếu hơn', 'cân sức', 'mạnh hơn'][x + 1]}</span>` : html`<span>${MARKS[i]}</span><b>${['Yếu hơn', 'Cân sức', 'Mạnh hơn'][x + 1]}</b>`}</li>`)}</ol>`;
}
function Course({m, phase, setPhase}) {
  const {s, act} = useApp(), {beat, lane} = m.rivals, {path} = m.plan;
  return html`${beat && html`<div class="beat-box"><h3 class="label">${lane === 'jungle' ? 'Sức mạnh so với tướng đi rừng địch' : 'Sức mạnh ở đường của bạn'}</h3><${Beat} marks=${beat.marks} /></div>`}
    ${path && html`<h3 class="label">Bùa Đỏ của đội ta ở phía</h3><${Segmented} label="Bùa Đỏ của đội ta ở phía" value=${s.overrides.red} onChange=${v => act({type: 'OVERRIDE', change: {red: s.overrides.red === v ? null : v}})} options=${[{id: 'baron', name: 'Baron'}, {id: 'dragon', name: 'Rồng'}]} />`}
    <div class="phase-pick"><${Segmented} label="Giai đoạn của trận" value=${phase} onChange=${setPhase} options=${m.phases.map(p => ({id: p.id, name: p.title}))} /></div>
    <div class="phases">${m.phases.map(p => html`<section key=${p.id} data-phase=${p.id} class=${cx('phase', phase === p.id && 'on')}><h3><${Icon} name=${PHASE_ICON[p.id]} size=${17} />${p.title}</h3><${Rows} list=${p.lines} /></section>`)}</div>`;
}
function EnemyPick({m, value, onChange}) {
  return html`<div class="foes" role="group" aria-label="Chọn tướng địch">${m.them.map(x => html`<button key=${x.name} type="button" class=${cx('foe-btn', value === x.name && 'on')} aria-pressed=${value === x.name} data-foe=${x.name} onClick=${() => onChange(x.name)}><${Face} name=${x.name} size=${46} tone="enemy" /><small>${x.name}</small></button>`)}</div>`;
}
function EnemyCard({m, name}) {
  const {data} = useApp(), c = useMemo(() => enemyCard(data, m, name), [data, m, name]);
  return html`<article class="enemy-card" id="enemy-card" aria-live="polite"><header><${Face} name=${name} size=${58} tone="enemy" /><div><h4>${name}</h4><p>${c.role}</p><div class="tags"><${Tag}>Sát thương: ${c.dmg.toLowerCase()}<//>${c.rush && html`<${Tag} tone="bad" icon="zap">Áp sát nhanh<//>`}</div></div></header>
    <p class="threat">${c.threat}</p><${Rows} list=${c.lines} /><p class="note">${c.traits.join(' ')}</p></article>`;
}
function Matchup({m, foe, setFoe}) {
  const {rivals: r} = m;
  return html`<div class="matchup"><h3 class="label">${r.lane === 'jungle' ? 'Đối đầu trong rừng' : ['dragon', 'support'].includes(r.lane) ? 'Đối đầu ở đường Rồng' : `Đối đầu ở đường ${LANE_NAME[r.lane]}`}</h3>
    ${r.them.length ? html`<div class="versus"><div class="duo ally">${r.us.map(n => html`<span key=${n}><${Face} name=${n} size=${50} tone=${n === m.me ? 'own' : 'ally'} /><small>${n}</small></span>`)}</div><${Icon} name="swords" size=${22} /><div class="duo enemy">${r.them.map(n => html`<span key=${n}><${Face} name=${n} size=${50} tone="enemy" /><small>${n}</small></span>`)}</div></div>
      ${r.beat && html`<${Beat} marks=${r.beat.marks} />${r.beat.text && html`<p class="beat-text">${r.beat.text}</p>`}`}
      <ul class="edges">${r.grid.map(c => html`<li key=${c.name + c.foe} class=${['bad', '', 'ok'][c.edge + 1]}><span>${c.name} gặp ${c.foe}</span><b>${['Bất lợi', 'Cân bằng', 'Có lợi'][c.edge + 1]}</b>${c.why && html`<small>${c.why}</small>`}</li>`)}</ul><ul class="bullets">${r.lines.map((l, i) => html`<li key=${i}>${l}</li>`)}</ul>` : html`<${Empty}>Chưa ghi tướng địch ở vị trí này.<//>`}
    ${foe && html`<h3 class="label">Đối phó từng tướng địch</h3><${EnemyPick} m=${m} value=${foe} onChange=${setFoe} /><${EnemyCard} m=${m} name=${foe} />`}</div>`;
}
const Pairs = ({list, me, tone}) => html`<ul class="pairs">${list.map((p, i) => html`<li key=${i}><span class="faces">${p.who.map(n => html`<${Face} key=${n} name=${n} size=${30} tone=${n === me ? 'own' : tone} />`)}</span><span>${p.text}</span></li>`)}</ul>`;
function Combat({m, foe, setFoe}) {
  const {data} = useApp(), shape = useMemo(() => field(data, m), [data, m]), picked = m.targets.find(t => t.name === foe);
  if (!m.them.length) return html`<${Empty}>Cần ít nhất một tướng địch để vẽ sơ đồ giao tranh.<//>`;
  return html`<div class="combat"><div><${Formation} shape=${shape} focus=${foe} onPick=${setFoe} />${picked && html`<p class="focus-line"><strong>${foe}: ${picked.act.toLowerCase()}.</strong> ${picked.why}</p>`}</div><div>
    <h3 class="label">Thứ tự mục tiêu</h3><ol class="targets">${m.targets.map((t, i) => html`<li key=${t.name}><b>${i + 1}</b><${Face} name=${t.name} size=${34} tone="enemy" /><span><strong>${t.name}</strong>${t.act}<small>${t.why}</small></span></li>`)}</ol>
    ${m.fight.saves.length > 0 && html`<h3 class="label">Dành chiêu cho ai</h3><ul class="pairs">${m.fight.saves.map(t => html`<li key=${t.name}><span class="faces"><${Face} name=${t.name} size=${30} tone="enemy" /></span><span>${t.text}</span></li>`)}</ul>`}
    ${m.fight.roles.length > 0 && html`<h3 class="label">Phân công trong đội</h3><ul class="pairs">${m.fight.roles.map(r => html`<li key=${r.title}><span class="faces"><${Face} name=${r.name} size=${30} tone=${r.name === m.me ? 'own' : 'ally'} /></span><span>${r.title}: <strong>${r.name === m.me ? 'bạn' : r.name}</strong></span></li>`)}</ul>`}
    ${m.team.pairs.length > 0 && html`<h3 class="label">Phối hợp của đội ta</h3><${Pairs} list=${m.team.pairs.slice(0, 4)} me=${m.me} tone="ally" />`}
  </div></div>`;
}
function Damage({d}) {
  if (!d) return null;
  return html`<div class="damage"><div class="damage-bar" role="img" aria-label=${`Vật lý khoảng ${d.ad}%, phép khoảng ${d.ap}%`}><i class="ad" style=${{flexGrow: Math.max(d.ad, 1)}} /><i class="ap" style=${{flexGrow: Math.max(d.ap, 1)}} /></div><p><span class="k ad">Vật lý khoảng ${d.ad}%</span><span class="k ap">Phép khoảng ${d.ap}%</span></p></div>`;
}
function Draft({m}) {
  const {us, them} = m.comps, card = (c, side) => html`<div class=${cx('comp', side)}><h3>${side === 'ally' ? 'Đội ta' : 'Đội địch'}</h3><strong>${c.style ?? 'Chưa rõ lối đánh'}</strong><${Damage} d=${c.damage} />${c.gap && html`<p class="note">${c.gap}</p>`}</div>`, p = m.power;
  return html`<div class="draft-tab"><div class="comps">${card(us, 'ally')}${card(them, 'enemy')}</div>
    ${p && html`<h3 class="label">Sức mạnh theo thời điểm</h3><ul class="power">${['Đầu trận', 'Giữa trận', 'Cuối trận'].map((name, i) => { const d = p.us[i] - p.them[i], side = d > 0.15 ? 'ally' : d < -0.15 ? 'enemy' : ''; return html`<li key=${name} class=${side}><span>${name}</span><i aria-hidden="true"><b style=${{width: `${p.us[i] / (p.us[i] + p.them[i]) * 100}%`}} /></i><em>${side === 'ally' ? 'Đội ta mạnh hơn' : side ? 'Đội địch mạnh hơn' : 'Cân sức'}</em></li>`; })}</ul>${p.text && html`<p class="note">${p.text}</p>`}`}
    ${m.lanes.length > 0 && html`<h3 class="label">Tương quan từng đường</h3><ul class="lanes">${m.lanes.map(l => html`<li key=${l.lane}><span class="lanes-top"><${Lane} lane=${l.lane} /><${Beat} marks=${l.marks} small /><b class=${['bad', '', 'ok'][l.edge + 1]}>${['Bất lợi', 'Cân bằng', 'Có lợi'][l.edge + 1]}</b></span><small>${l.us.join(', ')} gặp ${l.them.join(', ')}${l.why ? `. ${l.why}` : ''}</small></li>`)}</ul><p class="note">Bốn vạch: cấp 1–2, cấp 3–4, cấp 5, trang bị đầu.</p>`}
    ${m.team.clashes.length > 0 && html`<h3 class="label">Khắc chế trực tiếp</h3><ul class="clash">${m.team.clashes.slice(0, 6).map((c, i) => html`<li key=${i} class=${c.side}><${Face} name=${c.by} size=${32} tone=${c.side} /><${Icon} name="arrow-right" size=${15} /><${Face} name=${c.vs} size=${32} tone=${c.side === 'ally' ? 'enemy' : 'ally'} /><span><strong>${c.by} khắc chế ${c.vs}</strong>${c.why}</span></li>`)}</ul>`}
    ${m.team.foePairs.length > 0 && html`<h3 class="label">Phối hợp của đội địch</h3><${Pairs} list=${m.team.foePairs.slice(0, 3)} tone="enemy" />`}
    <h3 class="label">${m.me} trong đội hình này: ${m.fit.tier.toLowerCase()}</h3><ul class="why">${m.fit.reasons.map((r, i) => html`<li key=${i} class=${r.score < 0 ? 'neg' : 'pos'}><${Icon} name=${r.score < 0 ? 'triangle-alert' : 'check'} size=${15} /><span>${r.text}</span><${Src} src=${r.src} /></li>`)}</ul></div>`;
}
const TABS = [{id: 'course', name: 'Diễn biến'}, {id: 'matchup', name: 'Đối đầu'}, {id: 'combat', name: 'Giao tranh'}, {id: 'draft', name: 'So sánh'}];
function Command({m}) {
  const [tab, setTab] = useState('course'), [phase, setPhase] = useState('early'), [foe, setFoe] = useState(null), at = m.them.some(x => x.name === foe) ? foe : m.targets[0]?.name ?? null;
  return html`<${Module} title="Kế hoạch trận" icon="crosshair" id="tactical-command"><${Tabs} label="Kế hoạch trận" tabs=${TABS} value=${tab} onChange=${setTab} /><div role="tabpanel" id=${`panel-${tab}`} aria-labelledby=${`tab-${tab}`} class="panel">${tab === 'course' ? html`<${Course} m=${m} phase=${phase} setPhase=${setPhase} />` : tab === 'matchup' ? html`<${Matchup} m=${m} foe=${at} setFoe=${setFoe} />` : tab === 'combat' ? html`<${Combat} m=${m} foe=${at} setFoe=${setFoe} />` : html`<${Draft} m=${m} />`}</div><//>`;
}
function Endings({m}) {
  const list = (l, cls, icon, name) => html`<div class=${cls}><h3><${Icon} name=${icon} size=${16} />${name}</h3><ul>${l.map((x, i) => html`<li key=${i}><strong>${x.title}</strong>${x.text}</li>`)}</ul></div>`;
  return html`<${Module} title="Điều kiện thắng và thua" icon="trophy" id="win-loss"><div class="endings">${list(m.endings.win, 'win', 'trophy', 'Thắng khi')}${list(m.endings.lose, 'lose', 'skull', 'Thua khi')}</div><//>`;
}
function Reminder({m}) {
  const [done, setDone] = useState(null), send = async (what, text) => setDone({what, ok: await copy(text)}), say = (what, name) => done?.what === what ? done.ok ? 'Đã sao chép' : 'Chưa sao chép được' : name;
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(null), 2600); return () => clearTimeout(t); }, [done]);
  return html`<${Module} title="Ghi nhớ trước trận" icon="flag" id="final-reminder"><p class="reminder" id="reminder-text">${m.reminder}</p><div class="row"><${Btn} kind="gold" icon=${done?.what === 'r' && done.ok ? 'check' : 'copy'} id="copy-reminder" onClick=${() => send('r', m.reminder)}>${say('r', 'Sao chép')}<//><${Btn} icon=${done?.what === 'b' && done.ok ? 'check' : 'clipboard-copy'} id="copy-plan" onClick=${() => send('b', m.text)}>${say('b', 'Cả kế hoạch')}<//></div>${done && !done.ok && html`<p class="note" role="status">Trình duyệt chặn sao chép. Hãy nhấn giữ đoạn chữ để chọn và sao chép.</p>`}<//>`;
}
function Sandbox({m}) {
  const {data} = useApp(), [lens, setLens] = useState(LENS), set = c => setLens(l => ({...l, ...c})), x = useMemo(() => lensOn(lens) && sandbox(data, m, lens), [data, m, lens]), vn = vnOf(data);
  const more = [['armor', 'Địch nhiều chống chịu'], ['heal', 'Địch hồi máu nhiều'], ...m.loadout.alt ? [['alt', 'Lối lên trang bị khác']] : []];
  return html`<${Module} title="Tình huống trong trận" icon="flask-conical" id="tactical-sandbox" class="sandbox">
    <h3 class="label">Thế trận của đội ta</h3><${Segmented} label="Thế trận của đội ta" value=${lens.state} onChange=${state => set({state})} options=${[{id: 'ahead', name: 'Có lợi thế'}, {id: 'even', name: 'Cân bằng'}, {id: 'behind', name: 'Bất lợi'}]} />
    ${m.them.length > 0 && html`<h3 class="label">Tướng địch đang vượt trội</h3><${EnemyPick} m=${m} value=${lens.fed} onChange=${n => set({fed: lens.fed === n ? null : n})} />`}
    <h3 class="label">Sát thương của địch</h3><${Segmented} label="Sát thương của địch" value=${lens.pressure} onChange=${pressure => set({pressure})} options=${[{id: 'ad', name: 'Dồn vật lý'}, {id: null, name: 'Bình thường'}, {id: 'ap', name: 'Dồn phép'}]} />
    <h3 class="label">Thay đổi khác</h3><div class="toggles">${more.map(([k, name]) => html`<button key=${k} type="button" aria-pressed=${lens[k]} class=${cx(lens[k] && 'on')} data-lens=${k} onClick=${() => set({[k]: !lens[k]})}><span class=${cx('check', lens[k] && 'on')}>${lens[k] && html`<${Icon} name="check" size=${14} />`}</span>${name}</button>`)}</div>
    ${x && html`<div class="hypo-out" id="sandbox-result"><div class="hypo-head"><${Tag} tone="hypo" icon="flask-conical">Nên làm<//><button type="button" class="linkish" onClick=${() => setLens(LENS)}>Bỏ chọn tất cả</button></div>
      <${Rows} list=${x.lines} />${x.buys && html`<p class="note">Ưu tiên mua tiếp: ${x.buys.join(', ')}.</p>`}
      <h3 class="label">Trang bị khi đó</h3><${Items} b=${x.loadout} marks=${x.diff.into} /><p class="note">${x.diff.into.length ? `Thêm ${x.diff.into.map(vn).join(', ')}. Bỏ ${x.diff.out.map(vn).join(', ')}.` : x.diff.sooner.length ? `Giữ nguyên sáu trang bị, mua ${vn(x.diff.sooner[0])} sớm hơn.` : 'Không cần đổi trang bị.'}</p></div>`}
  <//>`;
}
/** Bảng xem nhanh một tướng trong trận: việc của tướng đó, trang bị, ngọc và bộ chiêu. */
export function Look({name}) {
  const {data, s} = useApp(), x = useMemo(() => lookAt(data, s, name), [data, s, name]), foe = x.side === 'enemy';
  return html`<div class="look"><header><${Face} name=${name} size=${64} tone=${foe ? 'enemy' : 'ally'} /><div><${Lane} lane=${x.lane} /><p>${x.role}</p>${x.rates && html`<p class="note">Thắng ${pct(x.rates.win)}, được chọn ${pct(x.rates.pick)}</p>`}</div></header>
    ${x.task && html`<p><strong>${x.task.title}.</strong> ${x.task.why ?? ''}</p>`}${foe ? html`<p>${x.threat}</p>` : html`<ul class="bullets">${x.how.map((l, i) => html`<li key=${i}>${l}</li>`)}</ul>`}<p class="note">${x.traits.join(' ')}</p>
    <h3 class="label">${foe ? 'Trang bị địch có thể mua' : 'Trang bị'}</h3><${Items} b=${x.loadout} /><${Kit} b=${x.loadout} /></div>`;
}
const JUMP = [['strategic-verdict', 'Nhiệm vụ'], ['adaptive-loadout', 'Trang bị'], ['tactical-command', 'Kế hoạch'], ['win-loss', 'Thắng thua'], ['tactical-sandbox', 'Tình huống']];
/** Màn này dài hơn một trang điện thoại, nên thanh dưới đưa thẳng tới từng khối. */
function Jump() {
  const [at, setAt] = useState(JUMP[0][0]);
  useEffect(() => {
    let wait = 0;
    const look = () => { wait = 0; const line = innerHeight * 0.4, end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4, seen = JUMP.filter(([id]) => document.getElementById(id)?.getBoundingClientRect().top <= line); setAt((end ? JUMP : seen).at(-1)?.[0] ?? JUMP[0][0]); }, move = () => { wait ||= requestAnimationFrame(look); };
    addEventListener('scroll', move, {passive: true});
    return () => { removeEventListener('scroll', move); cancelAnimationFrame(wait); };
  }, []);
  const go = id => scrollBelowTop(document.getElementById(id));
  return html`<nav class="jump" aria-label="Các phần của kế hoạch">${JUMP.map(([id, name]) => html`<button key=${id} type="button" class=${cx(at === id && 'on')} aria-current=${at === id ? 'true' : undefined} data-jump=${id} onClick=${() => go(id)}>${name}</button>`)}</nav>`;
}
export function Ready() {
  const {data, s, restart, extra} = useApp(), m = useMemo(() => runMatch(data, s), [data, s]), Extra = extra?.Ready;
  if (!m) return null;
  return html`<div class="stage ready"><${Notices} m=${m} /><${Verdict} m=${m} />${Extra && html`<${Extra} m=${m} />`}<div class="ready-grid"><div class="col main-col"><${Loadout} m=${m} /><${Command} m=${m} /><${Sandbox} m=${m} /></div><div class="col side-col"><${Overview} m=${m} /><${Endings} m=${m} /><${Reminder} m=${m} />
    <${Module} title="Sẵn sàng vào trận" icon="circle-dot" id="match-status"><${Btn} kind="gold" icon="rotate-ccw" id="new-match" onClick=${() => restart('new')}>Trận mới<//><//>
  </div></div><${Jump} /></div>`;
}

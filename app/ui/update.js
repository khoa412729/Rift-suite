// Cập nhật dữ liệu ngay trong ứng dụng: dán patch notes hoặc bảng tỉ lệ thắng, thêm tướng và trang bị mới, bỏ trang bị đã bị xóa.
import {html, Face, Glyph, Btn, Fold, Segmented, date, useApp, useEffect, useMemo, useRef, useState, LANE_NAME} from './kit.js';
import {LANES, join} from '../src/base.js';
import {readPaste, freshPatches, applyUpdates, withPatch, hasFacts, usableName} from '../src/patch.js';
import {canRemove} from '../src/shop.js';
import {adviceShift} from '../src/shift.js';
import {roster} from '../src/advise.js';

const PAGE = {notes: 'https://wildrift.leagueoflegends.com/vi-vn/news/game-updates/', rates: 'https://mlol.qt.qq.com/go/lgame_battle_info/hero_rank_list_v2'}, DIR = [[1, 'Được tăng'], [0, 'Không đổi'], [-1, 'Bị giảm']];
const Out = ({to, children}) => html`<a class="linkish" href=${to} target="_blank" rel="noopener noreferrer">${children}</a>`;

const ABOUT = {pool: 'Tướng của bạn', list: 'Gợi ý khác', ban: 'Lượt cấm', duel: 'Đối đầu'};
/** Áp dụng bản này thì lời khuyên nào đổi. Tính sau khi bảng đã hiện, để việc dán không bị khựng. */
function Shift({patch}) {
  const {data, base, updates, s} = useApp(), [rows, setRows] = useState(null);
  useEffect(() => { setRows(null); const id = setTimeout(() => setRows(adviceShift(data, applyUpdates(base, withPatch(updates, patch)), s)), 30); return () => clearTimeout(id); }, [patch, data]);
  return html`<div id="advice-shift" aria-live="polite"><h3 class="label">Lời khuyên thay đổi</h3>${!rows ? html`<p class="note">Đang so sánh trước và sau bản này.</p>`
    : rows.length ? html`<dl class="shift">${rows.map((x, i) => html`<dt key=${`a${i}`}>${!i || x.lane || rows[i - 1].id !== x.id ? x.lane ? LANE_NAME[x.lane] : ABOUT[x.id] : ''}</dt><dd key=${`b${i}`}>${x.text}</dd>`)}</dl>`
    : html`<p>${s.playerRole ? `Không có lời khuyên nào thay đổi ở vị trí ${LANE_NAME[s.playerRole]}.` : 'Nhóm tướng được gợi ý ở cả năm vị trí giữ nguyên.'}</p>`}</div>`;
}

/** Ứng dụng đọc được gì từ đoạn vừa dán; chỉnh lại được trước khi áp dụng. */
function Found({x, onChange, onApply, onCancel}) {
  const {data} = useApp(), buttons = html`<div class="row"><${Btn} kind="gold" id="paste-apply" onClick=${onApply}>Áp dụng<//><${Btn} onClick=${onCancel}>Hủy<//></div>`;
  const unknown = l => l.length > 0 && html`<p class="note bad">Chưa có trong dữ liệu: ${l.join(', ')}. Thêm tướng hoặc trang bị rồi dán lại. Với mã chưa rõ, nhập riêng theo tên tướng.</p>`;
  if (x.kind === 'unverified') return html`<div class="found"><h4>Chưa xác định được bản cập nhật</h4><p>Dán một bài của Riot có tiêu đề Tốc Chiến và số bản.</p></div>`;
  if (x.kind === 'oldPatch') return html`<div class="found"><h4>Bản ${x.patch.v} đã có hoặc cũ hơn dữ liệu gốc</h4><p>Giữ nguyên dữ liệu hiện tại.</p></div>`;
  if (x.kind === 'duplicate') return html`<div class="found"><h4>Bản ${x.patch.v} đã lưu</h4><p>Muốn thay bản này, hãy xóa bản đã lưu rồi dán lại.</p></div>`;
  const review = x.review?.map(s => html`<p class="note bad" key=${s}>${s}</p>`);
  if (x.kind === 'empty') return html`<div class="found"><h4>Chưa đọc được thay đổi ở bản ${x.v}</h4><p>Nếu bài viết có phần tướng hoặc trang bị, hãy sao chép toàn bộ trang rồi dán lại.</p>${review}</div>`;
  if (x.kind === 'badDate') return html`<div class="found"><h4>Ngày của bản cập nhật không hợp lệ</h4><p>Kiểm tra ngày, tháng và năm rồi dán lại.</p></div>`;
  if (x.kind === 'pc') return html`<div class="found"><h4>Đây là bản cập nhật trên máy tính</h4><p>Hãy dán bản cập nhật của Tốc Chiến.</p></div>`;
  if (x.kind === 'sparse') return html`<div class="found"><h4>Bảng chưa đủ tướng cho cả năm vị trí</h4><p>Hãy sao chép toàn bộ bảng hoặc nhập từng dòng theo mẫu “Baron,Garen,thắng,chọn,cấm” với ba tỉ lệ phần trăm.</p></div>`;
  if (x.kind === 'none') return html`<div class="found"><h4>Không đọc được nội dung này</h4><p>Hãy sao chép toàn bộ trang, từ tiêu đề tới hết phần trang bị.</p></div>`;
  if (x.kind === 'rates' && x.changed) return html`<div class="found"><h4>Cập nhật ${x.changed} dòng tỉ lệ thắng</h4><p>Các dòng khác giữ nguyên số liệu và ngày cũ.</p>${unknown(x.unknown)}${buttons}</div>`;
  if (x.kind === 'rates') return html`<div class="found"><h4>Bảng tỉ lệ thắng ngày ${date(x.meta.date)}</h4><p>${LANES.map(l => `${LANE_NAME[l]} ${Object.keys(x.meta.lanes[l]).length} tướng`).join(', ')}.</p>${unknown(x.unknown)}${buttons}</div>`;
  const {patch} = x, turn = (kind, i, dir) => onChange({...x, patch: {...patch, [kind]: patch[kind].map((c, k) => k === i ? {...c, dir} : c)}});
  const rows = (kind, label) => patch[kind].length > 0 && html`<h3 class="label">${label}</h3><ul class="changes">${patch[kind].map((c, i) => html`<li key=${c.name}>${kind === 'items' ? html`<${Glyph} name=${c.name} size=${32} />` : html`<${Face} name=${c.name} size=${32} />`}<span>${kind === 'items' ? data.items[c.name]?.vn ?? c.name : c.name}${c.lanes && html`<small>chỉ khi đi rừng</small>`}</span><select value=${Math.sign(c.dir)} class=${c.dir > 0 ? 'ok' : c.dir < 0 ? 'bad' : ''} aria-label=${`${c.name} thay đổi`} onChange=${e => turn(kind, i, Number(e.target.value))}>${DIR.map(([d, t]) => html`<option key=${d} value=${d}>${t}</option>`)}</select></li>`)}</ul>`;
  return html`<div class="found"><h4>Bản ${patch.v}${patch.date && !patch.dateEstimated ? `, ngày ${date(patch.date)}` : ''}</h4><p>Kiểm tra lại các thay đổi và chỉnh nếu chưa đúng.</p>${review}${x.old && html`<p class="note bad">Bản này cũ hơn bảng tỉ lệ thắng hiện tại nên chỉ được ghi nhận, không ảnh hưởng tới gợi ý.</p>`}${rows('champions', 'Tướng')}${rows('items', 'Trang bị')}${patch.runes && html`<p>Ngọc bổ trợ: ${join(patch.runes.map(r => data.runes[r.name].vn))}.</p>`}
    ${patch.parts?.length > 0 && html`<p>Thành phần: ${join(patch.parts.map(r => data.parts[r.name]))}.</p>`}
    ${patch.recipes && html`<p>Đổi công thức ghép: ${join(patch.recipes.map(r => data.items[r.name]?.vn ?? data.parts[r.name]))}.</p>`}${unknown(patch.unknown)}
    ${patch.count?.read < patch.count?.all && html`<p class="note">Đọc được số liệu của ${patch.count.read} trên ${patch.count.all} thay đổi. Kiểm tra lại hướng tăng giảm của các thay đổi còn lại.</p>`}${!x.old && html`<${Shift} patch=${patch} />`}${buttons}</div>`;
}
const Choice = ({id, label, list}) => html`<label><span>${label}</span><select id=${id} name=${id}>${list.map(([v, t]) => html`<option key=${v} value=${v}>${t}</option>`)}</select></label>`;

export function UpdateBox() {
  const {base, data, updates, setUpdates, say, s, act} = useApp(), [paste, setPaste] = useState(null), box = useRef(null), names = useMemo(() => roster(data), [data]), goods = useMemo(() => Object.entries(data.items).filter(([, x]) => !x.start).map(([n, x]) => [n, x.vn]).sort((a, b) => a[1].localeCompare(b[1], 'vi')), [data]);
  const edited = Object.values(data.meta.edited ?? {}).sort(), fresh = freshPatches(data), latest = data.patches[0], clear = () => { setPaste(null); box.current.value = ''; };
  const read = text => {
    if (!text.trim()) return setPaste(null);
    const today = new Date();
    const x = readPaste(data, text, new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10));
    setPaste(x.kind === 'patch' ? {...x, old: !hasFacts(x.patch) && !freshPatches({...data, patches: [x.patch]}).length} : x);
  };
  // Người chơi vẫn có thể thêm, xóa tướng hay trang bị khi đang xem trước.
  useEffect(() => { if (box.current?.value) read(box.current.value); }, [data]);
  const apply = () => {
    setUpdates(paste.kind === 'rates' ? {...updates, meta: paste.meta} : withPatch(updates, paste.patch)); say(paste.kind === 'rates' ? 'Đã thay bảng tỉ lệ thắng.' : paste.old ? `Đã ghi nhận bản ${paste.patch.v}.` : `Đã áp dụng bản ${paste.patch.v} vào gợi ý.`); clear();
  };
  const form = run => e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); if (run(f)) e.currentTarget.reset(); };
  const addChampion = f => {
    const name = f['nc-name'].trim();
    if (!usableName(name)) { say('Hãy nhập tên tướng hợp lệ.'); return false; }
    if (names.some(n => n.toLowerCase() === name.toLowerCase())) { say('Tướng này đã có trong dữ liệu.'); return false; }
    setUpdates({...updates, champions: {...updates.champions, [name]: {like: data.champions[f['nc-like']].like ?? f['nc-like'], lanes: [f['nc-lane']]}}}); say(`Đã thêm ${name}.`); return true;
  };
  const addItem = f => {
    const name = f['ni-name'].trim();
    if (!usableName(name)) { say('Hãy nhập tên trang bị hợp lệ.'); return false; }
    if (Object.entries({...base.items, ...data.items}).some(([n, i]) => [n, i.vn].some(x => x.toLowerCase() === name.toLowerCase()))) { say('Trang bị này đã có trong dữ liệu.'); return false; }
    setUpdates({...updates, items: {...updates.items, [name]: {like: data.items[f['ni-like']].like ?? f['ni-like']}}}); say(`Đã thêm ${name}.`); return true;
  };
  const dropItem = f => {
    const n = f['og-name'], gone = [...updates.gone, n];
    if (updates.items[n]) say('Trang bị này do bạn thêm, hãy xóa trong danh sách bên dưới.');
    else if (!canRemove(base, gone)) say('Cần giữ đủ năm món, một đôi giày và món nhiệm vụ cho hỗ trợ.');
    else { setUpdates({...updates, gone}); say(`Đã loại ${data.items[n].vn} khỏi mọi bộ trang bị.`); }
    return false;
  };
  const without = (kind, k) => { const {[k]: _, ...rest} = updates[kind]; return {...updates, [kind]: rest}; };
  const summary = p => [p.champions.length + ' tướng', p.items.length + ' trang bị',
    ...[['runes', 'ngọc'], ['parts', 'thành phần'], ['recipes', 'công thức ghép']].filter(([k]) => p[k]?.length).map(([k, label]) => p[k].length + ' ' + label)].join(', ');
  const own = [
    ...Object.keys(updates.builds).map(k => [k, `${k.split('|')[0]}, ${LANE_NAME[k.split('|')[1]]}: trang bị tự chỉnh`, () => without('builds', k)]),
    ...Object.entries(updates.champions).map(([n, c]) => [n, `${n}: tính theo ${c.like}, vị trí ${join(c.lanes.map(l => LANE_NAME[l]))}`, () => without('champions', n)]),
    ...Object.entries(updates.items).map(([n, c]) => [n, `${n}: tính theo ${data.items[c.like]?.vn ?? c.like}`, () => without('items', n)]),
    ...updates.gone.map(n => [n, `${base.items[n].vn}: đã bị loại khỏi trò chơi`, () => ({...updates, gone: updates.gone.filter(x => x !== n)})]),
    ...updates.patches.map(p => [p.v, `Bản ${p.v}: ${summary(p)}`, () => ({...updates, patches: updates.patches.filter(x => x.v !== p.v)})]),
    ...updates.meta ? [['meta', edited.length ? `Bảng tỉ lệ thắng và ${edited.length} dòng tự nhập` : `Tỉ lệ thắng ngày ${date(updates.meta.date)}, ${updates.meta.source}`, () => ({...updates, meta: null})]] : [],
  ];
  return html`<div class="update"><p>${latest ? html`Bản mới nhất đã ghi nhận: <strong>${latest.v}</strong>${latest.date && !latest.dateEstimated ? `, ${date(latest.date)}` : ''}.` : 'Chưa ghi nhận bản cập nhật nào.'} Tỉ lệ thắng: ${data.meta.source}, ${data.meta.tier}, tính tới ngày ${date(data.meta.date)}.</p>
    ${data.skipped?.length > 0 && html`<p class="note bad">Đã bỏ qua ${data.skipped.length} thay đổi không khớp với dữ liệu hiện tại. Kiểm tra thứ tự các bản đã lưu.</p>`}
    ${edited.length > 0 && html`<p class="note">Đã thay ${edited.length} dòng bằng số liệu tự nhập, lần gần nhất ngày ${date(edited.at(-1))}.</p>`}
    ${fresh.length > 0 && html`<p class="note">Bản ${join(fresh.map(p => p.v))} chưa phản ánh đầy đủ trong tỉ lệ thắng, nên gợi ý được điều chỉnh theo các tướng được tăng hoặc bị giảm sức mạnh.</p>`}
    <h3 class="label">Dán bản cập nhật hoặc tỉ lệ thắng</h3>
    <p>Mở <${Out} to=${PAGE.notes}>trang cập nhật của Riot<//> hoặc <${Out} to=${PAGE.rates}>số liệu của Tencent<//>, sao chép toàn bộ trang rồi dán vào đây.</p>
    <textarea ref=${box} id="paste" rows="4" placeholder="Dán nội dung đã sao chép" aria-label="Dán bản cập nhật hoặc bảng tỉ lệ thắng" onInput=${e => read(e.target.value)} />
    ${paste && html`<${Found} x=${paste} onChange=${setPaste} onApply=${apply} onCancel=${clear} />`}
    <${Fold} label="Tướng và trang bị mới">
      <form id="new-champion" onSubmit=${form(addChampion)}><h4>Tướng mới</h4><p class="note">Chọn tướng có lối chơi giống nhất. Gợi ý tạm tính theo tướng đó tới khi có dữ liệu riêng.</p><div class="fields"><label><span>Tên</span><input id="nc-name" name="nc-name" maxlength="30" autocomplete="off" /></label><${Choice} id="nc-like" label="Tương tự" list=${names.map(n => [n, n])} /><${Choice} id="nc-lane" label="Vị trí" list=${LANES.map(l => [l, LANE_NAME[l]])} /></div><button type="submit" class="btn gold"><span>Thêm tướng</span></button></form>
      <form id="new-item" onSubmit=${form(addItem)}><h4>Trang bị mới</h4><div class="fields"><label><span>Tên</span><input id="ni-name" name="ni-name" maxlength="30" autocomplete="off" /></label><${Choice} id="ni-like" label="Tương tự" list=${goods} /></div><button type="submit" class="btn gold"><span>Thêm trang bị</span></button></form>
      <form id="old-item" onSubmit=${form(dropItem)}><h4>Trang bị không còn trong trò chơi</h4><p class="note">Các bộ có trang bị này sẽ chuyển sang lựa chọn phù hợp nhất còn lại.</p><div class="fields"><${Choice} id="og-name" label="Trang bị" list=${goods} /></div><button type="submit" class="btn gold"><span>Loại bỏ</span></button></form>
    <//>
    ${own.length > 0 && html`<h3 class="label">Thay đổi đã lưu</h3><ul class="changes" id="own-changes">${own.map(([k, text, next]) => html`<li key=${k + text}><span>${text}</span><${Btn} onClick=${() => setUpdates(next())} aria-label=${`Xóa ${text}`}>Xóa<//></li>`)}</ul>`}
    <h3 class="label">Mức ưu tiên tỉ lệ thắng trong gợi ý</h3><${Segmented} label="Mức ưu tiên tỉ lệ thắng" value=${s.overrides.meta} onChange=${meta => act({type: 'OVERRIDE', change: {meta}})} options=${[{id: 0.4, name: 'Thấp'}, {id: 1, name: 'Vừa'}, {id: 1.6, name: 'Cao'}]} />
    <p class="note legal">Lời khuyên do Rift Strat Ω tổng hợp, không phải của Riot. Ảnh tướng và trang bị thuộc Riot Games. Rift Strat Ω là dự án của người hâm mộ, không được Riot Games xác nhận hay tài trợ.</p></div>`;
}

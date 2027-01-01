// Kiểm riêng các câu trang bị chưa đạt. Giữ kết quả của gradeGear làm gốc.
// node lab/exam/review-gear.mjs [--details] [--compare <tệp kết quả cũ>]
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadData} from '../../app/build.mjs';
import {makeBuild} from '../../app/src/build.js';
import {canBuy} from '../../app/src/shop.js';
import {coreOf} from '../../app/src/tell.js';
import {read} from '../read.js';
import {most} from '../unit.js';
import {scale} from '../gear.js';
import {draftOf, ENTRIES, gradeGear, kindOf, WANT} from './gear.mjs';

const evidence = {
  kind: 'Đổi riêng nhóm chấm sang hướng đang dùng thì đạt.',
  reference: 'Giữ nguyên đề, đổi riêng bộ mốc sang hướng đang dùng thì đạt.',
  both: 'Cần đổi cả nhóm chấm và bộ mốc sang hướng đang dùng mới đạt.',
  unrated: 'Đề không có tiêu chí cho hướng đang dùng.',
  order: 'Hoán vị hai món sau món mở đầu là đủ đạt.',
  group: 'Các món có thể đáp ứng bằng một lần đổi đều xung đột nhóm với món mở đầu cố định.',
  removed: 'Một món trong bộ đã chọn bị bỏ đi. Đưa lại riêng món đó vào đúng vị trí có thể đạt.',
  option: 'Có cách thay một món bằng ứng viên trong danh sách và vẫn giữ được món mở đầu.',
  outside: 'Chỉ tìm thấy cách thay một món bằng ứng viên ngoài danh sách.',
  unclear: 'Chưa có đủ căn cứ để phân loại.',
};
const key = r => [r.me, r.lane, r.team].join('|');
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const chosen = (b, alt) => alt ? {...b, ...b.alt} : b;
const pool = (data, b) => b.pool ?? data.pools[b.type] ?? [];
const mainItem = (data, n) => !data.items[n].boots && !data.items[n].start && data.items[n].group !== 'quest';
const shape = (data, {type, items, boots, spells}) => ({type, items: items.filter(n => mainItem(data, n)), boots, spells});

// Đối chiếu riêng để phát hiện cả câu đạt nhờ chấm nhầm hướng.
// Không có tiêu chí thì trả về null, không tính là đúng hay sai.
export function checkBranch(data, {me, lane, team, o}, useAlt) {
  const b = chosen(data.builds[me][lane], useAlt);
  if (b.type !== o.type) throw new Error('Sai hướng trang bị ' + me + ' ' + lane);
  const rule = WANT[team][kindOf(o.type)];
  return rule ? Boolean(rule(o, shape(data, b))) : null;
}

// Chấm riêng đúng hướng sản phẩm chọn. Không thay đổi đề hoặc mốc so lịch sử.
export function selectedPass(data,row,useAlt) {
  const result = checkBranch(data,row,useAlt);
  if (result !== null || !useAlt) return result;
  const kind = kindOf(row.o.type), core = coreOf(data);
  const has = (...stats) => row.o.items.some(n => {
    const f = read(core.items[n] ?? '');
    return stats.every(k => most(f,k) > 0);
  });
  if (row.team === 'mixed' && kind === 'mage') return has('stasis') && has('ap','mpen');
  if (row.team === 'shields' && kind === 'fighter') return has('ad','antishield');
  return null;
}

// Mỗi dòng thay đúng một món ở cùng vị trí. Gợi ý có điều kiện không cộng điểm cho bộ chính.
export function checkSwaps(data, row, swaps, useAlt = false) {
  const {me, lane, team, kind, o} = row, b = data.builds[me][lane];
  const quest = chosen(b, useAlt).items.filter(n => data.items[n].group === 'quest');
  return swaps.map(({item, out, when}) => {
    const i = o.items.indexOf(out);
    const held = [...quest, o.boots, ...o.items.filter((_, k) => k !== i)];
    const legal = i >= 0 && item !== out && canBuy(data.items, lane, held, item) && mainItem(data, item);
    const pass = legal && Boolean(WANT[team][row.ruleKind ?? kind]({...o, items: o.items.with(i, item)}, shape(data,row.ruleKind ? chosen(b,useAlt) : b)));
    return {item, out, when, at: i < 0 ? null : i + 1, legal, pass};
  });
}

// Mỗi chứng cứ phải vượt lại đúng hàm WANT của đề. Không suy ra tiêu chí từ tên tình huống.
// Giày và món nhiệm vụ không nằm trong o.items, nhưng vẫn chiếm ô khi kiểm tra nhóm loại trừ.
function changes(data, {lane, o}, b, pass) {
  const quest = b.items.filter(n => data.items[n].group === 'quest');
  const fixed = b.type !== 'tank' && !quest.length;
  const slots = o.items.map((_, i) => i).reverse(), names = pool(data, b), candidates = [];
  for (const name of Object.keys(data.core.items)) {
    if (!mainItem(data, name) || o.items.includes(name)) continue;
    let found;
    for (const i of slots) {
      const keep = o.items.filter((_, k) => k !== i);
      if (!canBuy(data.items, lane, [...keep, ...quest, o.boots], name)) continue;
      for (const j of slots) {
        const items = keep.toSpliced(j, 0, name);
        if (!pass(items)) continue;
        const group = data.items[name].group, blocked = fixed && (!i || !j);
        const clash = blocked && group && group === data.items[o.items[0]].group;
        found = {name, out: o.items[i], at: j + 1, source: b.items.includes(name) ? 'base' : names.includes(name) ? 'pool' : 'outside',
          ...blocked && {blockedBy: o.items[0]}, ...clash && {group}};
        break;
      }
      if (found && !found.blockedBy) break;
    }
    if (found) candidates.push(found);
  }
  return candidates;
}

/** Một câu chưa đạt. Các phép thử chỉ thay đầu vào của hàm chấm, không ghi đè điểm. */
export function diagnose(data, row, useAlt) {
  const {me, lane, kind, team, o} = row, base = data.builds[me][lane], b = chosen(base, useAlt);
  const wanted = WANT[team][row.ruleKind ?? kind], ref = shape(data,b), baseline = row.ruleKind ? ref : shape(data,base);
  const pass = items => Boolean(wanted({...o, items}, baseline));
  if (row.ok || pass(o.items)) throw new Error('Cần một câu chưa đạt ở đúng bộ mốc ' + key(row));
  if (useAlt && !row.ruleKind) {
    const other = WANT[team][kindOf(o.type)];
    if (!other) return {reason: 'unrated'};
    if (wanted(o, ref)) return {reason: 'reference'};
    if (other(o, baseline)) return {reason: 'kind'};
    if (other(o, ref)) return {reason: 'both'};
  }
  const start = lane === 'support' ? 0 : 1;
  for (let j = o.items.length - 1; j > start; j--) for (let i = j - 1; i >= start; i--) {
    const items = [...o.items];
    [items[i], items[j]] = [items[j], items[i]];
    if (pass(items)) return {reason: 'order', order: {name: o.items[j], from: j + 1, to: i + 1, other: o.items[i]}};
  }
  const candidates = changes(data, row, b, pass);
  const free = candidates.filter(x => !x.blockedBy);
  const reason = free.some(x => x.source === 'base') ? 'removed' : free.some(x => x.source === 'pool') ? 'option'
    : free.length ? 'outside' : candidates.length && candidates.every(x => x.group) ? 'group' : 'unclear';
  return {reason, candidates};
}

// Dùng cùng một mốc cho mọi ứng viên. Đây là phép đo lại với ngọc, giày, phép thứ hai và
// món mở đầu của bộ trả về. Trong choose, mốc còn đổi sau từng lần thay món.
export function scoreProbe(data, draft, plan, b, test, current) {
  const by = scale(coreOf(data), draft, b);
  const have = [...plan.runes, current.boots, plan.spells[1], plan.items[0].name];
  const possible = test.candidates?.filter(x => x.source !== 'outside').map(x => x.name) ?? [];
  const names = [...new Set([...current.items, ...possible])].filter(n => !have.includes(n));
  const scores = by ? names.map(name => {
    const {got, shift, runs} = by.weigh(have, name);
    const normal = runs.reduce((s, n) => s + n, 0) / runs.length;
    if (![got, shift, normal].every(Number.isFinite)) throw new Error('Không tính được điểm của ' + name);
    return {name, got, shift, normal, samples: runs.length, why: by.why(have, name), cause: by.cause(have, name)};
  }) : [];
  // Không tính món vi phạm khóa ô đầu vào tập có thể thay thế dù điểm đo lại cao.
  const valid = test.candidates?.filter(x => !x.blockedBy && x.source !== 'outside').map(x => x.name) ?? [];
  const tried = scores.filter(x => valid.includes(x.name));
  const signal = !tried.length ? null : tried.every(x => !x.why) ? 'noEffectReason'
    : tried.every(x => !x.cause) ? 'noChampionReason' : 'hasCause';
  return {have, scores, signal};
}

// "shown" gồm món khởi đầu và sáu ô của makeBuild, "graded" chỉ đếm đầu vào o.items và o.boots.
// Các bộ gốc, hướng khác và danh sách mua thêm đếm theo cặp tướng–đường. Một món có trong cả hai danh sách mua thêm vẫn tính một lần.
function usage(data, entries, rows, plans) {
  const items = Object.fromEntries(Object.keys(data.core.items).sort().map(n => [n, {base: 0, alt: 0, pool: 0, shown: 0, graded: 0, swaps: 0, ahead: 0, behind: 0}]));
  const all = b => [b.start, ...b.items.map(x => x.name)];
  const add = (field, names) => { for (const n of new Set(names)) items[n][field]++; };
  for (const {me, lane} of entries) {
    const b = data.builds[me][lane], alt = chosen(b, Boolean(b.alt));
    add('base', [...b.items, b.boots]);
    if (b.alt) add('alt', [...alt.items, alt.boots]);
    add('pool', [...pool(data, b), ...pool(data, alt)]);
  }
  for (const [i, {o}] of rows.entries()) {
    const plan = plans[i];
    add('shown', all(plan));
    for (const mode of ['ahead', 'behind']) add(mode, all(makeBuild(data, plan.draft, mode)));
    add('graded', [o.boots, ...o.items]);
    add('swaps', plan.swaps.map(x => x.item));
  }
  const names = Object.keys(items), count = k => names.filter(n => items[n][k]).length;
  const unseen = names.filter(n => !items[n].shown);
  return {coverage: {total: names.length, shown: count('shown'), graded: count('graded'), ahead: count('ahead'), behind: count('behind'), swaps: count('swaps'), unseen,
    never: unseen.filter(n => !items[n].ahead && !items[n].behind && !items[n].swaps),
    outside: unseen.filter(n => !items[n].base && !items[n].alt && !items[n].pool && !items[n].swaps)}, items};
}

export function compareGear(before, after) {
  const index = list => {
    if (!Array.isArray(list)) throw new Error('Cần kết quả gradeGear hoặc báo cáo --details.');
    const by = new Map();
    for (const r of list) {
      if (!r?.me || !r.lane || !r.team || !r.kind || !r.type || typeof r.ok !== 'boolean' || !r.o?.type || !r.o.boots || !Array.isArray(r.o.items) || !Array.isArray(r.o.spells)) throw new Error('Câu trang bị thiếu dữ liệu.');
      if (by.has(key(r))) throw new Error('Trùng câu trang bị ' + key(r));
      by.set(key(r), r);
    }
    return by;
  };
  const was = index(before), now = index(after);
  const byField = {type: [], items: [], order: [], boots: [], spells: []};
  const diff = {added: [], removed: [], gained: [], lost: [], changed: [], byField};
  for (const [id, row] of now) {
    const old = was.get(id);
    if (!old) diff.added.push(id);
    else {
      if (old.ok !== row.ok) diff[row.ok ? 'gained' : 'lost'].push(id);
      const fields = [];
      if (old.type !== row.type || old.kind !== row.kind || old.o.type !== row.o.type) fields.push('type');
      if (!same(row.o.items, old.o.items)) fields.push(same([...row.o.items].sort(), [...old.o.items].sort()) ? 'order' : 'items');
      for (const k of ['boots', 'spells']) if (!same(row.o[k], old.o[k])) fields.push(k);
      for (const k of fields) byField[k].push(id);
      if (fields.length) diff.changed.push(id);
    }
  }
  for (const id of was.keys()) if (!now.has(id)) diff.removed.push(id);
  return diff;
}

export function reviewGear(entries = ENTRIES, details = false, before = null, prepare = d => d) {
  const data = loadData(), plans = [];
  const rows = gradeGear(input => {
    const draft = prepare(input);
    const plan = makeBuild(data, draft);
    plans.push({...plan, draft});
    return plan;
  }, entries);
  const misses = [], groups = {}, {items, coverage} = usage(data, entries, rows, plans);
  const branch = {same: 0, gained: [], lost: [], unrated: [], extra: []};
  // Đề gốc không tạo câu nếu thiếu tiêu chí cho kiểu mặc định. Chỉ chạy thêm
  // khi hướng phụ có tiêu chí và chỉ ghi kết quả nếu sản phẩm thật sự chọn hướng đó.
  for (const {me, lane, kind} of entries) {
    const base = data.builds[me][lane], alt = kindOf(base.alt?.type);
    if (!alt || alt === kind) continue;
    for (const [team, rules] of Object.entries(WANT)) {
      if (rules[kind] || !rules[alt]) continue;
      const plan = makeBuild(data, prepare(draftOf(me, lane, team)));
      if (!plan.useAlt) continue;
      const names = plan.items.map(x => x.name);
      const o = shape(data, {...plan, items: names, boots: names.find(n => data.items[n].boots)});
      const row = {me, lane, team, o};
      branch.extra.push({id: key(row), pass: checkBranch(data, row, true), o});
    }
  }
  for (const [i, row] of rows.entries()) {
    const actual = checkBranch(data, row, plans[i].useAlt);
    if (actual === row.legacyOk) branch.same++;
    else branch[actual === null ? 'unrated' : actual ? 'gained' : 'lost'].push(key(row));
    if (row.ok) continue;
    const {me, lane, o} = row, plan = plans[i], {draft, useAlt} = plan;
    const base = data.builds[me][lane], b = chosen(base, useAlt);
    const test = diagnose(data, row, useAlt);
    groups[test.reason] = (groups[test.reason] ?? 0) + 1;
    misses.push({number: misses.length + 1, question: i + 1, id: key(row), actual, alternatives: checkSwaps(data, row, plan.swaps, useAlt), ...test, ...details && {useAlt, when: useAlt ? base.alt.when : null, base: shape(data, base), chosen: shape(data, b),
      pool: pool(data, b), o, swaps: plan.swaps.map(x => x.item), probe: scoreProbe(data, draft, plan, b, test, o)}});
  }
  const selected = {total:0, correct:0, failed:[], unrated:[]};
  const record = (id,pass) => {
    selected.total++;
    if (pass) selected.correct++;
    else selected[pass === null ? 'unrated' : 'failed'].push(id);
  };
  rows.forEach((row,i) => record(key(row),selectedPass(data,row,plans[i].useAlt)));
  for (const extra of branch.extra) record(extra.id,extra.pass);
  return {legacyCorrect:rows.filter(r => r.legacyOk).length, selected, pairs: entries.length, total: rows.length, correct: rows.length - misses.length, groups, evidence, coverage, branch,
    scope: 'shown gồm món đầu trận và sáu ô theo trận. graded chỉ gồm các món và giày đưa vào đề. never xét cả bộ thắng, thua và các món thay thế ở những trận này. outside xét riêng bộ theo trận, mốc gốc, hướng khác, danh sách mua thêm và thay thế.',
    ...before && {diff: compareGear(before.cases ?? before, rows)},
    ...details && {misses, items, cases: rows, caution: 'Điểm đo lại trên cùng mốc chỉ giúp đối chiếu. Chưa thể kết luận vì sao từng ứng viên bị loại, dữ kiện nào sai hay món nào tốt nhất trong trận thật.'}};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf('--compare');
  if (at >= 0 && !process.argv[at + 1]) throw new Error('Cần tên tệp kết quả cũ sau --compare.');
  const before = at < 0 ? null : JSON.parse(readFileSync(process.argv[at + 1], 'utf8'));
  console.log(JSON.stringify(reviewGear(ENTRIES, process.argv.includes('--details'), before), null, 2));
}

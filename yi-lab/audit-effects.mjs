// node yi-lab/audit-effects.mjs [--details]
// Đối chứng độc lập, không ghi vào Core. Kỳ vọng trước khi chạy:
// 1. Thay bản sao giống hệt không được đổi kết quả. Tăng riêng máu, giáp hoặc kháng phép gốc
//    phải tăng độ bền thô, không được làm tụt thứ hạng độ bền. Mọi phép tính phải hữu hạn.
// 2. Một chiêu có thể đổi trị số giao tranh nhưng chưa đủ đổi ưu tiên. Đếm riêng mức độ và quyết định.
// 3. Bỏ hẳn một hiệu ứng có thể khác giảm một nửa cường độ hoặc thời gian. Đếm từng cách một.
//    Không đổi trên mẫu này chưa chứng minh hiệu ứng bị bỏ qua ở mọi trận. Không đặt ngưỡng tỉ lệ đổi.
import {loadData} from '../app/build.mjs';
import {read} from '../lab/read.js';
import {mid, unit} from '../lab/unit.js';
import {amounts, role} from '../lab/role.js';
import {teamOf, effort, grind, strike} from '../lab/score.js';
import {gift} from '../lab/aid.js';
import {gankPlan, lanePlan} from '../lab/lane.js';
import {needsBlue} from '../lab/clear.js';
import {isFrontline, leansOnAttacks, trouble} from '../lab/fight.js';
import {meet} from '../lab/meet.js';
import {pair} from '../lab/pair.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta}, details = process.argv.includes('--details');
// Mỗi đường có một đối thủ và một đồng đội mẫu. Cột thứ hai dùng khi trùng người đang kiểm.
const opponents = {baron: ['Garen', 'Darius'], jungle: ['Vi', 'Lee Sin'], mid: ['Annie', 'Ahri'], dragon: ['Jinx', 'Ashe'], support: ['Nautilus', 'Leona']};
const allies = {baron: 'Wukong', jungle: 'Yasuo', mid: 'Malphite', dragon: 'Lulu', support: 'Vayne'};
const report = {roles: 0, controls: 0, increased: {}, failures: [], trials: {}, byEffect: {}, ...(details ? {rows: []} : {})};
// Thử riêng một mục tiêu ít máu để chạm các mốc tối thiểu và một quái có chỉ số của Core để chạm các trần.
const small = {hp: 500, armor: 50, mr: 50, sum: () => 0};
const epic = read(core.map.epics['Baron Nashor'].facts);
const baron = Object.fromEntries(['hp', 'armor', 'mr'].map(w => [w, mid(epic.effects[w][0].terms[0].v)]));
const count = () => ({all: 0, amount: 0, weight: 0, choice: 0, unchanged: 0});
const half = s => s.split('~').map(v => Number(v) / 2).join('~');

// Mỗi lượt chỉ sửa một từ hoặc một đại lượng liên tục. Hai đầu cùng dãy cùng giảm, không đảo thứ tự bậc.
// Bỏ qua số của tiền tố (như 3:), số lượt, tầm ước lượng và hệ số số lần trúng trong thử nghiệm định lượng.
function* changes(text) {
  const tokens = text.split(' ');
  for (const [i, token] of tokens.entries()) {
    if (!token) continue;
    const f = read(token), [word] = Object.keys(f.effects), part = f.damage[0] ?? f.effects[word]?.[0];
    const effect = word ?? (part ? 'damage' : f.cd ? 'cd' : f.over ? 'over' : f.range !== null ? 'range' : null);
    if (!effect || f.guessRange) continue;
    const test = (kind, next, field) => {
      const terms = tokens.slice();
      terms[i] = next;
      if (next && read(next).unknown.length) throw new Error(`${token} → ${next}`);
      return {effect, kind, changed: terms.filter(Boolean).join(' '), from: token, to: next, field};
    };
    if (word && word !== 'nocd') yield test('remove', '', word);
    const first = token.lastIndexOf(':') + 1, tail = token.slice(first).split('*')[0];
    const time = part?.for ? tail.match(/x([\d.~]+)\??$/) : null;
    if (time) yield test('duration', token.slice(0, first + time.index + 1) + half(time[1]) + token.slice(first + time.index + 1 + time[1].length), 'seconds');
    const body = time ? tail.slice(0, time.index) : tail;
    for (const m of body.matchAll(/\d+(?:\.\d+)?(?:~\d+(?:\.\d+)?)?/g)) {
      const n = m[0], value = f.range !== null ? String(Math.max(1, Math.floor(+n / 2))) : half(n);
      if (n === value) continue;
      const start = first + m.index, field = body.slice(m.index + n.length).match(/^[a-z]+/)?.[0] ?? effect;
      yield test('value', token.slice(0, start) + value + token.slice(start + n.length), field);
    }
  }
}

// Giữ nguyên đội đối diện và các mốc xếp hạng ban đầu. Chỉ đổi dữ kiện của một tướng.
const edit = (name, change) => ({...core, yard: core, champions: {...core.champions, [name]: {...core.champions[name], ...change}}});
function finite(k, v) {
  if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`Số không hữu hạn ở ${k}`);
  return v;
}
function view(c, name, lane, parts, team, enemies, mate) {
  const foe = enemies[lane], threats = trouble(c, foe, name);
  const plan = lane === 'jungle' ? [gankPlan(c, name, mate, enemies.mid), needsBlue(c, name)] : [lanePlan(c, name, foe, lane), lanePlan(c, foe, name, lane)];
  const u = {...unit(c, name, parts), met: new Map()}, a = amounts(c, name, lane);
  const front = isFrontline(c, name, lane), fight = effort(c, u, team, front), {gain, loss} = meet(c, name, foe), combo = pair(c, name, mate);
  const first = list => list.reduce((best, x) => !best || x.w > best.w ? x : best, null);
  return {
    amount: JSON.stringify([a, fight, gift(c, u), gift(c, u, true), grind(c, u, baron), strike(c, u, small), strike(c, u, {...small, recentlyFeared: true})], finite),
    weight: JSON.stringify([role(c, name, lane), gain, loss, combo, threats], finite),
    choice: JSON.stringify([plan, front, leansOnAttacks(c, name), first(threats), first(gain), first(loss), first(combo)], (k, v) => k === 'w' ? undefined : finite(k, v)),
  };
}

for (const [name, seats] of Object.entries(data.builds)) for (const [lane, build] of Object.entries(seats)) {
  const enemies = Object.fromEntries(Object.entries(opponents).map(([l, options]) => [l, options.find(n => n !== name)]));
  const mate = allies[lane] === name ? 'Orianna' : allies[lane], team = teamOf(core, name, enemies);
  const parts = [...build.runes, build.boots, ...build.items.slice(0, 3)], profile = c => view(c, name, lane, parts, team, enemies, mate);
  const compare = (base, next) => Object.keys(base).filter(k => base[k] !== next[k]);
  const unitName = `${name} ${lane}`, champ = core.champions[name], fixed = profile(core);
  report.roles++;
  if (compare(fixed, profile(edit(name, {}))).length) report.failures.push(`${unitName} copy`);
  report.controls++;
  for (const [key, index] of [['hp', 0], ['armor', 2], ['mr', 3]]) {
    const fields = champ.base.split(' ');
    fields[index] = fields[index].split('~').map(v => Number(v) + 1).join('~');
    const c = edit(name, {base: fields.join(' ')});
    if (!(amounts(c, name, lane).tough > amounts(core, name, lane).tough && role(c, name, lane).tough >= role(core, name, lane).tough)) report.failures.push(`${unitName} ${key}`);
    report.increased[key] = (report.increased[key] ?? 0) + 1;
  }
  for (const key of 'PQWER') for (const {effect, kind, changed, ...record} of changes(champ[key])) {
    const test = profile(edit(name, {[key]: changed})), seen = compare(fixed, test);
    for (const row of [report.trials[kind] ??= count(), (report.byEffect[effect] ??= {})[kind] ??= count()]) {
      row.all++;
      for (const k of seen) row[k]++;
      if (!seen.length) row.unchanged++;
    }
    if (details) report.rows.push({name, lane, key, effect, kind, ...record, seen});
  }
}
console.log(JSON.stringify(report, null, details ? 0 : 2));
if (report.failures.length) process.exitCode = 1;

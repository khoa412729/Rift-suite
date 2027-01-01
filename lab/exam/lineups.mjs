// node lab/exam/lineups.mjs [--rows]. Chạy không cần mạng, không dùng các đội của bộ đề trang bị.
// --rows ghi từng trận ra stdout để so hai phiên bản. Tóm tắt ghi ra stderr. Không suy ra tỉ lệ thắng.
import {LANES, stateOf} from '../../app/tests/load.mjs';
import {loadData} from '../../app/build.mjs';
import {runMatch, field} from '../../app/src/match.js';
import {runLive} from '../../app/src/live.js';
import {LIVE} from '../../app/src/state.js';
import {scorePick, suggestBans, suggestPicks} from '../../app/src/pick.js';

const groups = {
  marksmen: ['Jinx', 'Caitlyn', 'Draven', 'Tristana', 'Varus', 'Vayne'],
  mages: ['Vex', 'Ziggs', 'Syndra', 'Vladimir', 'Brand', 'Zyra'],
  protectors: ['Soraka', 'Janna', 'Sona', 'Lulu', 'Yuumi', 'Nami'],
  divers: ['Zed', 'Talon', 'Akali', 'Fizz', 'Rengar', 'Evelynn'],
  tanks: ['Sion', 'Rammus', 'Malphite', 'Ornn', 'Braum', 'Leona'],
};
const friends = ['Renekton', 'Vi', 'Orianna', 'Xayah', 'Rakan', 'Sett'];
let data = loadData();
const names = Object.keys(data.builds), rev = team => Object.fromEntries(Object.entries(team).reverse());
const fill = (team, roles, me) => Object.fromEntries(roles.map((l, i) => [l, team.filter(n => n !== me)[i]]));
const report = {}, errors = {}, rows = process.argv.includes('--rows');
let games = 0, listed = 0, states = 0;

// Tên hai trang bị chứa từ Infinity. Số vô hạn luôn là lỗi.
// null là giá trị hợp lệ cho một khối không hiện. Chữ "null" trong câu hiển thị thì không.
function clean(value) {
  if (typeof value === 'string') return !/\b(undefined|null|NaN|Infinity)\b/.test(value.replace(/\bInfinity (Edge|Orb)\b/g, ''));
  if (typeof value === 'number') return Number.isFinite(value);
  return !value || typeof value !== 'object' || Object.values(value).every(clean);
}

function validKit(items, lane) {
  const parts = items.map(n => data.items[n]);
  if (parts.some(p => !p || p.start)) return false;
  const exclusive = parts.map(p => p.group).filter(Boolean);
  return items.length === 6 && new Set(items).size === 6 && parts.filter(p => p.boots).length === 1
    && new Set(exclusive).size === exclusive.length && exclusive.includes('quest') === (lane === 'support');
}

for (const [i, me] of names.entries()) for (const [j, lane] of LANES.entries()) {
  // Giới hạn số trận cùng giữ bộ nhớ đệm khi chạy trên bản cũ.
  if (i && i % 18 === 0 && j === 0) data = loadData();
  const usual = Boolean(data.builds[me][lane]);
  if (usual) listed++;
  const allies = fill(friends, LANES.filter(l => l !== lane), me);
  // Mọi cặp có bộ đồ thử đủ năm nhóm. Cặp trái đường xoay nhóm theo tướng và đường.
  for (const [k, [group, team]] of Object.entries(groups).entries()) {
    if (!usual && (i + j) % 5 !== k) continue;
    const enemies = fill(team, LANES, me), id = [me, lane, group].join('|'), d = {me, lane, allies, enemies, bans: []};
    const check = (ok, kind) => {
      if (ok) return;
      report[kind] = (report[kind] ?? 0) + 1;
      const ids = errors[kind] ??= [];
      if (ids.length < 4) ids.push(id);
    };
    games++;
    try {
      const m = runMatch(data, stateOf(d)), b = m.loadout, items = b.items.map(x => x.name), initial = JSON.stringify(b);
      const used = [...Object.values(enemies), ...Object.values(allies)];
      check(new Set([me, ...used]).size === 10 && m.me === me && m.draft.lane === lane && m.us.length === 5 && m.them.length === 5, 'draft');
      check(validKit(items, lane), 'items');
      if (lane === 'support') check(data.items[items[0]]?.group === 'quest', 'questFirst');
      check(b.spells.length === 2 && b.spells.every(n => Object.hasOwn(data.spells, n)) && new Set(b.spells).size === 2 && b.spells.includes('Smite') === (lane === 'jungle'), 'spells');
      check(b.runes.length === 5 && b.runes.every(n => Object.hasOwn(data.runes, n)) && new Set(b.runes).size === 5, 'runes');
      // Jayce đổi dạng từ đầu, không học chiêu cuối ở cấp 5.
      check(b.levels.length === 5 && [...b.levels.slice(0, 3)].sort().join('') === 'EQW' && ['Q', 'W', 'E'].includes(b.levels[3]) && b.levels[4] === (me === 'Jayce' ? 'Q' : 'R'), 'levels');
      check(m.phases.length === 3 && m.phases.every(p => p.lines.length) && m.endings.win.length && m.endings.lose.length, 'plan');
      check(clean([m.verdict, m.phases, m.endings, m.targets, m.reminder, m.loadout]), 'display');
      const pick = {...d, me: null}, a = scorePick(data, pick, me), c = scorePick(data, {...pick, allies: rev(allies), enemies: rev(enemies)}, me);
      check(Number.isFinite(a.score) && Math.abs(a.score - c.score) < 1e-9, 'permutation');
      const picks = suggestPicks(data, pick).picks.map(p => p.name), bans = suggestBans(data, {...pick, plan: me}).map(p => p.name);
      check(!bans.includes(me) && ![...picks, ...bans].some(n => used.includes(n)), 'taken');
      const live = [], situation = change => {
        const x = runLive(data, m, {...LIVE, ...change});
        check(clean([x.kit, x.advice, x.clash, x.dragon]), 'live');
        states++;
        return x;
      };
      // So với cân bằng, mỗi lần chỉ thay một biến.
      for (const v of [{self: 'ahead'}, {self: 'even'}, {self: 'behind'}, {team: 'ahead'}, {team: 'behind'}]) {
        const x = situation(v), kit = x.kit.items.map(o => o.name);
        check(validKit(kit, lane), 'liveItems');
        if (lane === 'support') check(data.items[kit[0]]?.group === 'quest', 'liveQuestFirst');
        live.push([kit, x.clash.title, x.clash.lines, x.advice.map(o => o.text)]);
      }
      const foe = enemies.mid, away = [foe, ...Object.values(allies).slice(0, 2)], x = situation({foe, away});
      check(!x.clash.targets.length && /lùi/.test(x.clash.verdict), 'retreat');
      check(!x.advice.some(l => l.about === foe), 'absent');
      const owned = situation({bought: [...items]}).kit;
      check(!owned.next && owned.items.length === 6 && items.every(n => owned.items.some(o => o.name === n && o.owned)), 'purchased');
      check(JSON.stringify(b) === initial, 'mutation');
      if (rows) console.log(JSON.stringify({
        id, usual, items, spells: b.spells, runes: b.runes, levels: b.levels, picks, bans, score: a.score,
        targets: m.targets.map(t => t.name), aim: field(data, m).links.find(t => t.kind === 'mine')?.to,
        fight: m.verdict, marks: m.plan.beat?.marks, endings: m.endings, reminder: m.reminder, live,
      }));
    } catch (error) {
      check(false, 'exception');
      if (report.exception <= 4) console.error(id, error.stack);
    }
  }
}
console.error(JSON.stringify({champions: names.length, listed, games, states, report, errors}));
if (Object.keys(report).length) process.exitCode = 1;

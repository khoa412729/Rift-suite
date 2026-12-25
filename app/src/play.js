// Bốn dòng cách chơi. Dòng nào chưa đủ thông tin để nói thì trả null.
import {versus, damageOf, isSquishyCarry, join} from './pick.js';

const MAX_WORDS = 25;
const WHERE = {baron: 'Baron', mid: 'giữa', dragon: 'Rồng'};
const BOT = ['dragon', 'support'];
const words = s => s.split(/\s+/).length;
const fit = (lead, rest) => words(`${lead} ${rest}`) <= MAX_WORDS ? `${lead} ${rest}` : lead;

function reader(data, draft) {
  const has = (n, t) => Boolean(n) && data.champions[n].tags.includes(t);
  const allies = Object.values(draft.allies), enemies = Object.values(draft.enemies);
  return {has, allies, enemies, team: [draft.me, ...allies], me: draft.me, self: data.champions[draft.me]};
}

/** Người đáng nhắm nhất bên địch: gây nhiều sát thương, mỏng, không có chiêu chạy. */
function softTarget(data, draft, {has}) {
  const worth = ([lane, n]) => (isSquishyCarry(data, n) ? 2 : 0) + (has(n, 'immobile') ? 1.5 : 0) + (has(n, 'dps') ? 1 : 0) + (lane === 'dragon' ? 1 : lane === 'mid' ? 0.5 : 0) - (has(n, 'front') ? 3 : 0);
  return Object.entries(draft.enemies).sort((a, b) => worth(b) - worth(a))[0]?.[1] ?? 'xạ thủ địch';
}

/** Đồng đội cần giữ mạng nhất. */
function allyCarry(data, draft, {has, allies}) {
  return draft.allies.dragon ?? allies.find(n => has(n, 'dps') && !has(n, 'front')) ?? allies.find(n => isSquishyCarry(data, n)) ?? null;
}

function early(data, draft, r) {
  const {lane, me} = draft, {has, self} = r;
  const across = (BOT.includes(lane) ? BOT : [lane]).map(l => draft.enemies[l]).filter(Boolean);
  const edge = data.counters.filter(c => c.power > 1 && (c.by === me && across.includes(c.vs) || c.vs === me && across.includes(c.by))).sort((a, b) => b.power - a.power)[0];
  if (edge?.vs === me) return fit(lane === 'jungle' ? `Tránh gặp ${edge.by} trong rừng.` : `${edge.by} đang có lợi khi đánh tay đôi, nhường lính cũng được.`, self.early);
  if (edge) return fit(lane === 'jungle' ? `Gặp ${edge.vs} trong rừng cứ đánh, bạn có lợi.` : `Ép ${edge.vs} từ sớm, bạn đang có lợi.`, self.early);
  if (lane === 'jungle') {
    const best = Object.keys(WHERE).map(l => {
      const at = l === 'dragon' ? BOT : [l];
      return {l, prey: at.map(k => draft.enemies[k]).find(n => has(n, 'immobile') && isSquishyCarry(data, n)), help: at.map(k => draft.allies[k]).find(n => has(n, 'cc'))};
    }).filter(g => g.prey && g.help).sort((a, b) => has(b.help, 'engage') - has(a.help, 'engage'))[0];
    if (best) return fit(`Gank đường ${WHERE[best.l]} trước: ${best.prey} không có chiêu chạy, ${best.help} giữ được người.`, self.early);
  }
  if (across.length && has(me, 'late') && !has(me, 'early')) {
    const strong = across.find(n => has(n, 'early'));
    if (strong) return fit(`${strong} mạnh sớm hơn bạn, giữ máu chờ có đồ.`, self.early);
  }
  return self.early;
}

function watch(data, draft, {has, enemies, me}) {
  if (!enemies.length) return null;
  const carryish = isSquishyCarry(data, me), melee = !has(me, 'projectile') && !has(me, 'immobile');
  const danger = ([lane, n]) => {
    const lost = versus(data, me, draft.lane, {[lane]: n}).filter(x => x.score < 0).reduce((s, x) => s - x.score, 0);
    return lost + (has(n, 'dive') && !melee ? 0.8 : 0) + (has(n, 'cc') && has(n, 'engage') && carryish ? 0.6 : 0) + (has(n, 'burst') ? 0.3 : 0) + (has(n, 'dps') ? 0.3 : 0) + (lane === draft.lane ? 0.4 : 0);
  };
  const [, worst] = Object.entries(draft.enemies).sort((a, b) => danger(b) - danger(a))[0];
  return data.champions[worst].threat;
}

function fight(data, draft, r) {
  const {has, self, me, allies} = r;
  const carry = allyCarry(data, draft, r) ?? (draft.lane === 'dragon' ? 'đồng đội' : 'xạ thủ của đội');
  const line = self.fight.replaceAll('{t}', softTarget(data, draft, r)).replaceAll('{c}', carry);
  const text = line[0].toUpperCase() + line.slice(1);
  const opener = allies.find(n => has(n, 'engage') && has(n, 'front'));
  if (!opener || ['engage', 'peel', 'front'].some(t => has(me, t)) || /^(Đợi|Để|Vào sau)/.test(text)) return text;
  const lead = `Để ${opener} vào trước.`;
  return words(`${lead} ${text}`) <= MAX_WORDS ? `${lead} ${text}` : text;
}

function goal(data, draft, r, said) {
  const {has, allies, enemies, team, me} = r;
  if (allies.length < 2 || enemies.length < 2) return null;
  const count = (l, t) => l.filter(n => has(n, t)).length, options = [];
  const add = (score, text) => options.push({score, text});
  const divers = enemies.filter(n => has(n, 'dive')), carry = allyCarry(data, draft, r);
  const mine = has(me, 'dps') && has(me, 'immobile');
  if (divers.length > 1 && (mine || carry)) {
    add(mine ? 2.5 : has(me, 'peel') ? 3 : 1.5, `Địch có ${join(divers.slice(0, 3))} chuyên lao vào: ${mine ? 'đứng sát đội' : `đi sát ${carry}`}, không ai đi lẻ.`);
  }
  if (has(me, 'split') && draft.lane === 'baron') add(2.8, 'Trước khi Rồng hoặc Baron ra, đẩy đường phía bên kia để kéo người. Đội đánh lớn thì về nhập đội.');
  const {ad, ap} = damageOf(data, team);
  if (team.length > 3 && count(enemies, 'front') > 1) {
    if (ap < 0.6) add(2.6, 'Đội toàn sát thương vật lý, địch dễ lên giáp: đánh sớm, hạ người mỏng trước.');
    if (ad < 0.6) add(2.6, 'Đội toàn sát thương phép, địch dễ lên kháng phép: đánh sớm, hạ người mỏng trước.');
  }
  const opener = has(me, 'engage') ? me : team.find(n => has(n, 'engage'));
  if (team.length > 3 && !opener) add(2.2, 'Đội không có người mở giao tranh: tới Rồng sớm, có mắt rồi đợi địch vào trước.');
  const tempo = count(team, 'early') - count(team, 'late') - count(enemies, 'early') + count(enemies, 'late');
  if (team.length > 3 && enemies.length > 3) {
    if (tempo > 2) add(2, 'Đội bạn mạnh sớm hơn: tranh Rồng đầu và Sứ Giả ở phút 6, đừng để trận kéo dài.');
    if (tempo < -2) add(2, 'Đội bạn mạnh về sau: thiếu người thì nhường Rồng đầu, chỉ vào hang khi đã có mắt.');
  }
  const wide = team.filter(n => has(n, 'aoe'));
  if (opener && wide.length > 2) add(1.8, `Ép đánh ở hang Rồng hoặc lối hẹp để chiêu của ${join(wide.slice(0, 3))} trúng cả nhóm.`);
  if (count(team, 'poke') > 2) add(1.7, 'Rỉa quanh Rồng cho địch yếu máu rồi mới ăn, đừng lao vào trước.');
  if (opener) {
    const lead = opener === me ? 'Bạn là người mở, chỉ vào khi đội đứng gần. ' : said.startsWith('Để ') ? '' : `Để ${opener} mở trước rồi cả đội vào theo. `;
    add(1, `${lead}Thắng giao tranh xong ăn ngay Rồng, Baron hoặc trụ.`);
  }
  return options.sort((a, b) => b.score - a.score)[0]?.text ?? null;
}

export function makePlay(data, draft) {
  const r = reader(data, draft), inFight = fight(data, draft, r);
  return {early: early(data, draft, r), watch: watch(data, draft, r), fight: inFight, goal: goal(data, draft, r, inFight)};
}

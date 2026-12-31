// Sức ép lên bộ ba món đầu. Dùng trang bị thường mua làm dự báo, không coi là đồ đã mua.
import {once, known, unit, usualOf, yard} from './unit.js';
import {role} from './role.js';
import {mean, LANES, teamOf, usualTeams} from './score.js';
import {dived} from './aid.js';

export function pressureVariant(core, {me, enemies}, when) {
  const rows = LANES.filter(l => known(core, enemies[l]));
  if (rows.length < 3) return false;
  const team = teamOf(core, me, enemies, enemies);
  const shares = rows.map(l => role(core,enemies[l],l).magic);
  const total = team.foes.reduce((s,f) => s + f.force,0);
  if (!(total > 0)) return false;
  const magic = team.foes.reduce((s,f,i) => s + shares[i] * f.force,0) / total;
  if (when === 'physicalDive') return dived(team) && magic < 0.4;
  return when === 'mixedThreat' && magic >= 0.4 && magic <= 0.6 &&
    shares.filter(x => x > 0.6).length >= 2 && shares.filter(x => x < 0.4).length >= 2;
}

// Lượng sát thương trước giảm trừ mà riêng phần kháng dương hấp thụ.
// Lấy trung bình hai mốc ba và năm món để thấy cả kháng mua muộn.
const exposure = (core, name, lane) => once(core, 'gear exposure ' + name + ' ' + lane, () => {
  const b = usualOf(core,name,lane);
  if (!b) return null;
  const units = [3,5].map(n => unit(core,name,[...b.runes,b.boots,...b.items.slice(0,n)],null,{afterTrigger:true}));
  const extra = w => mean(units.map(u => u.hp * Math.max(0,u[w]) / 100));
  return {name,hp:mean(units.map(u => u.hp)),armor:extra('armor'),mr:extra('mr')};
});
const forecast = (core,team) => LANES.map(l => exposure(core,team[l],l));
const thresholds = (core,me) => once(core,'gear pressure ' + me,() => {
  const refs = usualTeams(core,me).map(t => forecast(core,t)).filter(r => r.every(Boolean));
  if (!refs.length) return null;
  const limit = key => {
    const values = refs.map(row => mean(row.map(x => x[key]))), average = mean(values);
    return average + 2 * Math.sqrt(mean(values.map(x => (x-average)**2)));
  };
  const lanes = key => LANES.map((_,i) => mean(refs.map(row => row[i][key])));
  return {usual:{mr:lanes('mr'),armor:lanes('armor')},hp:limit('hp'),armor:limit('armor'),mr:limit('mr')};
});

// Chỉ dành ô xuyên kháng khi cả máu lẫn lượng kháng cản loại sát thương chính
// vượt hai độ lệch chuẩn của các đội tham chiếu và có nhiều mục tiêu cùng bền.
export function resistancePressure(core,{me,lane,enemies}) {
  if (lane === 'support' || !LANES.every(l => known(core,enemies[l]))) return null;
  const rows = forecast(core,enemies);
  if (!rows.every(Boolean)) return null;
  const cut = thresholds(yard(core),me);
  if (!cut || mean(rows.map(x => x.hp)) <= cut.hp) return null;
  const magic = role(core,me,lane).magic, key = magic >= 0.6 ? 'mr' : magic <= 0.4 ? 'armor' : null;
  if (!key || mean(rows.map(x => x[key])) <= cut[key]) return null;
  const high = rows.filter((x,i) => x[key] > Math.max(cut[key],cut.usual[key][i])).sort((a,b) => b[key] - a[key]);
  if (high.length < 2) return null;
  const excess = mean(rows.map((x,i) => x[key]-cut.usual[key][i]));
  return {key,by:excess / mean(rows.map(x => x.hp+x[key])),who:high.slice(0,2).map(x => x.name)};
}

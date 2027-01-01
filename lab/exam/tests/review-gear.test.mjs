import {makeBuild} from '../../../app/src/build.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../../app/build.mjs';
import {draftOf, ENTRIES, WANT} from '../gear.mjs';
import {checkSwaps, checkBranch, diagnose, scoreProbe, reviewGear, compareGear} from '../review-gear.mjs';

const data = loadData();
function sample(me, lane, team, alt = false, change = {}) {
  const entry = ENTRIES.find(x => x.me === me && x.lane === lane);
  const base = data.builds[me][lane], b = alt ? {...base, ...base.alt} : base;
  const {items, boots, spells, type} = b;
  return {...entry, team, o: {type, items: items.filter(n => data.items[n].group !== 'quest'), boots, spells, ...change}, ok: false};
}

test('đổi hướng riêng biệt với đổi mốc so và chưa có đề cho loại mới', () => {
  const kayn = sample('Kayn', 'jungle', 'tanks', true);
  const mal = team => sample('Malphite', 'baron', team, true);
  assert.equal(diagnose(data, kayn, true).reason, 'kind');
  assert.equal(diagnose(data, mal('calm'), true).reason, 'reference');
  assert.equal(diagnose(data, mal('mixed'), true).reason, 'unrated');
  assert.equal(WANT.tanks[kayn.kind](kayn.o), false);
});

test('chỉ đổi thứ tự giữ nguyên từng món, kể cả món mở đầu', () => {
  const row = sample('Kennen', 'mid', 'tanks'), saved = structuredClone(row);
  const {reason, order} = diagnose(data, row, false);
  assert.equal(reason, 'order');
  assert.equal(order.from, 5);
  assert.equal(order.to, 3);
  const items = [...row.o.items];
  [items[4], items[2]] = [items[2], items[4]];
  assert.equal(WANT.tanks.mage({...row.o, items}), true);
  assert.deepEqual(row, saved);
});

test('cùng nhóm kích hoạt chỉ chặn khi món đầu phải giữ', () => {
  const row = sample('Kennen', 'mid', 'divers');
  const locked = diagnose(data, row, false);
  assert.equal(locked.reason, 'group');
  assert.deepEqual(locked.candidates.map(x => [x.name, x.blockedBy, x.group]), [["Zhonya's Hourglass", 'Hextech Rocketbelt', 'active']]);
  const next = sample('Kennen', 'mid', 'divers', false, {items: ['Infinity Orb', 'Hextech Rocketbelt', ...row.o.items.slice(2)]});
  const copy = structuredClone(data);
  copy.builds.Kennen.mid.items = next.o.items;
  assert.equal(diagnose(copy, next, false).reason, 'option');
});

test('món sẵn trong bộ gốc, món có thể đổi và món ngoài danh sách là ba bằng chứng khác nhau', () => {
  const row = sample('Twisted Fate', 'mid', 'tanks');
  assert.equal(diagnose(data, row, false).reason, 'option');
  const copy = structuredClone(data);
  copy.builds[row.me].mid.pool = [];
  assert.equal(diagnose(copy, row, false).reason, 'outside');
  copy.builds[row.me].mid.items[4] = 'Void Staff';
  assert.equal(diagnose(copy, row, false).reason, 'removed');
});

test('không suy diễn từ một điểm khi đổi một món chưa đủ', () => {
  const row = sample('Malphite', 'baron', 'magic', false, {
    items: ['Heartsteel', 'Sunfire Aegis', 'Thornmail', 'Frozen Heart', "Randuin's Omen"], boots: 'Plated Steelcaps',
  });
  assert.equal(diagnose(data, row, false).reason, 'unclear');
});

test('so theo đúng câu và thứ tự mua, phát hiện hai câu đổi chỗ đạt dù tổng không đổi', () => {
  const a = sample('Kennen', 'mid', 'divers'), b = {...a, team: 'physical', ok: true}, c = {...a, team: 'tanks'}, d = {...a, team: 'calm'};
  const before = [a, b, c], now = [{...b, ok: false}, {...a, ok: true}, {...c, o: {...c.o, items: [...c.o.items].reverse()}}, d];
  const diff = compareGear(before, now);
  assert.deepEqual([diff.gained.length, diff.lost.length, diff.changed.length, diff.added.length, diff.removed.length], [1, 1, 1, 1, 0]);
  assert.deepEqual(diff.byField.order, ['Kennen|mid|tanks']);
  assert.deepEqual(diff.byField.items, []);
  assert.throws(() => compareGear([a, a], now), /Trùng/);
});

test('đếm đúng món khởi đầu, món nhiệm vụ và giày, không cộng lựa chọn thay thế vào bộ được chấm', () => {
  const report = reviewGear(ENTRIES.filter(x => x.me === 'Janna' && x.lane === 'support'), true);
  const {total, cases, misses, items} = report;
  assert.equal(total, Object.keys(WANT).filter(t => WANT[t].ench).length);
  assert.equal(cases.length, total);
  assert.equal(report.correct + misses.length, total);
  assert.deepEqual(Object.keys(items).sort(), Object.keys(data.core.items).sort());
  assert.equal(items['Spectral Sickle'].shown, total);
  assert.equal(items['Black Mist Scythe'].shown, total);
  assert.equal(items['Black Mist Scythe'].graded, 0);
  const sum = key => Object.values(items).reduce((n, i) => n + i[key], 0);
  assert.equal(sum('shown'), 7 * total);
  assert.equal(sum('ahead'), 7 * total);
  assert.equal(sum('behind'), 7 * total);
  for (const n of report.coverage.never) assert.equal(items[n].shown + items[n].ahead + items[n].behind + items[n].swaps, 0);
  assert.equal(sum('graded'), 5 * total);
});

test('đo độc lập điểm tăng, mốc thường và lý do dù món bị chặn bởi nhóm kích hoạt', () => {
  const row = sample('Kennen', 'mid', 'divers'), base = data.builds.Kennen.mid;
  const draft = draftOf(row.me, row.lane, row.team), plan = {...base, items: base.items.map(name => ({name}))};
  const probe = scoreProbe(data, draft, plan, base, diagnose(data, row, false), row.o);
  assert.ok(probe.scores.some(x => x.name === "Zhonya's Hourglass"));
  assert.equal(probe.signal, null);
  for (const x of probe.scores) {
    assert.ok(x.samples > 0);
    assert.ok(Math.abs(x.got - x.normal - x.shift) < 1e-10);
  }
});

test('đối chiếu hướng đang chơi theo hai chiều và tách riêng câu không có tiêu chí', () => {
  const a = sample('Kayn','jungle','tanks',true);
  const b = sample('Malphite','baron','mixed',true);
  const c = sample('Malphite','baron','physical',true,{items:['Infinity Orb','Void Staff',"Rabadon's Deathcap",'Morellonomicon',"Luden's Echo"]});
  assert.equal(checkBranch(data,a,true),true);
  assert.equal(checkBranch(data,b,true),null);
  assert.equal(checkBranch(data,c,true),false);
  assert.equal(a.ok,false);
});

test('thử đúng ô thay của sản phẩm, không tự đẩy món lên trước hoặc ghép hai phương án', () => {
  const row = sample('Kennen','mid','divers'), copy = structuredClone(row);
  const [first,,,fourth] = row.o.items, item = "Zhonya's Hourglass";
  const swaps = [{item,out:first},{item,out:fourth},{item,out:'absent'}];
  assert.deepEqual(checkSwaps(data,row,swaps).map(x => [x.at,x.legal,x.pass]),[[1,true,true],[4,false,false],[null,false,false]]);
  const late = sample('Kennen','mid','divers',false,{items:['Lich Bane',...row.o.items.slice(1)]});
  assert.equal(checkSwaps(data,late,swaps)[1].pass,false);
  assert.deepEqual(row,copy);
});

test('không bỏ qua tình huống chỉ có tiêu chí ở hướng phụ và không cộng vào điểm gốc', () => {
  const entries = ENTRIES.filter(x => x.me === 'Malphite' && x.lane === 'baron');
  // Dùng đồng đội đỡ đòn để thực sự chọn hướng phụ trong hai ca cần kiểm.
  const x = reviewGear(entries,true,null,d =>
    Object.values(d.enemies).includes('Amumu') ? d : {...d,allies:{...d.allies,jungle:'Amumu'}});
  assert.equal(x.total,Object.values(WANT).filter(w => w.tank).length);
  assert.equal(x.branch.same + x.branch.gained.length + x.branch.lost.length + x.branch.unrated.length,x.total);
  assert.ok(x.branch.unrated.includes('Malphite|baron|mixed'));
  assert.ok(x.branch.extra.some(r => r.id === 'Malphite|baron|divers' && typeof r.pass === 'boolean'));
  for (const r of x.branch.extra) assert.ok(!x.cases.some(c => c.team === r.id.split('|')[2]));
  for (const [i,miss] of x.misses.entries()) {
    assert.equal(miss.number,i+1);
    const r = x.cases[miss.question-1];
    assert.equal([r.me,r.lane,r.team].join('|'),miss.id);
    assert.equal(r.ok,false);
  }
});

test('đề bổ sung đòi đúng hiệu ứng của hướng đang mua, thiếu một hiệu ứng phải rớt', async () => {
  const {selectedPass} = await import('../review-gear.mjs');
  for (const [me,lane,team,items] of [
    ['Malphite','baron','mixed',["Zhonya's Hourglass",'Void Staff']],
    ['Kayn','jungle','shields',["Serpent's Fang"]],
  ]) {
    const check = list => selectedPass(data,sample(me,lane,team,true,{items:list}),true);
    assert.equal(check(items),true);
    for (const n of items) assert.equal(check(items.filter(x => x !== n)),false);
  }
});

test('sáu câu đổi hướng: xét vai trò đồng đội trước khi chấm món', () => {
  const pick = d => makeBuild(data,d).type;
  for (const team of ['magic','physical','calm','mixed']) {
    const d = draftOf('Malphite','baron',team);
    assert.equal(d.allies.jungle,'Vi');
    assert.equal(pick(d),'tank',team);
    if (team === 'calm') {
      assert.equal(pick({...d,allies:{...d.allies,jungle:'Amumu'}}),'mburst');
      assert.equal(makeBuild(data,d,'alt').type,'mburst');
    }
  }
  const red = draftOf('Kayn','jungle','tanks');
  assert.equal(pick(red),'fig');
  assert.equal(pick({...red,enemies:draftOf('Kayn','jungle','calm').enemies}),'ada');
  const mf = draftOf('Miss Fortune','dragon','calm');
  assert.equal(pick(mf),'ada');
  assert.equal(pick({...mf,allies:{...mf.allies,baron:'Fiora',jungle:'Graves'}}),'crit');
});

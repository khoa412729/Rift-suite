import test from 'node:test';
import assert from 'node:assert/strict';
import {draftOf, ENTRIES, gradeGear, KINDS, WANT} from '../gear.mjs';

/** Số câu đúng thấp nhất của mỗi kiểu lên đồ. Làm tốt hơn thì nâng số này lên; không được hạ xuống. Luật cũ, trước khi Lab tính, đúng 1.088 câu.
 *  Ghi lại ngày 28/12/2026 khi đổi sang bảng tỉ lệ thắng ngày 27/12 và lấy trận bình thường từ 61 đội: `fig`, `critm`, `ench` thấp hơn mức cũ một tới ba câu. Lab cũ trên cùng bảng còn thấp hơn (1.327 câu so với 1.333), xem `docs/ROADMAP.md`. */
const FLOOR = {
  fig: 175, mburst: 136, apa: 96, crit: 114, tsup: 75, tank: 126, mdps: 136, ench: 44, msup: 64, tpeel: 10, sad: 30,
  apf: 90, due: 49, ada: 56, onh: 48, jug: 28, adsup: 14, senna: 7, critm: 49, critaa: 12, mvlad: 8,
};

test('bộ đề trang bị: 1.367 câu cho mọi tướng, không kiểu lên đồ nào kém đi', () => {
  const rows = gradeGear(), got = {};
  for (const r of rows) got[r.type] = (got[r.type] ?? 0) + r.ok;
  assert.equal(rows.length, 1367);
  // Mọi câu từng đạt theo cách chấm cũ phải tiếp tục đạt cả theo cách đó.
  for (const r of rows.filter(r => !r.legacyOk)) {
    assert.ok(['Kayn|jungle|tanks','Miss Fortune|dragon|calm'].includes([r.me,r.lane,r.team].join('|')));
  }
  assert.deepEqual(Object.keys(got).sort(), Object.values(KINDS).flat().sort());
  assert.deepEqual(got, FLOOR, 'số nào cao hơn thì ghi lại vào FLOOR');
});

test('đội hình cho mọi cặp tướng và đường luôn đủ mười người khác nhau', () => {
  for (const {me, lane} of ENTRIES) for (const team of Object.keys(WANT)) {
    const {allies, enemies} = draftOf(me, lane, team), roster = [me, ...Object.values(allies), ...Object.values(enemies)];
    assert.equal(new Set(roster.filter(Boolean)).size, 10, `${me} ${lane} ${team}: ${roster.join()}`);
  }
});

test('hướng phụ vẫn phải có đúng cơ chế và giữ bộ mốc của chính nó', async () => {
  const {makeBuild} = await import('../../../app/src/build.js');
  const {loadData} = await import('../../../app/build.mjs');
  const data = loadData();
  const entries = ENTRIES.filter(e => e.me === 'Kayn' && e.lane === 'jungle' || e.me === 'Miss Fortune' && e.lane === 'dragon');
  const run = change => gradeGear(d => {
    const p = makeBuild(data,d);
    if (p.useAlt) change(p,d.me);
    return p;
  },entries).filter(r => r.me === 'Kayn' ? r.team === 'tanks' : r.team === 'calm');
  const rows = run(() => {});
  assert.equal(rows.length,2);
  assert.ok(rows.every(r => r.ok));
  const red = rows.find(r => r.me === 'Kayn'), lethal = rows.find(r => r.me === 'Miss Fortune');
  assert.equal(red.o.type,'fig');
  assert.ok(red.o.items.slice(0,3).some(n => data.items[n].gives.includes('armorPen')));
  assert.equal(lethal.o.type,'ada');
  assert.ok(lethal.o.items.slice(0,3).some(n => data.items[n].gives.includes('antishield')));
  // Không đổi hướng. Bỏ mọi món trị giáp/máu của đấu sĩ, hoặc thay hai món của bộ sát lực.
  const failed = run((p,me) => {
    const names = me === 'Kayn' ? ['Trinity Force','Eclipse',"Sterak's Gage","Death's Dance",'Guardian Angel']
      : ["Youmuu's Ghostblade","Serpent's Fang",'The Collector','Guardian Angel',"Serylda's Grudge"];
    p.items = [p.items.find(i => data.items[i.name].boots),...names.map(name => ({name}))];
  });
  assert.ok(failed.every(r => !r.ok));
});
